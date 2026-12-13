/* Tela de formatura: aparece para quem zera o mapa (venceu todos os casos).
   Usa a mesma arte da capa, com o boneco do jogador de beca e capelo. */
const jogoZerado = () => !lerCampanha().atual.length;

function formaturaHTML() {
  const c = lerCampanha();
  const fases = c.historico.filter(r => r.numero === c.numero && r.passou);
  const media = fases.length ? (fases.reduce((t, r) => t + r.media, 0) / fases.length).toFixed(1) : "–";
  const cores = ["#ff8a5c", "#ffd54a", "#2466c9", "#12906f", "#7a4fc4", "#d6457f"];
  const confete = Array.from({ length: 80 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;background:${cores[i % cores.length]};animation-delay:-${(i * 53) % 60 / 10}s;animation-duration:${4 + (i * 7) % 30 / 10}s"></i>`).join("");
  return `
    <div class="home-scene formatura">
      <div class="confete" aria-hidden="true">${confete}</div>
      <header class="capa-topo">
        <p class="home-selo">FORMATURA DA UC3</p>
        <h1 class="home-title"><b>Aprovado(a)!</b></h1>
      </header>
      <div class="capa-cena">
        <canvas data-capa width="1520" height="760" role="img" aria-label="Seu boneco de beca e capelo, com o diploma, em frente à Faculdade de Medicina"></canvas>
        <div class="capa-guia">
          <div class="capa-retrato"><img src="assets/burns.png" alt="Professor Burns"><span class="capa-nome">Prof. Burns</span></div>
          <p class="capa-fala"><span>Parabéns, você finalmente foi aprovado(a) na UC3!</span><span>Eu estou muito orgulhoso!</span><span>Agora você está preparado(a) para cursar o segundo ano de Medicina.</span></p>
        </div>
      </div>
      <div class="formatura-numeros">${numeros([[`${c.vencidos.length}/${casesIndex.length}`, "casos vencidos"], [totalFases(), "fases"], [media, "média final"]])}</div>
      <div class="actions">
        <button class="btn primary" data-formatura-sair>Voltar ao início</button>
        <button class="btn ghost" data-recomecar>Recomeçar o mapa</button>
      </div>
    </div>`;
}

// O boneco com a roupa de quem joga, mais capelo, beca, faixa verde e diploma.
function desenharFormando() {
  const tela = document.querySelector("[data-capa]");
  if (!tela) return;
  const g = tela.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  const x = 420, y = 142, p = 12;
  oval(g, "rgba(40,30,20,.25)", x + 72, y + 213, 62, 9);
  desenharAvatar(g, x, y, p, { ...lerAvatar(), chapeu: 4, mao: 0 });
  g.save();
  g.translate(x, y); g.scale(p / 4, p / 4);
  g.lineJoin = "round"; g.lineCap = "round";
  const poli = (cor, pontos) => forma(g, cor, () => { pontos.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); });
  poli("#23232b", [[19, 38], [12.5, 41], [10, 63], [38, 63], [35.5, 41], [29, 38], [24, 45]]);
  poli("#12906f", [[19, 38], [21.5, 38], [24, 45], [26.5, 38], [29, 38], [25.6, 52], [22.4, 52]]);
  // diploma enrolado, com a fita, na frente do corpo
  g.translate(33, 54); g.rotate(-.5);
  bloco(g, "#fff6dc", -11, -3, 22, 6, 2.5);
  bloco(g, "#c0392b", -1.8, -3.4, 3.6, 6.8, .6);
  poli("#c0392b", [[-1, 3], [-3, 8], [-.6, 6.8], [.4, 3]]);
  g.restore();
}

function wireFormatura() {
  desenharCapa();
  desenharFormando();
  document.querySelector("[data-formatura-sair]").addEventListener("click", voltarHome);
  document.querySelector("[data-recomecar]").addEventListener("click", () => { recomecarCampanha(); state = { screen: "mapa" }; render(); });
}
