// POST /api/erro: relato de erro enviado pelo botão "Reportar erro" do jogo.
// Sem dado pessoal: só o texto digitado, o caso e a tela em que o jogador estava.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const resp = (s, c) => new Response(JSON.stringify(c), { status: s, headers: { "Content-Type": "application/json", ...CORS } });
const txt = (v, n) => (typeof v === "string" ? v.slice(0, n) : null);

export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

export async function onRequestPost({ request, env }) {
  const bruto = await request.text();
  if (bruto.length > 6000) return resp(413, { erro: "texto grande demais" });
  let r;
  try { r = JSON.parse(bruto); } catch { return resp(400, { erro: "JSON inválido" }); }
  const texto = txt(r && r.texto, 1500);
  if (!texto || texto.trim().length < 3) return resp(400, { erro: "descreva o erro" });
  await env.DB.prepare(
    "INSERT INTO erros (recebido_em, caso_id, tela, item, versao, plataforma, texto) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(new Date().toISOString(), txt(r.casoId, 80), txt(r.tela, 40), txt(r.item, 300), txt(r.versao, 20), txt(r.plataforma, 40), texto.trim()).run();
  return resp(200, { ok: true });
}
