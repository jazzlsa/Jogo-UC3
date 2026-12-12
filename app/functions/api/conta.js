// Conta opcional para continuar o progresso em outro aparelho. Só apelido e
// senha: nada de e-mail, e nada ligado ao código da pesquisa.
//   POST {acao: "criar"|"entrar"|"ler"|"salvar"|"recuperar"|"sair"|"apagar", ...}
// Senha e código de recuperação ficam só como hash.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const APELIDO_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,18}[\p{L}\p{N}]$/u;
const PROIBIDAS = ["puta", "porra", "caralho", "merda", "buceta", "cuzao", "viado", "fdp", "nazi", "hitler", "estupr", "pedofil"];
const ITERACOES = 100000; // teto aceito pelo Workers
const MAX_FALHAS = 5, BLOQUEIO_MS = 15 * 60 * 1000;
const MAX_DADOS = 300000, MAX_CONTAS = 5000;

const resposta = (status, corpo) => new Response(JSON.stringify(corpo), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
});
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const aleatorio = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));

async function hashSenha(senha, sal) {
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sal), iterations: ITERACOES }, chave, 256));
}

function novoCodigo() {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem O/0 e I/1
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b, i) => (i && i % 4 === 0 ? "-" : "") + letras[b % 32]).join("");
}
const limparCodigo = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const senhaValida = s => typeof s === "string" && s.length >= 8 && s.length <= 100;

async function abrirSessao(env, chave) {
  const token = aleatorio(32);
  await env.DB.prepare("INSERT INTO sessoes (token, chave, criado) VALUES (?, ?, ?)")
    .bind(await sha256(token), chave, new Date().toISOString()).run();
  return token;
}

// Confere senha (ou código) contando as falhas, para ninguém ficar chutando.
async function conferir(env, chave, confere) {
  const c = await env.DB.prepare("SELECT * FROM contas WHERE chave = ?").bind(chave).first();
  if (!c) return { erro: resposta(401, { erro: "Apelido ou senha incorretos." }) };
  if (c.bloqueada_ate > Date.now()) return { erro: resposta(429, { erro: "Muitas tentativas erradas. Espere 15 minutos." }) };
  if (!(await confere(c))) {
    const falhas = c.falhas + 1;
    await env.DB.prepare("UPDATE contas SET falhas = ?, bloqueada_ate = ? WHERE chave = ?")
      .bind(falhas >= MAX_FALHAS ? 0 : falhas, falhas >= MAX_FALHAS ? Date.now() + BLOQUEIO_MS : 0, chave).run();
    return { erro: resposta(401, { erro: "Apelido ou senha incorretos." }) };
  }
  if (c.falhas) await env.DB.prepare("UPDATE contas SET falhas = 0 WHERE chave = ?").bind(chave).run();
  return { conta: c };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost({ request, env }) {
  const texto = await request.text();
  if (texto.length > MAX_DADOS + 2000) return resposta(413, { erro: "pedido grande demais" });
  let d;
  try { d = JSON.parse(texto); } catch { return resposta(400, { erro: "JSON inválido" }); }
  const apelido = String(d.apelido || "").trim().replace(/\s+/g, " ");
  const chave = apelido.toLowerCase();
  const agora = new Date().toISOString();

  if (d.acao === "criar") {
    if (!APELIDO_REGEX.test(apelido)) return resposta(400, { erro: "Apelido: de 3 a 20 letras, números, espaço, ponto, hífen ou _." });
    const limpo = chave.normalize("NFD").replace(/[^a-z0-9]/g, "");
    if (PROIBIDAS.some(p => limpo.includes(p))) return resposta(400, { erro: "Escolha outro apelido." });
    if (!senhaValida(d.senha)) return resposta(400, { erro: "A senha precisa de pelo menos 8 caracteres." });
    const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM contas").first();
    if (total.n >= MAX_CONTAS) return resposta(503, { erro: "Não dá para criar contas novas agora." });
    const sal = aleatorio(16), codigo = novoCodigo();
    const r = await env.DB.prepare(
      "INSERT OR IGNORE INTO contas (chave, apelido, sal, hash, rec_hash, dados, rev, falhas, bloqueada_ate, criado, atualizado) VALUES (?, ?, ?, ?, ?, '{}', 0, 0, 0, ?, ?)"
    ).bind(chave, apelido, sal, await hashSenha(d.senha, sal), await sha256(limparCodigo(codigo)), agora, agora).run();
    if (!r.meta.changes) return resposta(409, { erro: "Esse apelido já está em uso. Escolha outro." });
    return resposta(200, { apelido, codigo, token: await abrirSessao(env, chave), rev: 0, dados: {} });
  }

  if (d.acao === "entrar") {
    const { conta, erro } = await conferir(env, chave, async c => (await hashSenha(String(d.senha || "").slice(0, 100), c.sal)) === c.hash);
    if (erro) return erro;
    return resposta(200, { apelido: conta.apelido, token: await abrirSessao(env, chave), rev: conta.rev, dados: JSON.parse(conta.dados) });
  }

  if (d.acao === "recuperar") {
    if (!senhaValida(d.senha)) return resposta(400, { erro: "A senha nova precisa de pelo menos 8 caracteres." });
    const { conta, erro } = await conferir(env, chave, async c => (await sha256(limparCodigo(d.codigo))) === c.rec_hash);
    if (erro) return erro.status === 401 ? resposta(401, { erro: "Apelido ou código de recuperação incorretos." }) : erro;
    const sal = aleatorio(16), codigo = novoCodigo();
    await env.DB.batch([
      env.DB.prepare("UPDATE contas SET sal = ?, hash = ?, rec_hash = ? WHERE chave = ?")
        .bind(sal, await hashSenha(d.senha, sal), await sha256(limparCodigo(codigo)), chave),
      env.DB.prepare("DELETE FROM sessoes WHERE chave = ?").bind(chave),
    ]);
    return resposta(200, { apelido: conta.apelido, codigo, token: await abrirSessao(env, chave), rev: conta.rev, dados: JSON.parse(conta.dados) });
  }

  // Daqui para baixo precisa de sessão aberta.
  const token = await sha256(String(d.token || ""));
  const c = await env.DB.prepare("SELECT c.* FROM sessoes s JOIN contas c ON c.chave = s.chave WHERE s.token = ?").bind(token).first();
  if (!c) return resposta(401, { erro: "Sessão encerrada. Entre de novo." });

  if (d.acao === "ler") return resposta(200, { rev: c.rev, dados: JSON.parse(c.dados) });

  if (d.acao === "salvar") {
    const dados = JSON.stringify(d.dados || {});
    if (dados.length > MAX_DADOS) return resposta(413, { erro: "progresso grande demais" });
    const r = await env.DB.prepare("UPDATE contas SET dados = ?, rev = rev + 1, atualizado = ? WHERE chave = ? AND rev = ?")
      .bind(dados, agora, c.chave, d.rev | 0).run();
    // Outro aparelho salvou antes: devolve o que está lá para o jogo juntar.
    if (!r.meta.changes) return resposta(409, { rev: c.rev, dados: JSON.parse(c.dados) });
    return resposta(200, { rev: (d.rev | 0) + 1 });
  }

  if (d.acao === "sair") {
    await env.DB.prepare("DELETE FROM sessoes WHERE token = ?").bind(token).run();
    return resposta(200, { ok: true });
  }

  if (d.acao === "apagar") {
    const { erro } = await conferir(env, c.chave, async x => (await hashSenha(String(d.senha || "").slice(0, 100), x.sal)) === x.hash);
    if (erro) return erro.status === 401 ? resposta(403, { erro: "Senha incorreta." }) : erro;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessoes WHERE chave = ?").bind(c.chave),
      env.DB.prepare("DELETE FROM contas WHERE chave = ?").bind(c.chave),
    ]);
    return resposta(200, { ok: true });
  }
  return resposta(400, { erro: "ação desconhecida" });
}
