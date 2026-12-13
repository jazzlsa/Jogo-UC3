/* Escolhe e desenha a tela atual (state.screen). */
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
