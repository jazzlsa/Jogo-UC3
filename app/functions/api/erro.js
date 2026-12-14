// POST /api/erro: relato de erro enviado pelo botão "Reportar erro" do jogo.
// Sem cadastro: o nome (só se a pessoa quiser), o texto digitado, o caso, a tela e, se a pessoa quiser, até 3
// anexos (imagem ou PDF). Os anexos não são servidos por nenhuma rota.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const resp = (s, c) => new Response(JSON.stringify(c), { status: s, headers: { "Content-Type": "application/json", ...CORS } });
const txt = (v, n) => (typeof v === "string" ? v.slice(0, n) : null);

const MAX_ANEXOS = 3;
const MAX_BASE64 = 1400000;          // ~1 MB de arquivo (a linha do D1 vai até 2 MB)
const COTA_ANEXOS = 100 * 1024 * 1024; // teto de todos juntos, pra não lotar o banco da pesquisa
// Teto de relatos de todo mundo junto (não guardamos IP), pra ninguém encher o banco.
const MAX_POR_HORA = 30, MAX_POR_DIA = 100;
const ANEXOS_POR_DIA = 20 * 1024 * 1024;
const haHoras = h => new Date(Date.now() - h * 3600000).toISOString();
// O começo do base64 precisa bater com o tipo declarado.
const ASSINATURAS = { "image/jpeg": "/9j/", "image/png": "iVBOR", "application/pdf": "JVBER" };

function anexoValido(a) {
  return a && typeof a.dados === "string" && a.dados.length <= MAX_BASE64 && ASSINATURAS[a.tipo] &&
    a.dados.startsWith(ASSINATURAS[a.tipo]) && /^[A-Za-z0-9+/]+={0,2}$/.test(a.dados);
}

export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

export async function onRequestPost({ request, env }) {
  const bruto = await request.text();
  if (bruto.length > MAX_ANEXOS * MAX_BASE64 + 8000) return resp(413, { erro: "envio grande demais" });
  let r;
  try { r = JSON.parse(bruto); } catch { return resp(400, { erro: "JSON inválido" }); }
  const texto = txt(r && r.texto, 1500);
  if (!texto || texto.trim().length < 3) return resp(400, { erro: "descreva o erro" });
  const anexos = Array.isArray(r.anexos) ? r.anexos : [];
  if (anexos.length > MAX_ANEXOS || !anexos.every(anexoValido)) return resp(400, { erro: "anexo inválido" });
  const { hora, dia } = await env.DB.prepare(
    "SELECT COALESCE(SUM(recebido_em > ?), 0) AS hora, COUNT(*) AS dia FROM erros WHERE recebido_em > ?"
  ).bind(haHoras(1), haHoras(24)).first();
  if (hora >= MAX_POR_HORA || dia >= MAX_POR_DIA) return resp(429, { erro: "muitos relatos agora, tente mais tarde" });
  if (anexos.length) {
    const novo = anexos.reduce((n, a) => n + a.dados.length, 0);
    const { total, hoje } = await env.DB.prepare(
      "SELECT COALESCE(SUM(LENGTH(a.dados)), 0) AS total, COALESCE(SUM(CASE WHEN e.recebido_em > ? THEN LENGTH(a.dados) END), 0) AS hoje FROM erros_anexos a LEFT JOIN erros e ON e.id = a.erro_id"
    ).bind(haHoras(24)).first();
    if (total + novo > COTA_ANEXOS || hoje + novo > ANEXOS_POR_DIA) return resp(507, { erro: "sem espaço para anexos" });
  }
  const { meta } = await env.DB.prepare(
    "INSERT INTO erros (recebido_em, caso_id, tela, item, versao, plataforma, texto, nome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(new Date().toISOString(), txt(r.casoId, 80), txt(r.tela, 40), txt(r.item, 300), txt(r.versao, 20), txt(r.plataforma, 40), texto.trim(), txt(r.nome, 80)?.trim() || null).run();
  if (anexos.length) {
    await env.DB.batch(anexos.map(a => env.DB.prepare("INSERT INTO erros_anexos (erro_id, nome, tipo, dados) VALUES (?, ?, ?, ?)")
      .bind(meta.last_row_id, txt(a.nome, 120), a.tipo, a.dados)));
  }
  return resp(200, { ok: true });
}
