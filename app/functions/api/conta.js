// Conta opcional, com login do Google, para continuar em outro aparelho. Nada
// ligado ao código da pesquisa.
//   POST {acao: "google"|"ler"|"salvar"|"sair"|"apagar", ...}
// Do Google só se guarda o hash do identificador da conta: nem nome, nem e-mail.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const CLIENT_ID = "1034071660002-lrh4sn0vm7057f0ob0a9hiqv8ngcs2mt.apps.googleusercontent.com";
const MAX_DADOS = 300000, MAX_CONTAS = 5000;
// A sessão vence depois deste tempo sem uso; cada uso renova (no máximo 1 vez por dia).
const DIA = 86400000, VALIDADE_SESSAO = 90 * DIA;

const resposta = (status, corpo) => new Response(JSON.stringify(corpo), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
});
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const aleatorio = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));

const b64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const b64json = t => JSON.parse(new TextDecoder().decode(b64(t)));

// Confere o token que o botão do Google entrega: assinatura, destinatário e prazo.
async function idDoGoogle(token) {
  try {
    const [h, p, a] = String(token).split(".");
    const cab = b64json(h), corpo = b64json(p);
    if (cab.alg !== "RS256") return null;
    const res = await fetch("https://www.googleapis.com/oauth2/v3/certs");
    const jwk = (await res.json()).keys.find(k => k.kid === cab.kid);
    if (!jwk) return null;
    const chave = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", chave, b64(a), new TextEncoder().encode(h + "." + p));
    if (!ok || corpo.aud !== CLIENT_ID || !(corpo.exp * 1000 > Date.now()) || !corpo.sub) return null;
    if (corpo.iss !== "accounts.google.com" && corpo.iss !== "https://accounts.google.com") return null;
    return corpo.sub;
  } catch {
    return null;
  }
}

async function abrirSessao(env, chave) {
  const token = aleatorio(32);
  await env.DB.prepare("INSERT INTO sessoes (token, chave, criado) VALUES (?, ?, ?)")
    .bind(await sha256(token), chave, new Date().toISOString()).run();
  return token;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost({ request, env }) {
  const texto = await request.text();
  if (texto.length > MAX_DADOS + 2000) return resposta(413, { erro: "pedido grande demais" });
  let d;
  try { d = JSON.parse(texto); } catch { return resposta(400, { erro: "JSON inválido" }); }
  const agora = new Date().toISOString();

  if (d.acao === "google") {
    const sub = await idDoGoogle(d.credential);
    if (!sub) return resposta(401, { erro: "Não consegui confirmar o login com o Google. Tente de novo." });
    const chave = "g:" + await sha256(sub);
    let c = await env.DB.prepare("SELECT rev, dados FROM contas WHERE chave = ?").bind(chave).first();
    if (!c) {
      const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM contas").first();
      if (total.n >= MAX_CONTAS) return resposta(503, { erro: "Não dá para criar contas novas agora." });
      await env.DB.prepare(
        "INSERT OR IGNORE INTO contas (chave, apelido, sal, hash, rec_hash, dados, rev, falhas, bloqueada_ate, criado, atualizado) VALUES (?, '', '', '', '', '{}', 0, 0, 0, ?, ?)"
      ).bind(chave, agora, agora).run();
      c = { rev: 0, dados: "{}" };
    }
    return resposta(200, { token: await abrirSessao(env, chave), rev: c.rev, dados: JSON.parse(c.dados) });
  }

  // Daqui para baixo precisa de sessão aberta.
  const token = await sha256(String(d.token || ""));
  const c = await env.DB.prepare("SELECT c.*, s.criado AS usada FROM sessoes s JOIN contas c ON c.chave = s.chave WHERE s.token = ? AND s.criado > ?")
    .bind(token, new Date(Date.now() - VALIDADE_SESSAO).toISOString()).first();
  if (!c) return resposta(401, { erro: "Sessão encerrada. Entre de novo." });
  if (Date.now() - Date.parse(c.usada) > DIA) {
    await env.DB.prepare("UPDATE sessoes SET criado = ? WHERE token = ?").bind(agora, token).run();
  }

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
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessoes WHERE chave = ?").bind(c.chave),
      env.DB.prepare("DELETE FROM contas WHERE chave = ?").bind(c.chave),
    ]);
    return resposta(200, { ok: true });
  }
  return resposta(400, { erro: "ação desconhecida" });
}
