/* ---------------- Modo pesquisa ----------------
   Responde à pergunta do orientador sobre "controle de acessos": em vez do
   estudante autorrelatar quantos casos jogou, o jogo registra sozinho cada
   caso concluído (e cada desafio), vinculado só a um CÓDIGO de participante
   (nunca nome, e-mail ou nº USP). Sem código cadastrado, nada é registrado:
   quem joga fora da pesquisa não deixa rastro nenhum.
   Os registros ficam guardados no próprio aparelho (histórico + fila de
   envio) e, se window.UC3_CONFIG.pesquisaApi estiver configurado (ver
   config.js), são enviados pro servidor da pesquisa (Cloudflare Pages
   Functions + D1, em app/functions/). Sem internet, a fila espera e reenvia
   na próxima vez que o jogo abrir. */
const PESQUISA_KEY_CODIGO = "uc3-pesquisa-codigo";
const PESQUISA_KEY_FILA = "uc3-pesquisa-fila";
const PESQUISA_KEY_HISTORICO = "uc3-pesquisa-historico";
const PESQUISA_CODIGO_REGEX = /^[A-Z0-9-]{3,20}$/;
const PESQUISA_API = (window.UC3_CONFIG && window.UC3_CONFIG.pesquisaApi) || "";
const VERSAO_JOGO = (window.UC3_CONFIG && window.UC3_CONFIG.versao) || "dev";

function codigoPesquisa() {
  try { return localStorage.getItem(PESQUISA_KEY_CODIGO) || ""; } catch (e) { return ""; }
}

function plataforma() {
  if (location.protocol === "app:") return "desktop";
  if (window.Capacitor) return "android";
  return "navegador";
}

function registrarPesquisa(evento) {
  const codigo = codigoPesquisa();
  if (!codigo) return;
  const registro = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    codigo,
    ts: new Date().toISOString(),
    versao: VERSAO_JOGO,
    plataforma: plataforma(),
    ...evento,
  };
  const historico = lerJSONLocal(PESQUISA_KEY_HISTORICO, []);
  historico.push(registro);
  gravarJSONLocal(PESQUISA_KEY_HISTORICO, historico.slice(-3000));
  const fila = lerJSONLocal(PESQUISA_KEY_FILA, []);
  fila.push(registro);
  gravarJSONLocal(PESQUISA_KEY_FILA, fila);
  enviarFilaPesquisa();
}

let envioEmAndamento = false;
async function enviarFilaPesquisa() {
  if (!PESQUISA_API || envioEmAndamento) return;
  const fila = lerJSONLocal(PESQUISA_KEY_FILA, []);
  if (fila.length === 0) return;
  envioEmAndamento = true;
  const lote = fila.slice(0, 100);
  try {
    const res = await fetch(PESQUISA_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lote),
    });
    if (res.ok) {
      const enviados = new Set(lote.map(r => r.id));
      // Relê a fila: pode ter entrado registro novo enquanto o envio rodava.
      gravarJSONLocal(PESQUISA_KEY_FILA, lerJSONLocal(PESQUISA_KEY_FILA, []).filter(r => !enviados.has(r.id)));
    }
  } catch (e) {
    /* sem internet ou servidor fora do ar: fica na fila pra próxima tentativa */
  } finally {
    envioEmAndamento = false;
  }
}

// O endereço de verificação mora ao lado do de envio (/api/registro -> /api/codigo).
async function verificarCodigo(codigo) {
  try {
    const url = PESQUISA_API.replace(/\/registro$/, "/codigo") + "?c=" + encodeURIComponent(codigo);
    const res = await fetch(url);
    if (!res.ok) return "sem-conexao";
    const { valido } = await res.json();
    return valido ? "valido" : "invalido";
  } catch (e) {
    return "sem-conexao";
  }
}

/* Resumo por etapa investigativa: quantos itens marcou, quantos dos
   relevantes do caso pegou e quantos distratores gastou. É o que permite
   analisar o "como" do raciocínio, não só se acertou o diagnóstico. */
function resumoEtapa(itens, escolhidos) {
  return {
    marcados: escolhidos.length,
    relevantesMarcados: escolhidos.filter(i => itens[i].relevante).length,
    relevantesTotal: itens.filter(it => it.relevante).length,
    distratoresMarcados: escolhidos.filter(i => !itens[i].relevante).length,
  };
}

function baixarRegistrosPesquisa() {
  const historico = lerJSONLocal(PESQUISA_KEY_HISTORICO, []);
  const blob = new Blob([JSON.stringify(historico, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `registros-uc3-${codigoPesquisa() || "sem-codigo"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------------- Pesquisa (código de participante) ---------------- */
function renderPesquisa() {
  const codigo = codigoPesquisa();
  const historico = lerJSONLocal(PESQUISA_KEY_HISTORICO, []).filter(r => r.codigo === codigo);
  const casos = historico.filter(r => r.tipo === "caso").length;
  const pendentes = lerJSONLocal(PESQUISA_KEY_FILA, []).length;
  return `
    <p class="stage-kicker">Projeto de pesquisa · FMUSP</p>
    <h1 class="stage-title">Participante da pesquisa</h1>
    <p class="stage-hint">Se você assinou o TCLE e recebeu um código de participante, digite-o aqui. A partir daí o jogo registra, só com esse código, os casos que você conclui (tempo, etapas, acertos). Nenhum nome, e-mail ou número USP é coletado. Sem código, nada é registrado.</p>
    ${codigo ? `
      <div class="intro-panel">
        <p class="intro-panel-title">Código ativo: ${codigo}</p>
        <p>${casos} caso(s) registrado(s) neste aparelho.${PESQUISA_API ? (pendentes ? ` ${pendentes} registro(s) aguardando envio (sem internet?).` : " Tudo enviado.") : ""}</p>
      </div>
      <div class="actions">
        <button class="btn ghost" data-pesquisa-baixar>Baixar meus registros (.json)</button>
        <button class="btn ghost" data-pesquisa-sair>Remover código deste aparelho</button>
      </div>
    ` : `
      <div class="desafio-filtros">
        <label class="desafio-filtro-label">Código de participante
          <input type="text" data-pesquisa-codigo maxlength="20" placeholder="ex.: UC3-0427" autocomplete="off" autocapitalize="characters">
        </label>
      </div>
      <p class="stage-hint" data-pesquisa-erro></p>
      <div class="actions"><button class="btn primary" data-pesquisa-salvar>Salvar código</button></div>
    `}
    <div class="actions"><button class="btn ghost" data-voltar-home>Voltar</button></div>`;
}

function wirePesquisa() {
  const voltar = document.querySelector("[data-voltar-home]");
  if (voltar) voltar.addEventListener("click", voltarHome);
  const salvar = document.querySelector("[data-pesquisa-salvar]");
  if (salvar) salvar.addEventListener("click", async () => {
    const campo = document.querySelector("[data-pesquisa-codigo]");
    const erro = document.querySelector("[data-pesquisa-erro]");
    const valor = campo.value.trim().toUpperCase();
    if (!PESQUISA_CODIGO_REGEX.test(valor)) {
      erro.textContent = "Código inválido: use de 3 a 20 letras, números ou hífen, exatamente como recebeu.";
      return;
    }
    // Com servidor configurado, o código só é aceito se estiver na lista de
    // códigos distribuídos (tabela "codigos" do D1): um erro de digitação não
    // vira um participante fantasma com dados que ninguém consegue vincular.
    if (PESQUISA_API) {
      salvar.disabled = true;
      erro.textContent = "Verificando código...";
      const situacao = await verificarCodigo(valor);
      salvar.disabled = false;
      if (situacao === "invalido") {
        erro.textContent = "Código não encontrado. Confira se digitou exatamente como recebeu.";
        return;
      }
      if (situacao === "sem-conexao") {
        erro.textContent = "Não foi possível verificar o código agora. Conecte-se à internet e tente de novo.";
        return;
      }
    }
    try { localStorage.setItem(PESQUISA_KEY_CODIGO, valor); } catch (e) { /* best-effort */ }
    render();
  });
  const sair = document.querySelector("[data-pesquisa-sair]");
  if (sair) sair.addEventListener("click", () => {
    try { localStorage.removeItem(PESQUISA_KEY_CODIGO); } catch (e) { /* best-effort */ }
    render();
  });
  const baixar = document.querySelector("[data-pesquisa-baixar]");
  if (baixar) baixar.addEventListener("click", baixarRegistrosPesquisa);
}
