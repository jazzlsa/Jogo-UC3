// GET /api/codigo?c=UC3-XXXX: diz se o código está na lista de códigos
// distribuídos (tabela "codigos"). Usado pela tela Pesquisa do jogo antes
// de aceitar o código. Responde só sim/não, sem nenhum outro dado.
const CODIGO_REGEX = /^[A-Z0-9-]{3,20}$/;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function resposta(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet({ request, env }) {
  const codigo = (new URL(request.url).searchParams.get("c") || "").trim().toUpperCase();
  if (!CODIGO_REGEX.test(codigo)) return resposta(200, { valido: false });
  const linha = await env.DB.prepare("SELECT 1 FROM codigos WHERE codigo = ?").bind(codigo).first();
  return resposta(200, { valido: !!linha });
}
