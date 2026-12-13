/* ---------------- Jogo Clínico UC3 — motor ----------------
   Mesmo motor do protótipo original (game/index.html), reorganizado para:
   - carregar casos de arquivos JSON em cases/ (via fetch) em vez de um
     objeto CASO fixo no código;
   - telas de início, seleção (por prova/tema, por área, desafio) e ranking;
   - um desafio de N casos vira uma "nota final" (média 0-10, como na UC3 de
     verdade) que decide aprovação, com direito a recuperação se reprovar.
   Esse arquivo é compartilhado, sem alteração, pelos três empacotamentos do
   jogo (Electron, Android/Capacitor e navegador comum) — por isso usa só
   fetch()/localStorage/DOM padrão, nada específico de plataforma. */

const STAGES = ["intro", "anamnese", "exame", "hipoteses", "exames", "diagnostico", "conduta", "resultado"];
const RANKING_KEY = "uc3-ranking-desafios";
const DESAFIO_TAMANHO = 10;
const RECUPERACAO_TAMANHO = 5;
const RECUPERACAO_MINIMO_ACERTOS = 3;
const NOTA_MINIMA_APROVACAO = 5;
const NOTA_APROVACAO_RECUPERACAO = 5; // nota final trava nesse valor se passar na recuperação, nunca mais que isso
const NOTA_MINIMA_PARA_RECUPERACAO = 3; // abaixo disso, reprovação direta: nem tem direito a fazer a recuperação

// Pontuação de cada caso, em pontos brutos (não na escala 0-10 ainda):
// diagnóstico e conduta certos pesam mais que a investigação em si, porque
// são a decisão final — quem acerta os dois já passa (empatam exatamente em
// NOTA_MINIMA_APROVACAO), mesmo sem listar a hipótese certa nem investigar
// com eficiência. Mas nenhum componente é obrigatório pra passar: a nota é
// sempre a soma direta das 5 partes, sem trava — quem tem uma investigação
// muito boa e lista a hipótese certa, por exemplo, pode passar mesmo errando
// o diagnóstico final, do mesmo jeito que quem acerta diagnóstico e conduta
// passa mesmo sem ter investigado bem. Ver DIVISOR_NOTA logo abaixo para a
// conversão pra escala 0-10.
const PONTOS_HIPOTESE_LISTADA = 20;
const PONTOS_HIPOTESE_PRIMEIRO_LUGAR = 10;
const PONTOS_DIAGNOSTICO_CERTO = 30;
const PONTOS_CONDUTA_CERTA = 30;
const PONTOS_EFICIENCIA_MAXIMO = 30;
const DIVISOR_NOTA = (PONTOS_HIPOTESE_LISTADA + PONTOS_HIPOTESE_PRIMEIRO_LUGAR + PONTOS_DIAGNOSTICO_CERTO + PONTOS_CONDUTA_CERTA + PONTOS_EFICIENCIA_MAXIMO) / 10; // 12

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

// Progresso salvo no aparelho: casos no meio (pra fechar o app ou sair do caso
// não zerar o PI já gasto), avaliação em andamento e resultado de cada caso.
const ANDAMENTO_KEY = "uc3-casos-andamento";
const AVALIACAO_KEY = "uc3-avaliacao-atual";
const FEITOS_KEY = "uc3-casos-feitos";
// Orçamento de PI como fração do custo de todos os itens do caso: sem folga
// pra pedir tudo, mas sempre cabe todo item relevante mais uma folga pra erro:
// FOLGA_PI fixo + FOLGA_PROPORCIONAL do custo dos relevantes (só com 6 pontos,
// em casos de exames caros o aluno não podia errar nenhuma pergunta).
const FRACAO_PI = 0.65;
const FOLGA_PI = 6;
const FOLGA_PROPORCIONAL = 0.25;

let casesIndex = [];
let state = { screen: "home" };

// Avaliação em andamento (desafio ou recuperação) — fica FORA de `state` de
// propósito: `state` é substituído por inteiro a cada novoJogo()/voltarMenu(),
// mas a avaliação precisa sobreviver a "pausar e voltar ao menu" no meio de
// um caso.
let avaliacaoAtual = null; // { tipo: "desafio"|"recuperacao", arquivos, indice, somaTotais, acertos, salvo, notaOriginal? }

// Filtro do Desafio (por prova e/ou tema) — também fora de `state` pelo mesmo
// motivo do avaliacaoAtual: precisa sobreviver a re-renders da tela de menu.
let desafioFiltro = { prova: null, tema: null };

// Última "etapa" (tela+fase) em que rolamos pro topo — usado só na tela de
// jogo, onde render() é chamado a cada clique (marcar um item de anamnese,
// abrir uma dica, etc.), não só ao trocar de etapa. Sem isso, qualquer clique
// jogava a página inteira lá pro topo de novo, mesmo sem mudar de tela.
let ultimaEtapaRolada = null;

async function boot() {
  try {
    const res = await fetch("cases/index.json");
    casesIndex = await res.json();
  } catch (e) {
    console.error("Falha ao carregar cases/index.json", e);
    casesIndex = [];
  }
  avaliacaoAtual = lerJSONLocal(AVALIACAO_KEY, null);
  if (sessionStorage.getItem("uc3-convidar") && placarURL() && !placarLocal()) state = { screen: "convite", etapa: "pergunta" };
  sessionStorage.removeItem("uc3-convidar");
  render();
  enviarFilaPesquisa();
  contaIniciar();
}

function lerJSONLocal(chave, padrao) {
  try {
    const raw = localStorage.getItem(chave);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* localStorage indisponível */ }
  return padrao;
}

function gravarJSONLocal(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* best-effort */ }
}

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

/* Embaralha um array in-place (Fisher-Yates). Usado pra randomizar a ordem
   de exibição de hipoteses/condutas — sem isso, a opção correta tende a
   ficar sempre na mesma posição (achado real: nos 21 casos atuais, tanto a
   hipótese quanto a conduta corretas estavam sempre no índice 0, dava pra
   "ganhar" só clicando na primeira opção sempre). Embaralhando aqui, uma
   vez por carregamento do caso, o problema fica resolvido de vez — pra
   qualquer caso, atual ou futuro, não importa a ordem em que foi escrito. */
function embaralharArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function chaveAndamento(arquivo, modoAvaliacao) {
  return `${modoAvaliacao || "livre"}:${arquivo}`;
}

function orcamentoPI(caso) {
  const itens = [...caso.anamnese, ...caso.exameFisico, ...caso.exames];
  const soma = lista => lista.reduce((t, it) => t + it.custo, 0);
  const total = soma(itens);
  const relevantes = soma(itens.filter(it => it.relevante));
  return Math.min(total, Math.max(Math.round(total * FRACAO_PI), relevantes + FOLGA_PI + Math.round(relevantes * FOLGA_PROPORCIONAL)));
}

/* ---------------- Tempo de consulta ----------------
   No mapa e no desafio, cada caso tem 15 minutos de relógio (o parâmetro de
   agenda do SUS), que correm 3x mais rápido: 5 minutos de verdade. A hora de
   início fica salva, então sair ou recarregar a página não zera o relógio. */
const CONSULTA_SEG = 15 * 60;
const RELOGIO_VELOCIDADE = 3;
const RELOGIOS_KEY = "uc3-relogios";

function ligarRelogio() {
  const chave = chaveAndamento(state.arquivo, state.modoAvaliacao);
  const relogios = lerJSONLocal(RELOGIOS_KEY, {});
  if (!relogios[chave]) { relogios[chave] = Date.now(); gravarJSONLocal(RELOGIOS_KEY, relogios); }
  state.cronometrado = true;
  state.relogioInicio = relogios[chave];
}

// Sem argumento de modo apaga só o caso; com prefixo, apaga a avaliação inteira.
function desligarRelogios(prefixo) {
  const relogios = lerJSONLocal(RELOGIOS_KEY, {});
  Object.keys(relogios).filter(k => k.startsWith(prefixo)).forEach(k => delete relogios[k]);
  gravarJSONLocal(RELOGIOS_KEY, relogios);
}

const segundosRestantes = () => Math.max(0, CONSULTA_SEG - (Date.now() - state.relogioInicio) / 1000 * RELOGIO_VELOCIDADE);
function textoRelogio() {
  const s = Math.ceil(segundosRestantes());
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

setInterval(() => {
  if (state.screen !== "game" || !state.cronometrado || STAGES[state.stageIdx] === "resultado") return;
  if (segundosRestantes() <= 0) {
    state.tempoEsgotado = true;
    state.dicaAberta = false;
    state.stageIdx = STAGES.indexOf("resultado");
    if (typeof calar === "function") calar();
    render();
    return;
  }
  const el = document.querySelector("[data-relogio]");
  if (el) {
    el.textContent = textoRelogio();
    el.parentElement.classList.toggle("acabando", segundosRestantes() <= 180);
  }
}, 200);

function salvarProgresso() {
  if (avaliacaoAtual && !avaliacaoAtual.salvo) gravarJSONLocal(AVALIACAO_KEY, avaliacaoAtual);
  else { try { localStorage.removeItem(AVALIACAO_KEY); } catch (e) { /* best-effort */ } }
  if (state.screen !== "game") return;
  const andamento = lerJSONLocal(ANDAMENTO_KEY, {});
  const chave = chaveAndamento(state.arquivo, state.modoAvaliacao);
  if (STAGES[state.stageIdx] === "resultado") delete andamento[chave];
  // Na apresentação nada foi revelado ainda: não há o que guardar.
  else if (state.stageIdx > 0) andamento[chave] = { ...state, versao: VERSAO_JOGO, decorrido: Date.now() - state.inicio };
  gravarJSONLocal(ANDAMENTO_KEY, andamento);
}

async function selecionarCaso(arquivo, modoAvaliacao) {
  const salvo = lerJSONLocal(ANDAMENTO_KEY, {})[chaveAndamento(arquivo, modoAvaliacao)];
  if (salvo && salvo.versao === VERSAO_JOGO) {
    state = { ...salvo, inicio: Date.now() - salvo.decorrido };
    ultimaEtapaRolada = null;
    ligarRelogio();
    render();
    return;
  }
  try {
    const res = await fetch(`cases/${arquivo}`);
    const caso = await res.json();
    embaralharArray(caso.hipoteses);
    embaralharArray(caso.condutas);
    // Itens de investigação também: nos arquivos os relevantes vêm no topo.
    embaralharArray(caso.anamnese);
    embaralharArray(caso.exameFisico);
    embaralharArray(caso.exames);
    caso.pi_inicial = orcamentoPI(caso);
    novoJogo(caso, modoAvaliacao || null, arquivo);
  } catch (e) {
    console.error(`Falha ao carregar cases/${arquivo}`, e);
  }
}

function novoJogo(caso, modoAvaliacao, arquivo) {
  state = {
    screen: "game",
    arquivo,
    caso,
    stageIdx: 0,
    pi: caso.pi_inicial,
    anamnesePicked: [],
    examePicked: [],
    hipotesesPicked: [],
    hipotesesTravadas: false,
    examesPicked: [],
    diagnostico: null,
    conduta: null,
    dicasReveladas: 0,
    dicaAberta: false,
    modoAvaliacao: modoAvaliacao || null, // null | "desafio" | "recuperacao"
    avaliacaoAplicada: false,
    mostrarRevisao: false,
    inicio: Date.now(),
    registrado: false,
  };
  ligarRelogio();
  render();
}

function voltarMenu() {
  // Quem entrou no caso pelo mapa volta pro hospital, não pra lista de casos.
  if (veioDoMapa) { state = { screen: "mapa" }; render(); return; }
  state = { screen: "menu", menuTab: state.menuTab || "prova" };
  render();
}

function voltarHome() {
  veioDoMapa = false;
  state = { screen: "home" };
  render();
}

/* ---------------- Desafio e Recuperação ----------------
   Um desafio sorteia DESAFIO_TAMANHO casos aleatórios (sem repetir); ao
   final, a nota é a MÉDIA das notas de cada caso (0-10, igual boletim da
   UC3) — precisa >= NOTA_MINIMA_APROVACAO pra passar. Reprovou? Pode fazer
   uma recuperação: RECUPERACAO_TAMANHO casos difíceis, precisa acertar o
   diagnóstico em pelo menos RECUPERACAO_MINIMO_ACERTOS pra passar — e, se
   passar, a nota final trava em NOTA_APROVACAO_RECUPERACAO (nunca mais que
   isso), do jeito que funciona recuperação de verdade. */
function embaralhar(lista) {
  return embaralharArray([...lista]);
}

/* Um caso com prova:"Todas" (tema que cai em qualquer prova da UC3) bate com
   QUALQUER filtro de prova selecionado, em vez de exigir um filtro "Todas"
   à parte — reflete o mesmo tema aparecendo em P1, P2, P3 e P4 ao mesmo
   tempo, não uma quinta categoria isolada. */
function casesFiltrados() {
  return casesIndex.filter(c =>
    (!desafioFiltro.prova || c.prova === desafioFiltro.prova || c.prova === "Todas") &&
    (!desafioFiltro.tema || c.tema === desafioFiltro.tema)
  );
}

function iniciarDesafio(tamanho) {
  desligarRelogios("desafio:");
  const pool = casesFiltrados();
  const escolhidos = embaralhar(pool).slice(0, Math.min(tamanho, pool.length));
  avaliacaoAtual = { tipo: "desafio", arquivos: escolhidos.map(c => c.arquivo), indice: 0, somaTotais: 0, acertos: 0, salvo: false };
  jogarProximaDaAvaliacao();
}

function iniciarRecuperacao(notaOriginal) {
  desligarRelogios("recuperacao:");
  const dificeis = embaralhar(casesIndex.filter(c => c.dificuldade === "dificil"));
  const resto = embaralhar(casesIndex.filter(c => c.dificuldade !== "dificil"));
  const escolhidos = [...dificeis, ...resto].slice(0, Math.min(RECUPERACAO_TAMANHO, casesIndex.length));
  avaliacaoAtual = { tipo: "recuperacao", arquivos: escolhidos.map(c => c.arquivo), indice: 0, somaTotais: 0, acertos: 0, salvo: false, notaOriginal };
  jogarProximaDaAvaliacao();
}

function jogarProximaDaAvaliacao() {
  if (!avaliacaoAtual || avaliacaoAtual.indice >= avaliacaoAtual.arquivos.length) return;
  selecionarCaso(avaliacaoAtual.arquivos[avaliacaoAtual.indice], avaliacaoAtual.tipo);
}

function notaDoTotal(total) {
  return total / DIVISOR_NOTA;
}

function carregarRanking() {
  try {
    const raw = localStorage.getItem(RANKING_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* localStorage indisponível — ranking fica vazio */ }
  return [];
}

function salvarResultadoRanking(entrada) {
  const ranking = carregarRanking();
  ranking.push(entrada);
  ranking.sort((a, b) => b.notaFinal - a.notaFinal);
  try { localStorage.setItem(RANKING_KEY, JSON.stringify(ranking.slice(0, 50))); } catch (e) { /* best-effort */ }
}

function pedirDica() {
  const total = (state.caso.burns.dicas || []).length;
  if (state.dicasReveladas < total) state.dicasReveladas++;
  state.dicaAberta = true;
  render();
}

function fecharDica() {
  state.dicaAberta = false;
  render();
}

function gastarPI(custo) {
  state.pi = Math.max(0, state.pi - custo);
}

function stepperHTML() {
  const jogaveis = STAGES.slice(0, -1); // sem "resultado"
  return `<div class="stepper">${jogaveis.map((s, i) => {
    let cls = "seg";
    if (i < state.stageIdx) cls += " done";
    else if (i === state.stageIdx) cls += " now";
    return `<div class="${cls}"></div>`;
  }).join("")}</div>`;
}

function hudHTML(stage) {
  // A barra mostra o PI (orçamento de investigação), não a nota: antes ela
  // se chamava "Nota" e ia de 10 pra baixo, o que confundia com a nota
  // final do caso (dava pra terminar com a barra em 3.5 e tirar 9.3).
  const low = (state.pi / state.caso.pi_inicial) * 10 <= 3;
  const pct = Math.max(0, Math.min(100, (state.pi / state.caso.pi_inicial) * 100));
  const faseNum = Math.min(STAGES.indexOf(stage) + 1, 6);
  return `
  <div class="hud">
    <div class="hud-left">
      ${stage !== "resultado" ? `<button class="btn ghost hud-exit" data-menu title="Sair e voltar ao menu">← Menu</button>` : ""}
      ${stage === "resultado" ? "" : `<div class="pi-meter" title="Pontos de Investigação: orçamento que cada pergunta, manobra ou exame consome. Não é a nota do caso.">
        <span class="pi-name">Pontos de investigação</span>
        <div class="pi-track"><div class="pi-fill ${low ? "low" : ""}" style="width:${pct}%"></div></div>
        <span class="pi-text ${low ? "low" : ""}">${state.pi}/${state.caso.pi_inicial}</span>
      </div>`}
    </div>
    ${state.cronometrado && stage !== "resultado" ? `<div class="relogio ${segundosRestantes() <= 180 ? "acabando" : ""}" title="15 minutos de consulta, em relógio acelerado">Tempo de consulta <strong data-relogio>${textoRelogio()}</strong></div>` : ""}
    <div class="hud-fase">Etapa ${faseNum}/6</div>
  </div>`;
}

/* Burns aparece em três momentos fixos (abertura/nota baixa/fechamento) E
   sob demanda (dica) — as duas fontes competem pelo mesmo "slot" de popup;
   dica tem prioridade enquanto estiver aberta. */
function burnsFor(stage) {
  const burns = state.caso.burns;
  if (stage === "intro") return { who: "abertura", texto: burns.abertura };
  if (stage === "exames" && (state.pi / state.caso.pi_inicial) * 10 <= 3) return { who: "Poucos pontos", texto: burns.piBaixo };
  if (stage === "resultado") {
    const diagCorretoIdx = state.caso.hipoteses.findIndex(h => h.correta);
    const diagCerto = state.diagnostico === diagCorretoIdx;
    if (diagCerto) return { who: "fechamento", texto: burns.fechamento };
    return {
      who: "fechamento",
      texto: "Não foi dessa vez. Releia a explicação com calma, o raciocínio clínico se constrói errando e corrigindo. Bora pro próximo.",
    };
  }
  return null;
}

function burnsPopHTML(entry, fechavel) {
  if (!entry) return "";
  return `
  <div class="burns-pop">
    <div class="bubble">
      ${fechavel ? `<button class="bubble-close" data-fechar-dica aria-label="Fechar dica">×</button>` : ""}
      <p class="who">Burns · ${entry.who}</p>
      <p>“${entry.texto}”</p>
    </div>
    <img class="burns-sprite" src="assets/burns.png" alt="Burns">
  </div>`;
}

/* Botão de dica: sempre visível nas etapas investigativas. O popup em si só
   aparece quando dicaAberta=true (fechável com "×", reabre clicando de novo
   no botão — que também libera a próxima dica, se houver). */
function dicasControlHTML(stage) {
  if (stage === "intro" || stage === "resultado") return "";
  const dicas = state.caso.burns.dicas || [];
  if (dicas.length === 0) return "";
  const label = state.dicasReveladas === 0 ? "Pedir dica ao Burns" : `Ver dica (${state.dicasReveladas}/${dicas.length})`;
  return `<button class="hint-btn" data-dica>${label}</button>`;
}

function dicaPopupHTML(stage) {
  if (!state.dicaAberta || stage === "intro" || stage === "resultado") return null;
  const dicas = state.caso.burns.dicas || [];
  if (state.dicasReveladas === 0) return null;
  const texto = dicas.slice(0, state.dicasReveladas).map((d, i) => `Dica ${i + 1}: ${d}`).join("<br><br>");
  return { who: "dica", texto };
}

function vitalsHTML() {
  return `<div class="vitals">${state.caso.sinais_vitais.map(v => `
    <div class="vital ${v.flag ? "flag" : ""}"><div class="l">${v.l}</div><div class="v">${v.v} <span style="font-size:10px;color:var(--ink-faint)">${v.u}</span></div></div>
  `).join("")}</div>`;
}

let ultimaNarracao = null;
let dicasFaladas = 0; // quantas dicas do caso atual o Burns já disse

/* Voz dentro do caso: o Burns comenta, e o paciente responde na anamnese. Cada
   fala sai uma vez só; da dica, fala apenas a que acabou de ser pedida. */
function narrar(stage, dica) {
  if (typeof falar !== "function") return; // as vozes vêm do mapa.js
  if (stage === "intro") dicasFaladas = 0;
  if (dica && state.dicasReveladas > dicasFaladas) {
    dicasFaladas = state.dicasReveladas;
    calar();
    falar(`Dica ${dicasFaladas}. ${state.caso.burns.dicas[dicasFaladas - 1]}`, "M", .7);
    return;
  }
  const entrada = burnsFor(stage);
  const chave = entrada ? state.caso.id + "|" + entrada.texto : null;
  if (!chave || chave === ultimaNarracao) return;
  ultimaNarracao = chave;
  calar();
  falar(entrada.texto, "M", .7);
}

function render() {
  desenhar();
  salvarProgresso();
}

function desenhar() {
  const app = document.getElementById("app");

  // Fora da tela de jogo não há repetição de render() por clique dentro da
  // mesma tela (cada clique aqui já é uma navegação de verdade), então rola
  // pro topo sempre — e zera o controle usado só na tela de jogo, garantindo
  // que da próxima vez que um caso abrir, role pro topo mesmo que por
  // coincidência caia na mesma etapa (stageIdx) de antes.
  if (state.screen === "home") {
    ultimaEtapaRolada = null;
    ultimaNarracao = null;
    if (typeof calar === "function") calar();
    app.innerHTML = `<div class="game-window">${renderHome()}</div>`;
    wireHome();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "avatar") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar"><span class="window-title">Grand Round UC3 · Meu boneco</span></div>
        <div class="scene">
          <div class="actions menu-topo"><button class="btn ghost" data-avatar-pronto>← Pronto</button></div>
          ${avatarHTML()}
        </div>
      </div>`;
    const volta = state.volta || "home";
    app.querySelector("[data-avatar-pronto]").addEventListener("click", () => {
      if (placarLocal()) enviarPlacar().then(() => { placarCache = null; if (state.screen === "ranking") render(); });
      if (volta === "home") return voltarHome();
      state = { screen: volta };
      render();
    });
    wireAvatar();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "convite") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar"><span class="window-title">Grand Round UC3 · Ranking</span></div>
        <div class="scene">${conviteHTML()}</div>
      </div>`;
    wireConvite();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "conta") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar"><span class="window-title">Grand Round UC3 · Minha conta</span></div>
        <div class="scene">
          <div class="actions menu-topo"><button class="btn ghost" data-voltar-home>← Voltar</button></div>
          ${contaHTML()}
        </div>
      </div>`;
    app.querySelector("[data-voltar-home]").addEventListener("click", voltarHome);
    wireConta();
    return;
  }

  if (state.screen === "como") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar"><span class="window-title">Grand Round UC3 · Como jogar</span></div>
        <div class="scene">
          <div class="actions menu-topo"><button class="btn ghost" data-voltar-home>← Voltar</button></div>
          ${comoJogarHTML()}
        </div>
      </div>`;
    app.querySelector("[data-voltar-home]").addEventListener("click", voltarHome);
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "ranking") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar">
          <span class="window-title">Grand Round UC3 · Ranking</span>
        </div>
        <div class="scene"><div class="actions menu-topo"><button class="btn ghost" data-voltar-home>← Voltar</button></div>${renderRanking()}</div>
      </div>`;
    wireRanking();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "formatura") {
    ultimaEtapaRolada = null;
    if (typeof calar === "function") calar();
    app.innerHTML = `<div class="game-window">${formaturaHTML()}</div>`;
    wireFormatura();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "pesquisa") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar">
          <span class="window-title">Grand Round UC3 · Pesquisa</span>
        </div>
        <div class="scene">${renderPesquisa()}</div>
      </div>`;
    wirePesquisa();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "mapa") {
    ultimaEtapaRolada = null;
    app.innerHTML = renderMapa();
    wireMapa();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  if (state.screen === "menu") {
    ultimaEtapaRolada = null;
    app.innerHTML = `
      <div class="game-window">
        <div class="window-bar">
          <span class="window-title">Grand Round UC3</span>
        </div>
        <div class="scene">
          <div class="actions menu-topo"><button class="btn ghost" data-voltar-home>← Voltar</button></div>
          ${renderMenu()}
        </div>
      </div>`;
    wireMenu();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  const stage = STAGES[state.stageIdx];
  const dicaPop = dicaPopupHTML(stage);
  app.innerHTML = `
    <div class="game-window">
      <div class="window-bar">
        <span class="window-title">Grand Round UC3${stage === "resultado" ? " · " + state.caso.tema : ""}</span>
        ${typeof falar === "function" ? `<button class="hint-btn" data-som style="margin:0 0 0 auto;flex:none">${vozLigada() ? "Som ligado" : "Som desligado"}</button>` : ""}
      </div>
      ${hudHTML(stage)}
      <div class="scene">
        ${stage === "resultado" ? "" : stepperHTML()}
        ${renderStage(stage)}
        ${dicasControlHTML(stage)}
        ${dicaPop ? burnsPopHTML(dicaPop, true) : burnsPopHTML(burnsFor(stage), false)}
      </div>
    </div>`;
  wireStage(stage);
  const som = app.querySelector("[data-som]");
  if (som) som.addEventListener("click", () => {
    gravarJSONLocal(VOZ_KEY, !vozLigada());
    calar();
    som.textContent = vozLigada() ? "Som ligado" : "Som desligado";
  });
  narrar(stage, dicaPop);
  // Só rola pro topo quando a etapa realmente muda (ex.: "Ir pro exame
  // físico"), não a cada clique dentro da mesma etapa (marcar um item,
  // abrir/fechar dica, reordenar hipótese) — senão a página pula pro topo
  // toda vez que render() é chamado de novo pro mesmo lugar.
  if (ultimaEtapaRolada !== state.stageIdx) {
    window.scrollTo({ top: 0, behavior: "instant" });
    ultimaEtapaRolada = state.stageIdx;
  }
}

/* ---------------- Tela inicial ---------------- */
// Ícones de traço, no lugar de emojis.
const ICONES = {
  mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
  casos: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
};
const icone = nome => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;

function renderHome() {
  const modo = (attr, cor, ic, titulo, texto, rodape) => `
    <button class="home-modo ${cor}" ${attr}>
      <span class="home-modo-icone">${icone(ic)}</span>
      <span class="home-modo-textos"><strong>${titulo}</strong><span>${texto}</span><em>${rodape}</em></span>
    </button>`;
  return `
    <div class="home-scene">
      <header class="capa-topo">
        <p class="home-selo">FMUSP</p>
        <h1 class="home-title">Grand <span>Round</span> <b>UC3</b></h1>
      </header>
      <div class="capa-cena">
        <canvas data-capa width="1520" height="760" role="img" aria-label="A Faculdade de Medicina vista da Avenida Doutor Arnaldo"></canvas>
        <div class="capa-guia">
          <div class="capa-retrato"><img src="assets/burns.png" alt="Professor Burns"><span class="capa-nome">Prof. Burns</span></div>
          <p class="capa-fala">Doutor(a), tem paciente te esperando. Por onde você começa?</p>
        </div>
      </div>
      <div class="home-modos">
        ${modo("data-ir-mapa", "laranja", "mapa", "Jogar no mapa", "Vista o jaleco e vá atender no HC, no ICB e no HU.", `${totalFases()} fases`)}
        ${modo("data-ir-jogar", "azul", "casos", "Jogar por casos", "Prova chegando? Escolha o tema e treine.", `${casesIndex.length} casos`)}
      </div>
      <nav class="home-nav">
        <button class="amarelo" data-ir-como>Como jogar</button>
        <button class="roxo" data-ir-ranking>Ranking</button>
        <button class="rosa" data-ir-avatar>Meu boneco</button>
        <button class="verde" data-ir-pesquisa>Pesquisa${codigoPesquisa() ? ` · ${codigoPesquisa()}` : ""}</button>
      </nav>
      ${contaLinkHTML()}
    </div>`;
}

// A capa usa a mesma arte do mapa: a Medicina, a Dr. Arnaldo e o 701U-10.
function desenharCapa() {
  const tela = document.querySelector("[data-capa]");
  if (!tela || typeof fachadaMedicina !== "function") return;
  const g = tela.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  const poli = (cor, pontos) => { g.fillStyle = cor; g.beginPath(); pontos.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); g.strokeStyle = "rgba(60,50,40,.45)"; g.lineWidth = 1; g.stroke(); };
  const ceu = g.createLinearGradient(0, 0, 0, 300);
  ceu.addColorStop(0, "#4aa7e8"); ceu.addColorStop(.65, "#a9dcf5"); ceu.addColorStop(1, "#ffe1b0");
  g.fillStyle = ceu; g.fillRect(0, 0, 760, 380);
  bola(g, "rgba(255,226,120,.45)", 660, 62, 44); bola(g, "#ffd54a", 660, 62, 29);
  [[90, 60, 1], [250, 38, .7], [540, 100, .85]].forEach(([x, y, k]) => [[0, 0, 20], [24, -8, 25], [52, 0, 19], [26, 6, 22]].forEach(([dx, dy, r]) => bola(g, "#fff", x + dx * k, y + dy * k, r * k)));
  // cidade ao fundo
  [["#8fb3d9", 0, 190, 60], ["#a7a0d4", 70, 220, 46], ["#f0a98a", 126, 205, 52], ["#9cc7b6", 560, 200, 54], ["#f3b96b", 624, 224, 48], ["#8fb3d9", 682, 180, 78]].forEach(([cor, x, y, w]) => {
    pintar(g, cor, x, y, w, 320 - y);
    for (let j = y + 10; j < 290; j += 18) for (let i = x + 8; i < x + w - 8; i += 15) pintar(g, "rgba(255,255,255,.55)", i, j, 6, 8);
  });
  pintar(g, "#79bd6a", 0, 278, 760, 40);
  g.save(); g.translate(440, 312); g.scale(1.55, 1.55); g.translate(-440, -312);
  fachadaMedicina(g, 340, 200, 312, poli);
  g.restore();
  [[215, 270], [178, 292], [668, 268], [712, 290], [245, 296], [634, 296]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.scale(1.7, 1.7); arvore(g, 0, 0); g.restore(); });
  pintar(g, "#e8dcc0", 0, 312, 760, 18); pintar(g, "#5d6469", 0, 330, 760, 50);
  for (let x = 8; x < 760; x += 56) pintar(g, "#f7e58a", x, 353, 30, 5);
  g.save(); g.translate(560, 318); g.scale(1.2, 1.2); desenharOnibus(g, 0, 0, false); g.restore();
}

function wireHome() {
  desenharCapa();
  const conta = document.querySelector("[data-ir-conta]");
  const boneco = document.querySelector(".home-nav [data-ir-avatar]");
  if (boneco) boneco.addEventListener("click", () => { state = { screen: "avatar" }; render(); });
  if (conta) conta.addEventListener("click", () => { state = { screen: "conta" }; render(); });
  const jogar = document.querySelector("[data-ir-jogar]");
  if (jogar) jogar.addEventListener("click", () => { state.screen = "menu"; render(); });
  const mapa = document.querySelector("[data-ir-mapa]");
  if (mapa) mapa.addEventListener("click", () => { state = { screen: "mapa" }; render(); });
  const ranking = document.querySelector("[data-ir-ranking]");
  if (ranking) ranking.addEventListener("click", () => { state.screen = "ranking"; render(); });
  const comoJogar = document.querySelector("[data-ir-como]");
  if (comoJogar) comoJogar.addEventListener("click", () => { state = { screen: "como" }; render(); });
  const pesquisa = document.querySelector("[data-ir-pesquisa]");
  if (pesquisa) pesquisa.addEventListener("click", () => { state = { screen: "pesquisa" }; render(); });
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

/* ---------------- Ranking entre alunos (opcional) ---------------- */
// Separado da pesquisa: sem código de participante. Só entra quem escolhe um
// apelido e marca que entendeu que ele e a pontuação ficam visíveis a todos.
const PLACAR_KEY = "uc3-placar";
let placarCache = null; // {total, top, erro} do último GET
let placarBuscando = false;
let placarMsg = "";

function placarURL() { return PESQUISA_API ? PESQUISA_API.replace(/\/registro$/, "/placar") : ""; }
function placarLocal() { return lerJSONLocal(PLACAR_KEY, null); }

function novoSegredo() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function enviarPlacar(apelidoNovo) {
  const url = placarURL();
  const eu = placarLocal();
  if (!url || (!eu && !apelidoNovo)) return { ok: false, erro: "Ranking indisponível neste aparelho." };
  const segredo = eu ? eu.segredo : novoSegredo();
  const apelido = apelidoNovo || eu.apelido;
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo, apelido, avatar: textoAvatar(lerAvatar()) }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, erro: d.erro || "Não consegui entrar no ranking." };
    gravarJSONLocal(PLACAR_KEY, { segredo, apelido });
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: "Sem conexão. Tente de novo mais tarde." };
  }
}

/* Para o ranking vale a primeira vez que a pessoa fez cada caso, no mapa, por
   tema ou no desafio, mesmo que ainda não tivesse entrado no ranking. O jogo
   guarda o que foi escolhido nessa primeira vez (textos, nunca a nota: o
   servidor corrige com o gabarito) e envia quando a pessoa está no ranking. */
const PRIMEIRAS_KEY = "uc3-primeiras";
let enviandoPrimeiras = false;

function guardarPrimeira(arquivo, caso) {
  const primeiras = lerJSONLocal(PRIMEIRAS_KEY, {});
  if (primeiras[arquivo]) return;
  const txt = (lista, idx) => idx.map(i => lista[i].texto);
  primeiras[arquivo] = { quando: Date.now(), escolhas: {
    anamnese: txt(caso.anamnese, state.anamnesePicked),
    exameFisico: txt(caso.exameFisico, state.examePicked),
    exames: txt(caso.exames, state.examesPicked),
    hipoteses: txt(caso.hipoteses, state.hipotesesPicked),
    // podem faltar quando o tempo acaba
    diagnostico: caso.hipoteses[state.diagnostico]?.texto ?? null,
    conduta: caso.condutas[state.conduta]?.texto ?? null,
  } };
  gravarJSONLocal(PRIMEIRAS_KEY, primeiras);
}

async function enviarPrimeiras() {
  const eu = placarLocal();
  if (!eu || !placarURL() || enviandoPrimeiras) return;
  enviandoPrimeiras = true;
  for (const [arquivo, p] of Object.entries(lerJSONLocal(PRIMEIRAS_KEY, {}))) {
    if (p.enviado) continue;
    try {
      const res = await fetch(placarURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo: eu.segredo, caso: arquivo, ...p.escolhas }) });
      if (!res.ok && res.status !== 400) break;
      const atual = lerJSONLocal(PRIMEIRAS_KEY, {});
      atual[arquivo].enviado = true;
      gravarJSONLocal(PRIMEIRAS_KEY, atual);
      placarCache = null;
    } catch (e) { break; /* sem internet: tenta de novo depois */ }
  }
  enviandoPrimeiras = false;
}

async function sairDoPlacar() {
  const eu = placarLocal();
  if (!eu) return;
  try {
    const res = await fetch(placarURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo: eu.segredo, apagar: true }) });
    if (!res.ok) throw new Error("falhou");
    try { localStorage.removeItem(PLACAR_KEY); } catch (e) { /* best-effort */ }
    const primeiras = lerJSONLocal(PRIMEIRAS_KEY, {});
    Object.values(primeiras).forEach(p => delete p.enviado);
    gravarJSONLocal(PRIMEIRAS_KEY, primeiras);
    placarMsg = "Pronto: seu apelido e sua pontuação foram apagados do ranking.";
  } catch (e) {
    placarMsg = "Sem conexão: não consegui apagar agora. Tente de novo.";
  }
}

async function carregarPlacar() {
  if (placarBuscando || !placarURL()) return;
  placarBuscando = true;
  try {
    const res = await fetch(placarURL());
    placarCache = res.ok ? await res.json() : { erro: true };
  } catch (e) {
    placarCache = { erro: true };
  }
  placarBuscando = false;
  if (state.screen === "ranking") render();
}

function placarHTML() {
  if (!placarURL()) return "";
  if (!placarCache && !placarBuscando) enviarPrimeiras().then(carregarPlacar);
  const eu = placarLocal();
  const msg = placarMsg ? `<p class="stage-hint">${placarMsg}</p>` : "";
  const lista = !placarCache ? `<p class="stage-hint">Carregando o ranking…</p>`
    : placarCache.erro ? `<p class="stage-hint">Não consegui carregar o ranking agora (sem conexão?).</p>`
    : !placarCache.top.length ? `<p class="stage-hint">Ninguém entrou ainda. Seja a primeira pessoa!</p>`
    : `<ol class="ranking-list">${placarCache.top.map((r, i) => `<li class="ranking-item${eu && r.apelido.toLowerCase() === eu.apelido.toLowerCase() ? " ranking-eu" : ""}"><span class="ranking-pos">${i + 1}º</span><img class="ranking-avatar" src="${retratoAvatar(r.avatar)}" alt=""><span class="ranking-pontos">${r.vencidos}</span><span class="ranking-meta">${escaparHTML(r.apelido)} · casos vencidos (nota 5 ou mais) de ${r.casos} · média ${r.media.toFixed(1)}</span></li>`).join("")}</ol>`;
  const entrada = eu ? `
      <p class="stage-hint">Você está no ranking como <strong>${escaparHTML(eu.apelido)}</strong>. Vale a primeira vez que você fez cada caso; refazer melhora a sua nota, mas não muda o ranking.</p>
      <div class="avatar-mini"><img src="${retratoAvatar(textoAvatar(lerAvatar()))}" alt="Seu boneco"><button class="btn ghost" data-ir-avatar>Personalizar meu boneco</button></div>
      <div class="actions"><button class="btn ghost" data-placar-sair>Sair do ranking e apagar meus dados</button></div>` : `
      <div class="intro-panel">
        <p class="intro-panel-title">Quer entrar no ranking?</p>
        <p>É opcional e <strong>não tem relação com a pesquisa</strong>. Vale só a brincadeira entre colegas. Cada apelido só pode ser de uma pessoa. Guardamos apenas o apelido que você escolher, o seu boneco e a nota de cada caso (a nota é calculada pelo servidor e vale só a primeira vez que você fez cada caso, no mapa ou por tema, mesmo antes de entrar). Nada de nome, e-mail ou matrícula. Esses dados aparecem para todos que abrirem o ranking, e você pode sair e apagar tudo quando quiser. Não escolha um apelido que identifique você, se não quiser ser reconhecido.</p>
        <div class="avatar-mini"><img src="${retratoAvatar(textoAvatar(lerAvatar()))}" alt="Seu boneco"><button class="btn ghost" data-ir-avatar>Personalizar meu boneco</button></div>
        <input type="text" data-placar-apelido maxlength="20" placeholder="apelido (3 a 20 caracteres)" autocomplete="off">
        <label class="placar-aviso"><input type="checkbox" data-placar-aceite> Entendi que meu apelido e minha pontuação ficarão visíveis para todos.</label>
        <div class="actions"><button class="btn primary" data-placar-entrar>Entrar no ranking</button></div>
      </div>`;
  return `<p class="stage-kicker">Entre os alunos</p><h2>Ranking geral</h2>${msg}${lista}${entrada}`;
}

// Nomes dos slides de cada aula; o que faltar vem do texto do próprio caso.
const BURNS_NOME = "Prof. Dr. Luiz Fernando Ferraz da Silva (Burns)";
const PROFESSORES = {
  2: "Profa. Dra. Claudia Leite", 3: BURNS_NOME, 14: BURNS_NOME, 21: "Dra. Sharon Nina Admoni", 23: BURNS_NOME,
  26: "Profa. Elisabete Vicente", 27: "Profa. Elisabete Vicente", 38: BURNS_NOME, 47: BURNS_NOME,
  48: "Prof. Benedito Corrêa", 50: "Prof. Benedito Corrêa", 52: "Prof. Dr. Alexandre Bruni", 61: BURNS_NOME,
  63: "Profa. Vera Calich", 68: "Dr. Amaro Nunes Duarte Neto", 69: BURNS_NOME, 70: BURNS_NOME, 75: BURNS_NOME, 79: BURNS_NOME,
  4: "Raphael Oliveira", 5: "Mauricio Ricardo Moreira da Silva Filho", 7: "Prof. Barbuto", 8: "Prof. Barbuto", 17: "Prof. Barbuto", 20: "Prof. Barbuto", 22: "Prof. Barbuto", 24: "Profa. Thaís Mauad", 30: "Ana Marcia de Sá Guimarães", 31: "Prof. Barbuto", 32: "Nilton Lincopan", 34: "Profa. Elisabete Vicente", 39: "Profa. Elisabete Vicente", 40: "Profa. Elisabete Vicente", 41: "Profa. Elisabete Vicente", 42: "Dra. Princila Oliveira", 45: "Prof. Niels Olsen", 49: "Prof. Barbuto", 56: "André Bordini", 57: "Prof. Enrique Boccardo", 59: "Prof. Paolo Zanotto", 60: "Prof. Paolo Zanotto", 62: "Profa. Thaís Mauad", 64: "Prof. Barbuto", 65: "Prof. Dr. Luiz Fernando Ferraz da Silva", 66: "Prof. Barbuto", 67: "Prof. Barbuto", 72: "Prof. Barbuto", 73: "Dr. Vitor Ribeiro Paes", 77: "Prof. Dr. Luiz Fernando Ferraz da Silva", 78: "Prof. Enrique Boccardo", 81: "Prof. Barbuto", 83: "Profa. Deborah Schechtman",
};

function aulaHTML(tema, materia) {
  const m = /^Tema (\d+)/.exec(tema || "");
  if (!m) return "";
  const prof = PROFESSORES[+m[1]] || (/Aula:\s*(.+?)\.?\s*$/s.exec(materia || "") || [])[1];
  return `<p class="materia-aula"><strong>Aula:</strong> ${tema}${prof ? `<br><strong>Professor(a):</strong> ${prof}` : ""}</p>`;
}

function escaparHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function wirePlacar() {
  const boneco = document.querySelector("[data-ir-avatar]");
  if (boneco) boneco.addEventListener("click", () => { state = { screen: "avatar", volta: "ranking" }; render(); });
  const entrar = document.querySelector("[data-placar-entrar]");
  if (entrar) entrar.addEventListener("click", async () => {
    const apelido = document.querySelector("[data-placar-apelido]").value.trim();
    if (!document.querySelector("[data-placar-aceite]").checked) { placarMsg = "Marque a caixa para confirmar que entendeu."; render(); return; }
    entrar.disabled = true;
    const r = await enviarPlacar(apelido);
    placarMsg = r.ok ? "Você entrou no ranking!" : r.erro;
    if (r.ok) await enviarPrimeiras();
    placarCache = null;
    render();
  });
  const sair = document.querySelector("[data-placar-sair]");
  if (sair) sair.addEventListener("click", async () => {
    if (!confirm("Apagar seu apelido e sua pontuação do ranking geral?")) return;
    await sairDoPlacar();
    placarCache = null;
    render();
  });
}

/* Depois do primeiro login com o Google: pergunta se quer entrar no ranking. */
function conviteHTML() {
  if (state.etapa === "apelido") return `
    <h1 class="stage-title">Escolha seu apelido</h1>
    <p class="stage-hint">É o nome que aparece no ranking, ao lado do seu boneco, para todos que abrirem o jogo. Se não quiser ser reconhecido, escolha um que não identifique você.</p>
    ${placarMsg ? `<p class="conta-msg">${escaparHTML(placarMsg)}</p>` : ""}
    <input type="text" data-placar-apelido maxlength="20" placeholder="apelido (3 a 20 caracteres)" autocomplete="off">
    <label class="placar-aviso"><input type="checkbox" data-placar-aceite> Entendi que meu apelido e minha pontuação ficarão visíveis para todos.</label>
    <div class="actions"><button class="btn primary" data-convite-entrar>Entrar no ranking</button><button class="btn ghost" data-convite="depois">Agora não</button></div>`;
  if (state.etapa === "depois") return `
    <h1 class="stage-title">Tudo bem</h1>
    <p class="stage-hint">Se quiser participar mais tarde, é só tocar em <strong>Ranking</strong> na tela inicial. Lá você também pode sair quando quiser.</p>
    <div class="actions"><button class="btn primary" data-convite="fim">OK</button></div>`;
  if (state.etapa === "pronto") return `
    <h1 class="stage-title">Você está no ranking</h1>
    <p class="stage-hint">Vale a primeira vez que você fez cada caso. Para sair, é só tocar em <strong>Ranking</strong> na tela inicial.</p>
    <div class="actions"><button class="btn primary" data-convite="fim">OK</button></div>`;
  return `
    <h1 class="stage-title">Você quer participar do ranking?</h1>
    <p class="stage-hint">É opcional e não tem relação com a pesquisa: é só a brincadeira entre colegas.</p>
    <div class="actions"><button class="btn primary" data-convite="apelido">Sim, quero</button><button class="btn ghost" data-convite="depois">Agora não</button></div>`;
}

function wireConvite() {
  document.querySelectorAll("[data-convite]").forEach(b => b.addEventListener("click", () => {
    const etapa = b.dataset.convite;
    placarMsg = "";
    if (etapa === "fim") return voltarHome();
    if (etapa === "depois") localStorage.setItem("uc3-convite-ranking", "nao");
    state.etapa = etapa;
    render();
  }));
  const entrar = document.querySelector("[data-convite-entrar]");
  if (entrar) entrar.addEventListener("click", async () => {
    const apelido = document.querySelector("[data-placar-apelido]").value.trim();
    const aceite = document.querySelector("[data-placar-aceite]").checked;
    let erro = aceite ? "" : "Marque a caixa para confirmar que entendeu.";
    if (!erro) {
      entrar.disabled = true;
      const r = await enviarPlacar(apelido);
      if (r.ok) {
        localStorage.setItem("uc3-convite-ranking", "sim");
        state.etapa = "pronto";
        placarMsg = "";
        placarCache = null;
        enviarPrimeiras();
        return render();
      }
      erro = r.erro;
    }
    // mostra o erro sem apagar o que foi digitado
    placarMsg = erro;
    render();
    document.querySelector("[data-placar-apelido]").value = apelido;
    document.querySelector("[data-placar-aceite]").checked = aceite;
  });
}

/* ---------------- Ranking ---------------- */
function numeros(itens) {
  return `<div class="numeros">${itens.map(([valor, rotulo]) => `<div><strong>${valor}</strong><span>${rotulo}</span></div>`).join("")}</div>`;
}

function jornadaHTML() {
  const c = lerCampanha();
  const h = c.historico;
  const melhor = h.length ? Math.max(...h.map(r => r.media)).toFixed(1) : "–";
  const geral = h.length ? (h.reduce((t, r) => t + r.media, 0) / h.length).toFixed(1) : "–";
  return `
    <section class="cartao">
      <p class="stage-kicker">Sua jornada no mapa</p>
      <h2>${c.atual.length ? `Fase ${c.fase} de ${totalFases()} · P${provaAtual(c.vencidos)}` : "Jogo zerado"}</h2>
      <div class="progresso"><i style="width:${(100 * c.vencidos.length / casesIndex.length).toFixed(1)}%"></i></div>
      ${numeros([[`${c.vencidos.length}/${casesIndex.length}`, "casos vencidos"], [geral, "média geral"], [melhor, "melhor fase"]])}
      ${h.length ? `<ol class="ranking-list">${h.slice().reverse().slice(0, 10).map((r, i, l) => {
        const antes = l[i + 1];
        const dif = antes ? r.media - antes.media : 0;
        return `<li class="ranking-item"><span class="ranking-pos">Fase ${r.fase}</span><span class="ranking-pontos ${r.passou ? "" : "reprovado"}">${r.media.toFixed(1)}</span><span class="ranking-meta">${dif > 0 ? "▲ " + dif.toFixed(1) + " · " : dif < 0 ? "▼ " + (-dif).toFixed(1) + " · " : ""}${new Date(r.data).toLocaleDateString("pt-BR")}</span></li>`;
      }).join("")}</ol>` : ""}
      ${c.atual.length ? "" : `<div class="actions"><button class="btn primary" data-ver-formatura>Ver minha formatura</button> <button class="btn ghost" data-recomecar>Recomeçar o mapa</button></div>`}
    </section>`;
}

function renderRanking() {
  const ranking = carregarRanking();
  const placar = placarHTML();
  return `
    ${jornadaHTML()}
    <section class="cartao">
      <p class="stage-kicker">Seus desafios</p>
      <h2>Notas</h2>
      <p class="stage-hint">Cada desafio sorteia ${DESAFIO_TAMANHO} casos e vira uma nota. Passa com ${NOTA_MINIMA_APROVACAO}.</p>
      ${ranking.length === 0 ? `<p class="vazio">Nenhum desafio concluído ainda. Comece em Jogar por casos, aba Desafio.</p>` : `
      <ol class="ranking-list">${ranking.map((r, i) => `
        <li class="ranking-item">
          <span class="ranking-pos">${i + 1}º</span>
          <span class="ranking-pontos ${r.passou ? "" : "reprovado"}">${r.notaFinal.toFixed(1)}${r.viaRecuperacao ? " (rec.)" : ""}</span>
          <span class="ranking-meta">${r.passou ? "Aprovado" : "Reprovado"} · ${r.acertos}/${r.nCasos} diagnósticos certos · ${new Date(r.data).toLocaleDateString("pt-BR")}</span>
        </li>`).join("")}</ol>`}
    </section>
    ${placar ? `<section class="cartao">${placar}</section>` : ""}`;
}

function wireRanking() {
  wirePlacar();
  const formatura = document.querySelector("[data-ver-formatura]");
  if (formatura) formatura.addEventListener("click", () => { state = { screen: "formatura" }; render(); });
  const recomecar = document.querySelector("[data-recomecar]");
  if (recomecar) recomecar.addEventListener("click", () => { recomecarCampanha(); render(); });
  const voltar = document.querySelector("[data-voltar-home]");
  if (voltar) voltar.addEventListener("click", voltarHome);
}

function comoJogarHTML() {
  const total = PONTOS_HIPOTESE_LISTADA + PONTOS_HIPOTESE_PRIMEIRO_LUGAR + PONTOS_DIAGNOSTICO_CERTO + PONTOS_CONDUTA_CERTA + PONTOS_EFICIENCIA_MAXIMO;
  const secao = (titulo, corpo) => `<section class="como-secao"><h2>${titulo}</h2>${corpo}</section>`;
  return `
    <p class="stage-kicker">Guia</p>
    <h1 class="stage-title">Como jogar</h1>
    <p class="stage-hint">Você é o médico(a). Cada caso é um paciente que chega com uma queixa.</p>
    ${secao("O atendimento", `<ol class="como-etapas"><li>Anamnese</li><li>Exame físico</li><li>Hipóteses</li><li>Exames complementares</li><li>Diagnóstico</li><li>Conduta</li></ol>
      <p>Dá para voltar e reler o que já descobriu. As hipóteses travam quando você avança para os exames. A barra de pontos de investigação é um orçamento: cada pergunta, manobra ou exame consome uma parte, e ela <strong>não vira nota</strong>.</p>
      <p>Quando travar, peça uma dica ao professor Burns. Dá para ligar e desligar o som.</p>`)}
    ${secao("O relógio", `<p>Cada caso, no mapa, por tema ou no desafio, tem <strong>15 minutos de consulta</strong>, o tempo que o SUS usa para marcar a agenda. O relógio corre 3 vezes mais rápido, então são 5 minutos de verdade, e continua contando se você sair.</p>`)}
    ${secao("A nota", `<table class="result-table">
        <tr><td>Hipótese certa entre as três escolhidas</td><td>+${PONTOS_HIPOTESE_LISTADA}</td></tr>
        <tr><td>Hipótese certa em 1º lugar</td><td>+${PONTOS_HIPOTESE_PRIMEIRO_LUGAR}</td></tr>
        <tr><td>Diagnóstico final certo</td><td>+${PONTOS_DIAGNOSTICO_CERTO}</td></tr>
        <tr><td>Conduta certa</td><td>+${PONTOS_CONDUTA_CERTA}</td></tr>
        <tr><td>Eficiência da investigação</td><td>até +${PONTOS_EFICIENCIA_MAXIMO}</td></tr>
        <tr class="total"><td>Total (equivale à nota 10)</td><td>${total}</td></tr>
      </table>
      <p>Eficiência é buscar os achados que importam e evitar os que só distraem.</p>`)}
    ${secao("Jogar no mapa", `<p>São ${totalFases()} fases de até 3 casos, na ordem das provas. Para avançar é preciso média ${NOTA_MINIMA_APROVACAO}; se não alcançar, a fase é sorteada de novo.</p>
      <p>Ande com as setas, WASD ou tocando no mapa, e entre nos prédios para atender. Para ir das Clínicas à Cidade Universitária, ou do HU ao ICB, vá até a placa do ônibus 701U-10. O mapa mostra onde estão os pacientes que faltam.</p>`)}
    ${secao("Jogar por casos", `<p>Escolha um caso por prova, tema ou área, e refaça os que errou.</p>
      <p>No <strong>Desafio</strong> são ${DESAFIO_TAMANHO} casos sorteados, e a média é a sua nota. Passa com ${NOTA_MINIMA_APROVACAO}. Com nota entre ${NOTA_MINIMA_PARA_RECUPERACAO} e ${NOTA_MINIMA_APROVACAO} há recuperação: ${RECUPERACAO_TAMANHO} casos difíceis, acertando ao menos ${RECUPERACAO_MINIMO_ACERTOS} diagnósticos.</p>`)}
    ${secao("Ranking", `<p>O <strong>ranking</strong> mostra sua evolução no mapa e nos desafios. Aparecer no ranking entre alunos é uma escolha sua: você entra com um apelido (cada um só pode ser de uma pessoa) e o seu boneco, e pode sair quando quiser, em <strong>Sair do ranking e apagar meus dados</strong>. Para o ranking vale a <strong>primeira vez</strong> que você fez cada caso, no mapa, por tema ou no desafio, mesmo que tenha sido antes de entrar. Você pode refazer e melhorar a sua nota, mas isso não muda o ranking.</p>`)}
    ${secao("Meu boneco e modo noturno", `<p>Em <strong>Meu boneco</strong> você escolhe pele, tipo e tamanho do cabelo, jaleco ou scrub, calçado, estetoscópio, crachá e outros adereços. O botão com a lua, no alto da tela, liga o modo noturno.</p>`)}
    ${secao("Conta", `<p>A conta é opcional e usa o login do Google, sem senha no jogo. Ela guarda seu lugar no ranking e o seu progresso, para você continuar em outro aparelho. Dá para jogar sem conta, e você pode apagar a sua a qualquer momento, na própria tela da conta.</p>`)}
    ${secao("Pesquisa", `<p>A conta e o ranking <strong>não têm nada a ver com a pesquisa</strong>. A participação na pesquisa será pelo ambiente da faculdade, só para quem assinar o TCLE e receber um código de participante. O login daqui não é usado nela, e você pode sair da pesquisa a qualquer momento.</p>`)}
    ${secao("Erro ou sugestão", `<p>Pelo botão laranja <strong>Erro ou sugestão</strong>, no rodapé da tela, você avisa um erro ou sugere uma melhoria, sobre um caso ou sobre o mapa, e pode anexar imagem ou PDF. Se quiser, assine com seu nome.</p>`)}`;
}

function renderMenu() {
  if (casesIndex.length === 0) {
    return `
      <p class="stage-kicker">Casos</p>
      <h1 class="stage-title">Nenhum caso disponível</h1>
      <p class="stage-hint">Não encontrei cases/index.json ou ele está vazio. Gere um caso com tools/generate_case.py ou confira o arquivo.</p>
      <div class="actions"><button class="btn ghost" data-voltar-home>Voltar</button></div>`;
  }
  const tab = state.menuTab || "prova";
  return `
    <div class="menu-tabs">
      <button class="menu-tab ${tab === "prova" ? "active" : ""}" data-tab="prova">Por prova/tema</button>
      <button class="menu-tab ${tab === "area" ? "active" : ""}" data-tab="area">Por área médica</button>
      <button class="menu-tab ${tab === "desafio" ? "active" : ""}" data-tab="desafio">Desafio</button>
    </div>
    ${tab === "desafio" ? renderDesafioMenu() : renderListaAgrupada(tab)}`;
}

/* Casos com prova:"Todas" (tema que cai em qualquer prova da UC3) entram em
   TODOS os grupos de prova existentes, em vez de formarem um grupo "Todas"
   isolado — assim quem filtra por P1, por exemplo, não perde esses temas. */
const faixaNota = n => n >= 10 ? "ouro" : n >= 8 ? "verde" : n >= 5 ? "amarelo" : "vermelho";

function renderListaAgrupada(tab) {
  const feitos = lerJSONLocal(FEITOS_KEY, {});
  const nErrados = casesIndex.filter(c => feitos[c.arquivo] && !feitos[c.arquivo].acertou).length;
  const soErrados = state.soErrados && nErrados > 0;
  const lista = soErrados ? casesIndex.filter(c => feitos[c.arquivo] && !feitos[c.arquivo].acertou) : casesIndex;
  const chave = tab === "area" ? "area" : "prova";
  const grupos = {};
  if (chave === "prova") {
    const provasReais = [...new Set(lista.map(c => c.prova).filter(p => p && p !== "Todas"))];
    // Só sobraram casos "Todas" no filtro: mostra num grupo próprio em vez de sumir.
    if (provasReais.length === 0) provasReais.push("Todas as provas");
    provasReais.forEach(p => { grupos[p] = []; });
    lista.forEach(c => {
      if (c.prova === "Todas") {
        provasReais.forEach(p => grupos[p].push(c));
      } else {
        const k = c.prova || "Sem categoria";
        (grupos[k] = grupos[k] || []).push(c);
      }
    });
  } else {
    lista.forEach(c => {
      const k = c[chave] || "Sem categoria";
      (grupos[k] = grupos[k] || []).push(c);
    });
  }
  const numeroDoTema = c => +(/^Tema (\d+)/.exec(c.tema) || [0, 999])[1];
  const ordem = { facil: 0, medio: 1, dificil: 2 };
  Object.values(grupos).forEach(g => g.sort((a, b) => numeroDoTema(a) - numeroDoTema(b) || ordem[a.dificuldade] - ordem[b.dificuldade]));
  const comCaso = new Set(casesIndex.map(numeroDoTema));
  const semCaso = Array.from({ length: Math.max(...comCaso) }, (_, i) => i + 1).filter(n => !comCaso.has(n));
  const cobertura = chave === "prova" ? `<p class="stage-hint">Temas com caso: ${comCaso.size} de ${Math.max(...comCaso)}${semCaso.length ? ` (ainda sem caso: ${semCaso.join(", ")})` : ""}.</p>` : "";
  const chaves = Object.keys(grupos).sort();
  return `
    <p class="stage-kicker">Escolha um caso</p>
    <h1 class="stage-title">Casos clínicos disponíveis</h1>
    <p class="stage-hint">Cada caso é independente, com seu próprio orçamento de pontos de investigação.</p>
    ${cobertura}
    <p class="stage-hint">Você já fez <strong>${casesIndex.filter(c => feitos[c.arquivo]).length} de ${casesIndex.length}</strong> casos. Ouro: nota 10. Verde: de 8 a 9,9. Amarelo: de 5 a 7,9. Vermelho: abaixo de 5. Todos podem ser refeitos.</p>
    ${nErrados > 0 ? `<div class="actions"><button class="btn ghost" data-so-errados>${soErrados ? "Ver todos os casos" : `Refazer os que errei (${nErrados})`}</button></div>` : ""}
    ${chaves.map(k => `
      <p class="group-title">${k}</p>
      <ul class="case-list">${grupos[k].map(c => `
        <li><button class="case-card ${feitos[c.arquivo] ? "feito " + faixaNota(feitos[c.arquivo].nota) : ""}" data-caso="${c.arquivo}">
          <span class="tema">${c.tema.startsWith("Caso extra") ? "Caso extra · " + c.area : c.tema}</span>
          <span class="meta">Dificuldade: ${c.dificuldade}${feitos[c.arquivo] ? ` · já feito · ${feitos[c.arquivo].acertou ? "acertou" : "revisar"}` : ""}</span>
          ${feitos[c.arquivo] ? `<span class="case-nota" title="Sua nota na última vez">${feitos[c.arquivo].nota.toFixed(1).replace(".", ",")}</span>` : ""}
        </button></li>
      `).join("")}</ul>
    `).join("")}
    <div class="actions"><button class="btn ghost" data-voltar-home>Voltar</button></div>`;
}

function renderDesafioMenu() {
  if (avaliacaoAtual && avaliacaoAtual.indice < avaliacaoAtual.arquivos.length) {
    const rotulo = avaliacaoAtual.tipo === "recuperacao" ? "Recuperação em andamento" : "Desafio em andamento";
    return `
      <p class="stage-kicker">${rotulo}</p>
      <h1 class="stage-title">Caso ${avaliacaoAtual.indice + 1} de ${avaliacaoAtual.arquivos.length}</h1>
      <div class="actions">
        <button class="btn primary" data-avaliacao-continuar>Continuar</button>
        <button class="btn ghost" data-avaliacao-abandonar>Abandonar</button>
      </div>`;
  }
  // "Todas" não vira uma opção própria no filtro — um caso com prova:"Todas"
  // já bate com qualquer prova específica escolhida (ver casesFiltrados()),
  // então só as provas "reais" (P1, P2, P3, P4...) aparecem na lista.
  const provas = [...new Set(casesIndex.map(c => c.prova).filter(p => p && p !== "Todas"))].sort();
  const temasDisponiveis = [...new Set(
    casesIndex.filter(c => !desafioFiltro.prova || c.prova === desafioFiltro.prova || c.prova === "Todas").map(c => c.tema)
  )].sort();
  const nCasos = casesFiltrados().length;

  return `
    <p class="stage-kicker">Desafio</p>
    <h1 class="stage-title">Teste seus conhecimentos</h1>
    <p class="stage-hint">Sorteia até ${DESAFIO_TAMANHO} casos aleatórios do banco filtrado abaixo (sem repetir). A média vira sua nota final, precisa de ${NOTA_MINIMA_APROVACAO} pra passar, igual UC3 de verdade.</p>
    <div class="desafio-filtros">
      <label class="desafio-filtro-label">Prova
        <select data-desafio-filtro-prova>
          <option value="">Todos os temas (qualquer prova)</option>
          ${provas.map(p => `<option value="${p}" ${desafioFiltro.prova === p ? "selected" : ""}>${p}</option>`).join("")}
        </select>
      </label>
      <label class="desafio-filtro-label">Tema
        <select data-desafio-filtro-tema>
          <option value="">Todos os temas</option>
          ${temasDisponiveis.map(t => `<option value="${t}" ${desafioFiltro.tema === t ? "selected" : ""}>${t}</option>`).join("")}
        </select>
      </label>
    </div>
    <p class="stage-hint">${nCasos} caso(s) disponível(is) com esse filtro.</p>
    <div class="actions">
      <button class="btn primary" data-desafio-iniciar ${nCasos === 0 ? "disabled" : ""}>Sortear novo desafio</button>
      <button class="btn ghost" data-voltar-home>Voltar</button>
    </div>`;
}

function renderStage(stage) {
  const caso = state.caso;
  const voltarBtn = state.stageIdx > 0 ? `<button class="btn ghost" data-back>Voltar</button>` : "";
  switch (stage) {
    case "intro": return `
      <p class="stage-kicker">Etapa 01 · Apresentação</p>
      <h1 class="stage-title">Paciente ${caso.paciente.idade > 1 ? `${caso.paciente.idade} anos` : caso.paciente.idade === 1 ? "1 ano" : "lactente"}, ${caso.paciente.sexo === "M" ? "masculino" : "feminino"}</h1>
      <p class="stage-hint">Sem custo: são os dados da triagem, que já chegam prontos quando o paciente entra na sala. Cada exame ou pergunta que você pedir depois gasta PI (pontos de investigação), o seu orçamento para investigar o caso. Esses dados iniciais não gastam PI.</p>
      <blockquote class="q">${caso.queixa_principal}</blockquote>
      ${vitalsHTML()}
      <div class="actions">${voltarBtn}<button class="btn primary" data-next>Iniciar anamnese</button></div>`;

    case "anamnese": return `
      <p class="stage-kicker">Etapa 02 · Anamnese dirigida</p>
      <h1 class="stage-title">O que você pergunta?</h1>
      <p class="stage-hint">Cada pergunta custa pontos de investigação, relevante ou não, e não dá pra desfazer. O orçamento não cobre tudo.</p>
      <ul class="opts">${caso.anamnese.map((q, i) => optRow(i, q.texto, q.custo, state.anamnesePicked.includes(i))).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next>Ir pro exame físico</button></div>`;

    case "exame": return `
      <p class="stage-kicker">Etapa 03 · Exame físico</p>
      <h1 class="stage-title">O que você examina?</h1>
      <p class="stage-hint">Manobras e achados, mesmo custo pras relevantes e pras distratoras.</p>
      <ul class="opts">${caso.exameFisico.map((q, i) => optRow(i, q.texto, q.custo, state.examePicked.includes(i))).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next>Formular hipóteses</button></div>`;

    case "hipoteses": return `
      <p class="stage-kicker">Etapa 04 · Hipóteses diagnósticas</p>
      <h1 class="stage-title">Até 3 suspeitas, em ordem</h1>
      <p class="stage-hint">${state.hipotesesTravadas ? "Hipóteses já registradas: dá pra reler, mas não mudar." : "Não custa pontos de investigação, mas a ordem em que você escolhe define o placar. A primeira é sua principal suspeita. Ao avançar, a lista fica travada."}</p>
      <ul class="opts">${caso.hipoteses.map((h, i) => rankRow(i, h.texto)).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next ${state.hipotesesPicked.length === 0 ? "disabled" : ""}>Pedir exames complementares</button></div>`;

    case "exames": return `
      <p class="stage-kicker">Etapa 05 · Exames complementares</p>
      <h1 class="stage-title">O que você solicita?</h1>
      <p class="stage-hint">Custo mais alto: pedir o exame errado gasta pontos de investigação e não ajuda em nada.</p>
      <ul class="opts">${caso.exames.map((q, i) => optRow(i, q.texto, q.custo, state.examesPicked.includes(i))).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next>Fechar diagnóstico</button></div>`;

    case "diagnostico": return `
      <p class="stage-kicker">Etapa 06 · Diagnóstico final</p>
      <h1 class="stage-title">Qual é o diagnóstico?</h1>
      <p class="stage-hint">Decisão única, mas ainda dá pra revisar as etapas anteriores antes de confirmar.</p>
      <ul class="opts">${caso.hipoteses.map((h, i) => singleRow("diagnostico", i, h.texto, state.diagnostico === i)).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next ${state.diagnostico === null ? "disabled" : ""}>Definir conduta</button></div>`;

    case "conduta": return `
      <p class="stage-kicker">Etapa 06 · Conduta</p>
      <h1 class="stage-title">E agora, o que você faz?</h1>
      <p class="stage-hint">Última decisão do caso.</p>
      <ul class="opts">${caso.condutas.map((c, i) => singleRow("conduta", i, c.texto, state.conduta === i)).join("")}</ul>
      <div class="actions">${voltarBtn}<button class="btn primary" data-next ${state.conduta === null ? "disabled" : ""}>Ver resultado</button></div>`;

    case "resultado": return renderResultado();
  }
}

function optRow(i, texto, custo, picked) {
  const semPI = !picked && custo > state.pi;
  return `<li><button class="opt-btn ${picked ? "picked" : ""}" data-opt="${i}" ${semPI ? 'disabled title="Pontos de investigação insuficientes"' : ""}><span>${texto}</span><span class="cost">-${custo}</span></button>${picked ? `<div class="reveal">${revealFor(texto)}</div>` : ""}</li>`;
}

// Item de caso pode trazer uma figura (lâmina, radiografia): {src, legenda}.
function imagemHTML(item) {
  return [].concat(item.imagem || []).map(f => `<figure style="margin:8px 0 0"><img src="${f.src}" alt="${f.legenda}" style="max-width:100%;max-height:420px;border-radius:6px"><figcaption style="font-size:11px">${f.legenda}</figcaption></figure>`).join("");
}

// Gravação de ausculta ligada ao item: {src, legenda}.
function audioHTML(item) {
  return [].concat(item.audio || []).map(a => `<figure style="margin:8px 0 0"><audio controls preload="metadata" src="${a.src}" style="width:100%" onclick="event.stopPropagation()"></audio><figcaption style="font-size:11px">${a.legenda}</figcaption></figure>`).join("");
}

function revealFor(texto) {
  const caso = state.caso;
  const all = [...caso.anamnese, ...caso.exameFisico, ...caso.exames];
  const item = all.find(x => x.texto === texto);
  const manobra = caso.exameFisico.includes(item) && typeof comoFazerHTML === "function";
  return item ? item.resposta + audioHTML(item) + imagemHTML(item) + (manobra ? comoFazerHTML(item.texto) : "") : "";
}

function rankRow(i, texto) {
  const pos = state.hipotesesPicked.indexOf(i);
  const picked = pos !== -1;
  return `<li><button class="opt-btn ${picked ? "picked" : ""}" data-rank="${i}">${picked ? `<span class="rank">${pos + 1}</span>` : ""}<span style="flex:1">${texto}</span></button></li>`;
}

function singleRow(group, i, texto, picked) {
  return `<li><button class="opt-btn ${picked ? "picked" : ""}" data-single="${group}:${i}">${texto}</button></li>`;
}

function wireMenu() {
  document.querySelectorAll("[data-caso]").forEach(btn => {
    btn.addEventListener("click", () => selecionarCaso(btn.dataset.caso, null));
  });
  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => { state.menuTab = btn.dataset.tab; render(); });
  });
  // querySelectorAll, não querySelector: o botão de voltar aparece duas vezes
  // nessa tela (topo fixo + rodapé da lista), pra não obrigar rolar até o
  // fim numa lista longa de casos.
  document.querySelectorAll("[data-voltar-home]").forEach(btn => {
    btn.addEventListener("click", voltarHome);
  });
  const soErradosBtn = document.querySelector("[data-so-errados]");
  if (soErradosBtn) soErradosBtn.addEventListener("click", () => { state.soErrados = !state.soErrados; render(); });
  const desafioIniciar = document.querySelector("[data-desafio-iniciar]");
  if (desafioIniciar) desafioIniciar.addEventListener("click", () => iniciarDesafio(DESAFIO_TAMANHO));
  const filtroProva = document.querySelector("[data-desafio-filtro-prova]");
  if (filtroProva) filtroProva.addEventListener("change", () => {
    desafioFiltro.prova = filtroProva.value || null;
    desafioFiltro.tema = null; // muda a prova -> lista de temas muda, evita combinação inválida
    render();
  });
  const filtroTema = document.querySelector("[data-desafio-filtro-tema]");
  if (filtroTema) filtroTema.addEventListener("change", () => {
    desafioFiltro.tema = filtroTema.value || null;
    render();
  });
  const avaliacaoContinuar = document.querySelector("[data-avaliacao-continuar]");
  if (avaliacaoContinuar) avaliacaoContinuar.addEventListener("click", jogarProximaDaAvaliacao);
  const avaliacaoAbandonar = document.querySelector("[data-avaliacao-abandonar]");
  if (avaliacaoAbandonar) avaliacaoAbandonar.addEventListener("click", () => { avaliacaoAtual = null; render(); });
}

function wireStage(stage) {
  const caso = state.caso;
  document.querySelectorAll("[data-opt]").forEach(btn => {
    btn.addEventListener("click", () => {
      const i = +btn.dataset.opt;
      const listName = stage === "anamnese" ? "anamnesePicked" : stage === "exame" ? "examePicked" : "examesPicked";
      const src = stage === "anamnese" ? caso.anamnese : stage === "exame" ? caso.exameFisico : caso.exames;
      const already = state[listName].includes(i);
      // Revelou, está pago: desmarcar devolveria os pontos de investigação depois de já ter lido a resposta.
      if (already || state.pi < src[i].custo) return;
      state[listName].push(i);
      gastarPI(src[i].custo);
      render();
      // Ao ouvir uma pergunta da anamnese, o paciente responde em voz alta.
      if (stage === "anamnese" && typeof falar === "function") {
        calar();
        falar(src[i].resposta, caso.paciente.sexo);
      }
      // Ausculta com gravação: começa a tocar no mesmo clique (o botão "Mudo" também vale aqui).
      if (stage === "exame" && src[i].audio && (typeof vozLigada !== "function" || vozLigada())) {
        const som = [...document.querySelectorAll(".reveal audio")].find(x => x.getAttribute("src") === [].concat(src[i].audio)[0].src);
        if (som) som.play().catch(() => {});
      }
    });
  });
  document.querySelectorAll("[data-rank]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (state.hipotesesTravadas) return;
      const i = +btn.dataset.rank;
      const pos = state.hipotesesPicked.indexOf(i);
      if (pos !== -1) state.hipotesesPicked.splice(pos, 1);
      else if (state.hipotesesPicked.length < 3) state.hipotesesPicked.push(i);
      render();
    });
  });
  document.querySelectorAll("[data-single]").forEach(btn => {
    btn.addEventListener("click", () => {
      const [group, iStr] = btn.dataset.single.split(":");
      state[group] = +iStr;
      render();
    });
  });
  const back = document.querySelector("[data-back]");
  if (back) back.addEventListener("click", () => { state.stageIdx = Math.max(0, state.stageIdx - 1); render(); });
  const next = document.querySelector("[data-next]");
  if (next) next.addEventListener("click", () => {
    if (STAGES[state.stageIdx] === "hipoteses") state.hipotesesTravadas = true;
    state.stageIdx++;
    render();
  });
  const diploma = document.querySelector("[data-formatura]");
  if (diploma) diploma.addEventListener("click", () => { state = { screen: "formatura" }; render(); });
  const again = document.querySelector("[data-again]");
  if (again) again.addEventListener("click", () => novoJogo(caso, null, state.arquivo));
  const menu = document.querySelector("[data-menu]");
  if (menu) menu.addEventListener("click", voltarMenu);
  const dica = document.querySelector("[data-dica]");
  if (dica) dica.addEventListener("click", pedirDica);
  const fecharDicaBtn = document.querySelector("[data-fechar-dica]");
  if (fecharDicaBtn) fecharDicaBtn.addEventListener("click", fecharDica);
  const toggleRevisao = document.querySelector("[data-toggle-revisao]");
  if (toggleRevisao) toggleRevisao.addEventListener("click", () => { state.mostrarRevisao = !state.mostrarRevisao; render(); });
  const avaliacaoNext = document.querySelector("[data-avaliacao-next]");
  if (avaliacaoNext) avaliacaoNext.addEventListener("click", jogarProximaDaAvaliacao);
  const irRecuperacao = document.querySelector("[data-ir-recuperacao]");
  if (irRecuperacao) irRecuperacao.addEventListener("click", () => iniciarRecuperacao(+irRecuperacao.dataset.notaOriginal));
  const novoDesafio = document.querySelector("[data-novo-desafio]");
  if (novoDesafio) novoDesafio.addEventListener("click", () => { avaliacaoAtual = null; iniciarDesafio(DESAFIO_TAMANHO); });
  const irRankingBtn = document.querySelector("[data-ir-ranking-pos-jogo]");
  if (irRankingBtn) irRankingBtn.addEventListener("click", () => { avaliacaoAtual = null; state.screen = "ranking"; render(); });
}

/* Eficiência da investigação: NÃO é mais "quanta nota sobrou" (isso premiava
   quem não perguntava nada e não examinava nada, mesmo acertando tudo no
   chute — ganhava o bônus cheio do mesmo jeito). Agora é baseada em quantos
   dos itens REALMENTE relevantes do caso foram investigados, descontando
   itens irrelevantes escolhidos — precisa investigar direito pra pontuar
   aqui, não só evitar gastar. */
function calcularEficiencia(caso) {
  const todos = [
    ...caso.anamnese.map((it, i) => ({ it, escolhido: state.anamnesePicked.includes(i) })),
    ...caso.exameFisico.map((it, i) => ({ it, escolhido: state.examePicked.includes(i) })),
    ...caso.exames.map((it, i) => ({ it, escolhido: state.examesPicked.includes(i) })),
  ];
  const relevantes = todos.filter(x => x.it.relevante);
  const relevantesEscolhidos = relevantes.filter(x => x.escolhido).length;
  const irrelevantesEscolhidos = todos.filter(x => !x.it.relevante && x.escolhido).length;

  const cobertura = relevantes.length > 0 ? relevantesEscolhidos / relevantes.length : 1;
  const bruto = cobertura * PONTOS_EFICIENCIA_MAXIMO - irrelevantesEscolhidos * (PONTOS_EFICIENCIA_MAXIMO * 0.1);
  return Math.max(0, Math.round(bruto));
}

function renderResultado() {
  const caso = state.caso;
  const diagCorretoIdx = caso.hipoteses.findIndex(h => h.correta);
  const hipListaCerta = state.hipotesesPicked.includes(diagCorretoIdx);
  const hipPrimeiraCerta = state.hipotesesPicked[0] === diagCorretoIdx;
  const diagCerto = state.diagnostico === diagCorretoIdx;
  const condutaCerta = caso.condutas[state.conduta]?.correta;

  const pts = {
    hip: hipListaCerta ? PONTOS_HIPOTESE_LISTADA : 0,
    hip1: hipPrimeiraCerta ? PONTOS_HIPOTESE_PRIMEIRO_LUGAR : 0,
    diag: diagCerto ? PONTOS_DIAGNOSTICO_CERTO : 0,
    cond: condutaCerta ? PONTOS_CONDUTA_CERTA : 0,
    efic: calcularEficiencia(caso),
  };
  const total = pts.hip + pts.hip1 + pts.diag + pts.cond + pts.efic;

  // Numa avaliação (desafio/recuperação), o progresso é aplicado uma única
  // vez (avaliacaoAplicada evita contar de novo se a tela re-renderizar,
  // ex.: ao abrir a revisão).
  if (state.modoAvaliacao && !state.avaliacaoAplicada && avaliacaoAtual) {
    avaliacaoAtual.somaTotais += total;
    if (diagCerto) avaliacaoAtual.acertos++;
    avaliacaoAtual.indice++;
    state.avaliacaoAplicada = true;
  }

  // Mesmo cuidado do avaliacaoAplicada: registra uma vez só por caso.
  if (!state.registrado) {
    const feitos = lerJSONLocal(FEITOS_KEY, {});
    // Quantas vezes este caso já foi concluído neste aparelho (contando agora):
    // da 2ª em diante o jogador já viu as respostas.
    const anterior = feitos[state.arquivo];
    const tentativa = anterior ? (anterior.tentativas || 1) + 1 : 1;
    feitos[state.arquivo] = { acertou: diagCerto && !!condutaCerta, nota: +notaDoTotal(total).toFixed(1), tentativas: tentativa, segundos: Math.round((Date.now() - state.inicio) / 1000), quando: Date.now() };
    state.segundos = feitos[state.arquivo].segundos;
    gravarJSONLocal(FEITOS_KEY, feitos);
    state.registrado = true;
    desligarRelogios(chaveAndamento(state.arquivo, state.modoAvaliacao));
    if (tentativa === 1) guardarPrimeira(state.arquivo, caso);
    enviarPrimeiras();
    if (veioDoMapa && !state.modoAvaliacao) state.avisoFase = registrarNotaFase(state.arquivo, +notaDoTotal(total).toFixed(1));
    registrarPesquisa({
      tipo: "caso",
      tentativa,
      casoId: caso.id,
      tema: caso.tema,
      area: caso.area,
      prova: caso.prova,
      dificuldade: caso.dificuldade,
      modo: state.modoAvaliacao || (veioDoMapa ? "mapa" : "livre"),
      duracaoSeg: Math.round((Date.now() - state.inicio) / 1000),
      anamnese: resumoEtapa(caso.anamnese, state.anamnesePicked),
      exameFisico: resumoEtapa(caso.exameFisico, state.examePicked),
      exames: resumoEtapa(caso.exames, state.examesPicked),
      nHipoteses: state.hipotesesPicked.length,
      hipCertaListada: hipListaCerta,
      hipCertaPrimeiro: hipPrimeiraCerta,
      diagCerto,
      diagnosticoEscolhido: caso.hipoteses[state.diagnostico]?.texto ?? null,
      condutaCerta: !!condutaCerta,
      eficiencia: pts.efic,
      nota: +notaDoTotal(total).toFixed(2),
      dicasUsadas: state.dicasReveladas,
      piRestante: state.pi,
      tempoEsgotado: !!state.tempoEsgotado,
    });
  }

  return `
    <p class="stage-kicker">Resultado</p>
    <h1 class="stage-title">${diagCerto ? "Diagnóstico correto" : "Não foi dessa vez"}</h1>
    ${state.tempoEsgotado ? `<p class="stage-hint"><strong>O tempo de consulta acabou.</strong> A nota considera o que você fez até ali.</p>` : ""}
    <p class="stage-hint">Você levou <strong>${Math.floor(state.segundos / 60)} min ${state.segundos % 60} s</strong> neste caso.</p>
    <p class="stage-hint">O diagnóstico era <strong>${caso.hipoteses[diagCorretoIdx].texto}</strong>.</p>
    <p style="font-family:'IBM Plex Sans',sans-serif;font-size:14.5px;color:var(--ink-muted)">${caso.explicacao}</p>
    ${caso.materia_relacionada ? `<div class="materia-panel"><p class="materia-panel-title">Relação com a matéria</p><p>${caso.materia_relacionada.replace(/\s*Aula:.*$/s, "")}</p>${aulaHTML(caso.tema, caso.materia_relacionada)}</div>` : ""}
    ${caso.correlacao ? `<div class="materia-panel"><p class="materia-panel-title">Correlação com a lâmina</p>${imagemHTML({ imagem: caso.correlacao })}</div>` : ""}
    <table class="result-table">
      <tr><td>Hipótese correta listada</td><td>${hipListaCerta ? `+${PONTOS_HIPOTESE_LISTADA}` : "0"}</td></tr>
      <tr><td>Hipótese correta em 1º lugar</td><td>${hipPrimeiraCerta ? `+${PONTOS_HIPOTESE_PRIMEIRO_LUGAR}` : "0"}</td></tr>
      <tr><td>Diagnóstico final correto</td><td>${diagCerto ? `+${PONTOS_DIAGNOSTICO_CERTO}` : "0"}</td></tr>
      <tr><td>Conduta correta</td><td>${condutaCerta ? `+${PONTOS_CONDUTA_CERTA}` : "0"}</td></tr>
      <tr><td>Eficiência (achados relevantes investigados, sem desperdício)</td><td>+${pts.efic}</td></tr>
      <tr class="total"><td>Nota do caso</td><td>${notaDoTotal(total).toFixed(1)} / 10</td></tr>
    </table>
    ${state.avisoFase ? `<div class="materia-panel"><p class="materia-panel-title">Mapa</p><p>${state.avisoFase}</p></div>` : ""}
    <button class="hint-btn" data-toggle-revisao>${state.mostrarRevisao ? "Esconder revisão detalhada" : "Ver revisão detalhada do caso"}</button>
    ${state.mostrarRevisao ? revisaoDetalhadaHTML(diagCorretoIdx, diagCerto, condutaCerta) : ""}
    ${state.modoAvaliacao ? avaliacaoResultActionsHTML() : `
    <div class="actions">
      ${veioDoMapa && jogoZerado() ? `<button class="btn primary" data-formatura>Receber meu diploma</button>` : ""}
      <button class="btn ${veioDoMapa && jogoZerado() ? "ghost" : "primary"}" data-again>Jogar de novo</button>
      <button class="btn ghost" data-menu>${veioDoMapa ? "Voltar ao mapa" : "Escolher outro caso"}</button>
    </div>`}
  `;
}

/* Revisão item a item: o que foi escolhido, se era relevante, e o que foi
   deixado de fora que fazia diferença — pra reforçar aprendizado, não só
   pontuação. */
function secaoRevisaoHTML(titulo, itens, escolhidos) {
  return `
    <div class="revisao-secao">
      <p class="revisao-titulo">${titulo}</p>
      <ul class="revisao-list">${itens.map((it, i) => {
        const escolhido = escolhidos.includes(i);
        const cls = escolhido ? (it.relevante ? "certo" : "gasto") : (it.relevante ? "perdido" : "neutro");
        const marca = escolhido ? (it.relevante ? "✓" : "!") : (it.relevante ? "○" : "–");
        const detalhe = escolhido
          ? it.resposta
          : (it.relevante ? `Você não pediu isso, era relevante: ${it.resposta}` : "Distrator: bom não ter gastado pontos de investigação aqui.");
        return `<li class="revisao-item ${cls}"><span class="revisao-marca">${marca}</span><span class="revisao-corpo"><span class="revisao-texto">${it.texto}</span><span class="revisao-resposta">${detalhe}${imagemHTML(it)}</span></span></li>`;
      }).join("")}</ul>
    </div>`;
}

function revisaoDetalhadaHTML(diagCorretoIdx, diagCerto, condutaCerta) {
  const caso = state.caso;
  return `
    <div class="revisao-wrap">
      ${secaoRevisaoHTML("Anamnese", caso.anamnese, state.anamnesePicked)}
      ${secaoRevisaoHTML("Exame físico", caso.exameFisico, state.examePicked)}
      ${secaoRevisaoHTML("Exames complementares", caso.exames, state.examesPicked)}
      <div class="revisao-secao">
        <p class="revisao-titulo">Hipóteses que você listou (em ordem)</p>
        <ol class="revisao-list-simples">
          ${state.hipotesesPicked.length === 0 ? "<li>Nenhuma hipótese listada.</li>" : state.hipotesesPicked.map(i => `<li>${caso.hipoteses[i].texto}${caso.hipoteses[i].correta ? " (<strong>correta</strong>)" : ""}</li>`).join("")}
        </ol>
      </div>
      <div class="revisao-secao">
        <p class="revisao-titulo">Diagnóstico final</p>
        <p>Você escolheu: <strong>${caso.hipoteses[state.diagnostico]?.texto ?? "(nenhum)"}</strong> ${diagCerto ? "✓" : `✗ (o correto era ${caso.hipoteses[diagCorretoIdx].texto})`}</p>
      </div>
      <div class="revisao-secao">
        <p class="revisao-titulo">Conduta</p>
        <p>Você escolheu: <strong>${caso.condutas[state.conduta]?.texto ?? "(nenhuma)"}</strong> ${condutaCerta ? "✓" : "✗"}</p>
      </div>
    </div>`;
}

/* Ações da tela de resultado quando o caso foi jogado dentro de uma
   avaliação (desafio ou recuperação): ou segue pro próximo caso, ou — se
   esse era o último — fecha a avaliação (nota final, aprovação, ranking). */
function avaliacaoResultActionsHTML() {
  if (!avaliacaoAtual) return `<div class="actions"><button class="btn ghost" data-menu>Voltar ao menu</button></div>`;

  if (avaliacaoAtual.indice < avaliacaoAtual.arquivos.length) {
    return `
      <div class="actions">
        <button class="btn primary" data-avaliacao-next>Próximo caso (${avaliacaoAtual.indice + 1}/${avaliacaoAtual.arquivos.length})</button>
        <button class="btn ghost" data-menu>Pausar e voltar ao menu</button>
      </div>`;
  }

  if (avaliacaoAtual.tipo === "recuperacao") {
    const passouRecuperacao = avaliacaoAtual.acertos >= RECUPERACAO_MINIMO_ACERTOS;
    const notaFinal = passouRecuperacao ? NOTA_APROVACAO_RECUPERACAO : avaliacaoAtual.notaOriginal;
    if (!avaliacaoAtual.salvo) {
      salvarResultadoRanking({
        notaFinal, passou: passouRecuperacao, nCasos: avaliacaoAtual.arquivos.length,
        acertos: avaliacaoAtual.acertos, viaRecuperacao: true, data: Date.now(),
      });
      registrarPesquisa({
        tipo: "recuperacao", notaFinal, passou: passouRecuperacao,
        nCasos: avaliacaoAtual.arquivos.length, acertos: avaliacaoAtual.acertos, casos: avaliacaoAtual.arquivos,
      });
      avaliacaoAtual.salvo = true;
    }
    return passouRecuperacao ? `
      <div class="campanha-vitoria">
        <img class="burns-sprite" src="assets/burns.png" alt="Burns">
        <div class="bubble"><p class="who">Burns · recuperação</p><p>“Passou na recuperação! ${avaliacaoAtual.acertos} de ${avaliacaoAtual.arquivos.length} diagnósticos certos, dá pra fechar com nota ${NOTA_APROVACAO_RECUPERACAO.toFixed(1)}. Continue estudando, viu?”</p></div>
      </div>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Aprovado.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Jogar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>` : `
      <p class="stage-kicker">Recuperação</p>
      <h1 class="stage-title">Não foi dessa vez</h1>
      <p class="stage-hint">Você acertou ${avaliacaoAtual.acertos} de ${avaliacaoAtual.arquivos.length}, precisava de pelo menos ${RECUPERACAO_MINIMO_ACERTOS}. Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Tentar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  // Desafio concluído: nota final = média das notas de cada caso.
  const notaFinal = notaDoTotal(avaliacaoAtual.somaTotais / avaliacaoAtual.arquivos.length);
  const passou = notaFinal >= NOTA_MINIMA_APROVACAO;
  if (!avaliacaoAtual.salvo) {
    salvarResultadoRanking({
      notaFinal, passou, nCasos: avaliacaoAtual.arquivos.length,
      acertos: avaliacaoAtual.acertos, viaRecuperacao: false, data: Date.now(),
    });
    registrarPesquisa({
      tipo: "desafio", notaFinal: +notaFinal.toFixed(2), passou,
      nCasos: avaliacaoAtual.arquivos.length, acertos: avaliacaoAtual.acertos, casos: avaliacaoAtual.arquivos,
    });
    avaliacaoAtual.salvo = true;
  }

  if (passou) {
    return `
      <div class="campanha-vitoria">
        <img class="burns-sprite" src="assets/burns.png" alt="Burns">
        <div class="bubble"><p class="who">Burns · fim de jogo</p><p>“Você conseguiu! Finalmente passou na UC3. Reconhecimento de padrão, raciocínio clínico, uso consciente dos recursos disponíveis... você tem tudo isso agora. Parabéns, doutor(a).”</p></div>
      </div>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Aprovado. ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Jogar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  if (notaFinal < NOTA_MINIMA_PARA_RECUPERACAO) {
    return `
      <p class="stage-kicker">Resultado do desafio</p>
      <h1 class="stage-title">Reprovado direto</h1>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado (precisa de ${NOTA_MINIMA_APROVACAO}). ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos. Nota abaixo de ${NOTA_MINIMA_PARA_RECUPERACAO}: sem direito a prova de recuperação, igual na UC3 de verdade.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Tentar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  return `
    <p class="stage-kicker">Resultado do desafio</p>
    <h1 class="stage-title">Não foi dessa vez</h1>
    <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado (precisa de ${NOTA_MINIMA_APROVACAO}). ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos.</p>
    <div class="actions">
      <button class="btn primary" data-ir-recuperacao data-nota-original="${notaFinal}">Fazer prova de recuperação (${RECUPERACAO_TAMANHO} casos difíceis)</button>
      <button class="btn ghost" data-novo-desafio>Tentar outro desafio</button>
    </div>`;
}

/* Prepara um anexo do "Reportar erro". Imagem é reduzida e regravada em JPEG
   (o que também tira os dados de câmera e local); PDF vai como está. */
async function prepararAnexo(arquivo) {
  const LIMITE = 1000000;
  const base64 = blob => new Promise((ok, falha) => {
    const l = new FileReader();
    l.onload = () => ok(l.result.split(",")[1]);
    l.onerror = falha;
    l.readAsDataURL(blob);
  });
  if (arquivo.type === "application/pdf") {
    if (arquivo.size > LIMITE) throw new Error(`${arquivo.name}: o PDF passa de 1 MB.`);
    return { nome: arquivo.name, tipo: arquivo.type, dados: await base64(arquivo) };
  }
  let img;
  try { img = await createImageBitmap(arquivo); } catch (e) { throw new Error(`${arquivo.name}: use uma imagem (JPG ou PNG) ou um PDF.`); }
  for (const [lado, qualidade] of [[2000, .85], [1600, .75], [1100, .65]]) {
    const escala = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", qualidade));
    if (blob.size <= LIMITE) return { nome: arquivo.name, tipo: "image/jpeg", dados: await base64(blob) };
  }
  throw new Error(`${arquivo.name}: a imagem é grande demais.`);
}

/* Botão "Reportar erro": manda o texto, o caso, a tela e os anexos para /api/erro. */
(function botaoReportarErro() {
  const api = PESQUISA_API ? PESQUISA_API.replace(/\/registro$/, "/erro") : "";
  if (!api) return;
  let ultimoItem = "";
  document.addEventListener("click", ev => {
    const el = ev.target.closest && ev.target.closest(".opt-btn");
    if (el) ultimoItem = (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 280);
  }, true);
  const btn = document.createElement("button");
  btn.className = "report-btn";
  btn.type = "button";
  btn.textContent = "Erro ou sugestão";
  document.body.appendChild(btn);
  btn.addEventListener("click", () => {
    if (document.getElementById("report-modal")) return;
    const m = document.createElement("div");
    m.id = "report-modal";
    m.innerHTML = `<div class="report-card">
      <h3>Reportar erro ou dar sugestão</h3>
      <p class="report-sub">Conte o que está errado ou o que você sugere, sobre um caso ou sobre o mapa. A tela em que você está segue junto automaticamente.</p>
      <textarea maxlength="1500" placeholder="Ex.: o resultado do exame entrega a resposta; sugiro usar esta radiografia neste caso..."></textarea>
      <label class="report-anexo">Seu nome (opcional)
        <input type="text" maxlength="80" autocomplete="name" data-nome></label>
      <p class="report-sub">Preencha se quiser se identificar. Um professor ou aluno pode assinar para sabermos que foi dele o PDF, a imagem ou a sugestão.</p>
      <label class="report-anexo">Anexar imagem ou PDF (opcional, até 3)
        <input type="file" accept="image/*,application/pdf" multiple></label>
      <p class="report-sub">Não envie nada que identifique um paciente (nome, rosto, número de registro).</p>
      <p class="report-status"></p>
      <div class="report-actions"><button class="btn ghost" data-cancela>Cancelar</button><button class="btn primary" data-envia>Enviar</button></div>
    </div>`;
    document.body.appendChild(m);
    const ta = m.querySelector("textarea"), st = m.querySelector(".report-status");
    const noMapa = state.screen === "mapa";
    if (noMapa) ta.placeholder = "Ex.: este prédio fica em outro lugar; seria legal colocar tal ponto de referência no mapa...";
    ta.focus();
    m.querySelector("[data-cancela]").addEventListener("click", () => m.remove());
    m.querySelector("[data-envia]").addEventListener("click", async () => {
      if (ta.value.trim().length < 3) { st.textContent = "Escreva uma frase curta."; return; }
      const arquivos = [...m.querySelector("input[type=file]").files];
      if (arquivos.length > 3) { st.textContent = "Escolha no máximo 3 arquivos."; return; }
      const botao = m.querySelector("[data-envia]");
      botao.disabled = true;
      st.textContent = "Enviando…";
      let anexos;
      try { anexos = await Promise.all(arquivos.map(prepararAnexo)); }
      catch (e) { st.textContent = e.message; botao.disabled = false; return; }
      try {
        const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          texto: ta.value, nome: m.querySelector("[data-nome]").value.trim(), anexos, casoId: state.caso ? state.caso.id : null, tela: state.screen || null,
          item: noMapa ? "Mapa: " + LUGARES[lugar].nome : ultimoItem || null, versao: (window.UC3_CONFIG && window.UC3_CONFIG.versao) || null, plataforma: plataforma() }) });
        if (!r.ok) throw new Error(r.status);
        st.textContent = "Enviado, obrigado!";
        setTimeout(() => m.remove(), 1200);
      } catch (e) { st.textContent = "Não consegui enviar agora. Tente de novo em instantes."; botao.disabled = false; }
    });
  });
})();

boot();
