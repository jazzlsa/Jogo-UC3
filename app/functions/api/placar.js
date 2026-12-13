// Ranking opcional entre alunos. Não tem relação com o modo pesquisa: não usa
// código de participante, só um apelido escolhido por quem quis entrar.
//   GET  /api/placar  -> {total, top:[{apelido, avatar, vencidos, casos, media}]}
//   POST {segredo, apelido, avatar}    -> entra (ou troca o apelido e o boneco)
//   POST {segredo, apagar:true}        -> sai e apaga tudo
//   POST {segredo, caso, anamnese, exameFisico, exames, hipoteses, diagnostico, conduta}
//        -> o SERVIDOR calcula a nota do caso com o gabarito (mesma fórmula do
//           jogo, ver calcularNota) e guarda a primeira conclusão de cada caso.
// O aluno nunca manda nota: manda o que escolheu. Ainda dá para "colar" as
// respostas certas lendo o JSON do caso, mas não dá para inventar número.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const APELIDO_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,18}[\p{L}\p{N}]$/u;
const PROIBIDAS = ["puta", "porra", "caralho", "merda", "buceta", "cuzao", "viado", "fdp", "nazi", "hitler", "estupr", "pedofil"];
const ARQUIVO_REGEX = /^uc3-[a-z0-9-]{3,60}\.json$/;
const NOTA_MINIMA = 5;
// Mesmos pesos do jogo (src/js/estado.js). Total 120 -> nota 10.
const P_HIP = 20, P_HIP1 = 10, P_DIAG = 30, P_COND = 30, P_EFIC = 30, DIVISOR = 12;

function resposta(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
  });
}

async function sha256(texto) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function semAcento(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Procura cada texto enviado na lista do caso. Devolve os índices ou null se
// algum texto não existir (lista inventada) ou se vier repetido.
function indices(lista, textos) {
  if (!Array.isArray(textos) || textos.length > lista.length) return null;
  const out = [];
  for (const t of textos) {
    const i = lista.findIndex(x => x.texto === t);
    if (i < 0 || out.includes(i)) return null;
    out.push(i);
  }
  return out;
}

function calcularNota(caso, d) {
  const anam = indices(caso.anamnese, d.anamnese);
  const fis = indices(caso.exameFisico, d.exameFisico);
  const exa = indices(caso.exames, d.exames);
  const hip = indices(caso.hipoteses, d.hipoteses);
  // Sem hipótese, diagnóstico ou conduta: o tempo da consulta acabou antes.
  const diag = d.diagnostico == null ? -1 : caso.hipoteses.findIndex(h => h.texto === d.diagnostico);
  const cond = d.conduta == null ? -1 : caso.condutas.findIndex(c => c.texto === d.conduta);
  if (!anam || !fis || !exa || !hip || hip.length > 3 || (d.diagnostico != null && diag < 0) || (d.conduta != null && cond < 0)) return null;

  const certa = caso.hipoteses.findIndex(h => h.correta);
  const todos = [
    ...caso.anamnese.map((it, i) => ({ it, esc: anam.includes(i) })),
    ...caso.exameFisico.map((it, i) => ({ it, esc: fis.includes(i) })),
    ...caso.exames.map((it, i) => ({ it, esc: exa.includes(i) })),
  ];
  const rel = todos.filter(x => x.it.relevante);
  const cobertura = rel.length ? rel.filter(x => x.esc).length / rel.length : 1;
  const irrelevantes = todos.filter(x => !x.it.relevante && x.esc).length;
  const efic = Math.max(0, Math.round(cobertura * P_EFIC - irrelevantes * (P_EFIC * 0.1)));
  const total = (hip.includes(certa) ? P_HIP : 0) + (hip[0] === certa ? P_HIP1 : 0) +
    (diag === certa ? P_DIAG : 0) + (caso.condutas[cond]?.correta ? P_COND : 0) + efic;
  return +(total / DIVISOR).toFixed(1);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT p.apelido AS apelido, p.avatar AS avatar,
            COALESCE(SUM(CASE WHEN c.nota >= ? THEN 1 ELSE 0 END), 0) AS vencidos,
            COUNT(c.arquivo) AS casos,
            COALESCE(ROUND(AVG(c.nota), 1), 0) AS media
       FROM placar p LEFT JOIN placar_casos c ON c.chave = p.chave
      GROUP BY p.chave
      ORDER BY vencidos DESC, media DESC, p.atualizado_em ASC
      LIMIT 50`
  ).bind(NOTA_MINIMA).all();
  const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM placar").first();
  return resposta(200, { total: total ? total.n : 0, top: results });
}

export async function onRequestPost({ request, env }) {
  const texto = await request.text();
  if (texto.length > 20000) return resposta(413, { erro: "pedido grande demais" });
  let d;
  try { d = JSON.parse(texto); } catch { return resposta(400, { erro: "JSON inválido" }); }
  if (typeof d.segredo !== "string" || d.segredo.length < 16 || d.segredo.length > 80) {
    return resposta(400, { erro: "segredo inválido" });
  }
  const chave = await sha256(d.segredo);

  if (d.apagar === true) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM placar_casos WHERE chave = ?").bind(chave),
      env.DB.prepare("DELETE FROM placar WHERE chave = ?").bind(chave),
    ]);
    return resposta(200, { ok: true });
  }

  if (typeof d.caso === "string") {
    const existe = await env.DB.prepare("SELECT 1 FROM placar WHERE chave = ?").bind(chave).first();
    if (!existe) return resposta(403, { erro: "Entre no ranking antes." });
    if (!ARQUIVO_REGEX.test(d.caso)) return resposta(400, { erro: "caso inválido" });
    const res = await env.ASSETS.fetch(new Request(new URL("/cases/" + d.caso, request.url)));
    if (!res.ok) return resposta(400, { erro: "caso inexistente" });
    let caso;
    try { caso = await res.json(); } catch { return resposta(500, { erro: "caso ilegível" }); }
    const nota = calcularNota(caso, d);
    if (nota === null) return resposta(400, { erro: "respostas inválidas" });
    const agora = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO placar_casos (chave, arquivo, nota, ts) VALUES (?, ?, ?, ?)").bind(chave, d.caso, nota, agora),
      env.DB.prepare("UPDATE placar SET atualizado_em = ? WHERE chave = ?").bind(agora, chave),
    ]);
    return resposta(200, { ok: true, nota });
  }

  const apelido = String(d.apelido || "").trim().replace(/\s+/g, " ");
  if (!APELIDO_REGEX.test(apelido)) {
    return resposta(400, { erro: "Use de 3 a 20 letras, números, espaço, ponto, hífen ou _." });
  }
  const limpo = semAcento(apelido).replace(/[^a-z0-9]/g, "");
  if (PROIBIDAS.some(p => limpo.includes(p))) return resposta(400, { erro: "Escolha outro apelido." });

  // Único sem contar acento, maiúscula, espaço ou pontuação: "Jéssica" = "jes sica".
  const min = semAcento(apelido).replace(/[^\p{L}\p{N}]/gu, "");
  const avatar = /^\d{1,2}(-\d{1,2}){8,39}(~[a-zA-Z]{3,12}\.[0-9a-f]{6}){0,12}$/.test(d.avatar) ? d.avatar : null;
  const dono = await env.DB.prepare("SELECT chave FROM placar WHERE apelido_min = ?").bind(min).first();
  if (dono && dono.chave !== chave) return resposta(409, { erro: "Esse apelido já está em uso. Escolha outro." });
  try {
    await env.DB.prepare(
      `INSERT INTO placar (chave, apelido, apelido_min, atualizado_em, avatar) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(chave) DO UPDATE SET apelido = excluded.apelido, apelido_min = excluded.apelido_min, avatar = excluded.avatar`
    ).bind(chave, apelido, min, new Date().toISOString(), avatar).run();
  } catch (e) {
    // duas pessoas pedindo o mesmo apelido ao mesmo tempo
    return resposta(409, { erro: "Esse apelido já está em uso. Escolha outro." });
  }
  return resposta(200, { ok: true });
}
