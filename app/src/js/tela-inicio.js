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
