/* Barra do caso, dicas, falas do Burns e narração. */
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
  if (typeof falar !== "function") return; // as vozes vêm do voz.js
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
