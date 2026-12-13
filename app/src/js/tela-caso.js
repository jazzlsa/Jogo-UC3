/* As etapas do caso clínico: HTML e cliques. */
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
