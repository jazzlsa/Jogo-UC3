/* Desenho do mapa: chão, prédios, cidade e personagens. */
// Fica aqui para que o onload nunca rode antes de desenharMapa existir.
const burnsImg = new Image();
burnsImg.src = "assets/burns.png";
burnsImg.onload = () => desenharMapa();

function desenharMapa() {
  const canvas = document.querySelector("[data-mapa]");
  if (!canvas) return;
  const g = canvas.getContext("2d");
  g.setTransform(NITIDEZ, 0, 0, NITIDEZ, 0, 0);
  const ret = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  const circulo = (x, y, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const texto = (t, x, y, cor) => { g.fillStyle = cor || "#2f4a45"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText(t, x * TILE, y * TILE); };
  const fora = !!LUGARES[lugar].zona;

  mapaAtual().forEach((linha, y) => [...linha].forEach((c, x) => {
    const par = (x + y) % 2;
    let cor = par ? "#eef3f1" : "#e6edea";
    if (fora) cor = par ? "#cfe8bd" : "#c7e2b4";
    if (c === "#") cor = fora ? "#7fb27a" : "#5f7d77";
    if (fora && PREDIOS.some(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)) cor = par ? "#cfe8bd" : "#c7e2b4";
    if (c === "~") cor = "#8cc3d9";
    ret(x * TILE, y * TILE, TILE, TILE, cor);
    if (fora && c !== "~" && c !== "#") {
      g.strokeStyle = "rgba(74,140,80,.45)"; g.lineWidth = 1.2;
      [[7 + (x * 13 + y * 7) % 20, 12 + (x * 5 + y * 11) % 18], [24 + (x * 7 + y * 3) % 12, 28 + (x + y * 9) % 8]].forEach(([dx, dy]) => {
        const bx = x * TILE + dx, by = y * TILE + dy;
        g.beginPath(); g.moveTo(bx - 3, by - 4); g.lineTo(bx, by); g.lineTo(bx + 1, by - 5); g.moveTo(bx, by); g.lineTo(bx + 4, by - 3); g.stroke();
      });
    }
    if (c === "~") ret(x * TILE, y * TILE, TILE, TILE, degrade(g, x * TILE, 0, x * TILE + TILE, 0, x === RIO[lugar]?.[0] ? ["#6fb0cf", "#98d0e6"] : ["#98d0e6", "#6fb0cf"]));
    if (fora && (x === 0 || x === 16 || y === 0 || (y === ALTURA[lugar] - 1 && lugar !== "pinheiros"))) { // mata em volta da cidade
      bola(g, "#5f9c63", x * TILE + 12, y * TILE + 24, 15); bola(g, "#6cab6d", x * TILE + 28, y * TILE + 16, 15); bola(g, "#8cc586", x * TILE + 25, y * TILE + 12, 6);
    }
    if (!fora && c === "S") { ret(x * TILE + 6, y * TILE + 4, TILE - 12, TILE - 4, "#a9825a"); circulo(x * TILE + TILE - 13, y * TILE + 22, 3, "#f1d9a0"); }
  }));

  if (fora) enfeitarCidade(g); else enfeitarSala(g);

  if (fora) {
    const arvores = {
      butanta: [[5, 1], [12, 2], [12, 4], [5, 10], [7, 11], [9, 10], [15, 9], [6, 9]],
      huRua: [[1, 1], [1, 3], [9, 2], [10, 4], [12, 1], [14, 2], [13, 3], [15, 1], [7, 10], [11, 10]],
      pinheiros: [[4, 1], [11, 1], [15, 5], [1, 4], [1, 2], [2, 3], [10, 12], [5, 11]],
    }[lugar];
    arvores.forEach(([x, y]) => arvore(g, (x + .5) * TILE, (y + .5) * TILE));
    // De trás pra frente, pra quem está mais perto cobrir quem está atrás.
    PREDIOS.filter(p => p.zona === lugar).sort((a, b) => a.y - b.y).forEach(p => predio25D(g, p));
    if (lugar === "huRua") { // a escultura redonda da entrada do HU
      const ex = 12.5 * TILE, ey = 9.4 * TILE;
      pintar(g, "#c9c4b6", ex - 12, ey + 10, 24, 6);
      g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.arc(ex, ey - 4, 13, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "#9aa3a8"; g.lineWidth = 1.5; g.beginPath(); g.arc(ex, ey - 4, 16.5, 0, Math.PI * 2); g.stroke();
    }
    desenharPonto(g); // antes das bolinhas, pra não escondê-las
    const pendentes = casosPendentes();
    PREDIOS.filter(p => p.porta && p.zona === lugar).forEach(p => {
      const n = pendentes.filter(c => LUGARES[localDoCaso(c)].porta === p.porta).length;
      if (!n) return;
      const bx = (p.x + p.w) * TILE + 4, by = (p.y + p.h) * TILE - PREDIO_3D[p.porta].alto - (p.porta === "F" ? 84 : 26);
      bola(g, "#fff", bx, by, 13); bola(g, "#c8453b", bx, by, 11);
      g.fillStyle = "#fff"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText(n, bx, by + 5);
    });
    marcarPontoCerto(g);
    marcarHorarios(g);
    texto(LUGARES[lugar].nome.toUpperCase(), 8.5, .7, "#fff");
    // Nome do rio em pé, pra caber dentro da água.
    if (RIO[lugar].length) {
    g.save();
    g.translate((RIO[lugar][0] + 1) * TILE, 3.4 * TILE);
    g.rotate(-Math.PI / 2);
    g.fillStyle = "#14506a"; g.font = "bold 14px sans-serif"; g.textAlign = "center";
    g.fillText("RIO PINHEIROS", 0, 5);
    g.restore();
    }
  } else {
    placaSala(g, LUGARES[lugar].nome.toUpperCase());
    texto("saída", 7.5, 11.6, "#fff");
    const b = posicaoDe("B");
    if (burnsImg.complete && burnsImg.naturalWidth) {
      const w = TILE * 1.4 * burnsImg.naturalWidth / burnsImg.naturalHeight;
      g.drawImage(burnsImg, b.x * TILE + (TILE - w) / 2, (b.y + 1) * TILE - TILE * 1.4, w, TILE * 1.4);
    } else circulo((b.x + .5) * TILE, (b.y + .5) * TILE, 14, "#4a5a57");
  }

  leitos.forEach((p, i) => {
    const { x, y } = posicaoDe(String(i + 1));
    const px = x * TILE, py = y * TILE;
    desenharPaciente(g, px, py, i, LUGARES[lugar].tipo === "leito");
    // Ficha de gravidade.
    bola(g, "#fff", px + TILE - 3, py + 2, 9);
    bola(g, COR_GRAVIDADE[p.dificuldade], px + TILE - 3, py + 2, 7);
    pintar(g, "#fff", px + TILE - 4, py - 2, 2.5, 6); pintar(g, "#fff", px + TILE - 4, py + 5, 2.5, 2.5);
  });

  const noMapa = fora && onibus && onibus.zona === lugar;
  const atras = noMapa && onibus.pista < jogador.y; // ônibus passando por trás do jogador
  const onibusAgora = () => {
    if (!onibus.angulo) return desenharOnibus(g, onibus.x, onibus.y, onibus.esquerda);
    g.save(); g.translate(onibus.x + 56, onibus.y + 24); g.rotate(onibus.angulo);
    desenharOnibus(g, -56, -24, onibus.esquerda); g.restore();
  };
  if (atras) onibusAgora();
  if (!(noMapa && onibus.levando)) desenharJogador(g, jogador.x * TILE + TILE / 2, jogador.y * TILE);
  if (noMapa && !atras) onibusAgora();
}

function degrade(g, x1, y1, x2, y2, cores) {
  const d = g.createLinearGradient(x1, y1, x2, y2);
  cores.forEach((c, i) => d.addColorStop(i / (cores.length - 1), c));
  return d;
}

function sombra(g, x, y, raio) {
  g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(x, y, raio, raio * .28, 0, 0, Math.PI * 2); g.fill();
}

function caixa(g, x, y, w, h, r, cor) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  g.fillStyle = cor; g.fill();
  g.strokeStyle = "rgba(40,50,50,.55)"; g.lineWidth = 1.2; g.stroke();
}

/* Pixel art: cada letra é um "pixel" da cor indicada em CORES; ponto é vazio. */
const CORES = {
  k: "#2a2320", h: "#4a2f22", s: "#c98e68", t: "#a97050", w: "#ffffff", c: "#cfd8dd",
  g: "#1f8a70", e: "#5b6b73", p: "#3d4f6b", o: "#26262e",
};
const CABECA = [
  ".hhhhh..",
  "hhhhhhh.",
  "hssssshh",
  "skssksh.",
  "sssssss.",
  ".sstss..",
];

// Pacientes: sentados esperando (salas) ou deitados (enfermarias).
const SENTADO = [
  "...hhhhhh...",
  "..hhhhhhhh..",
  ".hhhhhhhhhh.",
  ".hhsssssshh.",
  ".hsssssssh..",
  "..skssssks..",
  "..sssssssss.",
  "...sstttss..",
  "....ssss....",
  "..rrrrrrrr..",
  ".rrrrrrrrrr.",
  "srrrrrrrrrrs",
  "ssrrrrrrrrss",
  "..ssrrrrss..",
  "..pppppppp..",
  "..ppp..ppp..",
  "..pp....pp..",
  "..oo....oo..",
];
const DEITADO = [
  "..hhhhhh..",
  ".hhhhhhhh.",
  ".hsssssshh",
  ".ssssssssh",
  ".skssssks.",
  ".ssssssss.",
  "..sstts...",
  "...ssss...",
];
const PESSOAS = [
  { h: "#3a2418", r: "#d96c5f", s: "#d9a27e" },
  { h: "#b9bcc0", r: "#6c86c4", s: "#c98e68" },
  { h: "#1f1b1a", r: "#e0a83c", s: "#8d5a3c" },
];
const MICROSCOPIO = [
  "....kk....",
  "....cc....",
  "....ee....",
  "....eeee..",
  "....ee.ee.",
  "....cc..ee",
  "...kkkk.ee",
  "........ee",
  ".cccccc.ee",
  "....ee.ee.",
  "..eeeeeee.",
  ".kkkkkkkkk",
];

function desenharPaciente(g, px, py, i, deitado) {
  const cores = PESSOAS[i % PESSOAS.length];
  if (deitado) {
    sombra(g, px + 20, py + 39, 20);
    caixa(g, px + 1, py - 6, TILE - 2, 11, 3, "#8fa3ad");
    caixa(g, px + 3, py, TILE - 6, TILE, 4, "#fff");
    caixa(g, px + 7, py + 2, TILE - 14, 12, 4, "#e3ebf0");
    sprite(g, DEITADO, px + 10, py + 3, 2, cores);
    caixa(g, px + 4, py + 19, TILE - 8, TILE - 20, 4, "#7fb7d4");
    pintar(g, "#fff", px + 5, py + 21, TILE - 10, 4);
    pintar(g, cores.s, px + 7, py + 26, 4, 9); pintar(g, cores.s, px + TILE - 11, py + 26, 4, 9);
  } else {
    sombra(g, px + 20, py + 39, 16);
    caixa(g, px + 5, py + 14, 30, 18, 4, "#7c9aa6"); // encosto da cadeira
    caixa(g, px + 7, py + 29, 26, 6, 2, "#5f7d89");
    sprite(g, SENTADO, px + 8, py + 2, 2, cores);
    pintar(g, "#3d4f55", px + 8, py + 35, 3, 4); pintar(g, "#3d4f55", px + 29, py + 35, 3, 4);
  }
}

function sprite(g, linhas, x, y, p, trocas) {
  linhas.forEach((linha, j) => [...linha].forEach((c, i) => {
    if (c === ".") return;
    pintar(g, (trocas && trocas[c]) || CORES[c], x + i * p, y + j * p, p, p);
  }));
}

function desenharJogador(g, x, y) {
  sombra(g, x, y + 38, 14);
  desenharAvatar(g, x - 18, y - 16, 3, lerAvatar());
}

function placaSala(g, nome) {
  g.font = "bold 13px sans-serif"; g.textAlign = "center";
  const w = g.measureText(nome).width + 20;
  caixa(g, 7.5 * TILE - w / 2, 3, w, 18, 4, "#24433d");
  g.fillStyle = "#fff"; g.fillText(nome, 7.5 * TILE, 16);
}

/* Fachadas em estilo de desenho, inspiradas nos prédios reais. Cada uma ocupa
   a caixa (x, y, w, h); a porta fica no centro px, na base. */
function arvore(g, x, y) {
  sombra(g, x, y + 18, 15);
  pintar(g, "#7d5034", x - 3, y + 3, 7, 15);
  [["#3f8550", 0, -2, 16], ["#4f9a5b", -9, 3, 10], ["#4f9a5b", 10, 2, 10], ["#62b06d", -3, -6, 11], ["#8fd090", -6, -10, 4]]
    .forEach(([cor, dx, dy, r]) => bola(g, cor, x + dx, y + dy, r));
}

function desenharFachada(g, qual, x, y, w, h, px) {
  const bloco = (bx, by, bw, bh, cor, borda) => {
    g.fillStyle = cor; g.fillRect(x + bx, y + by, bw, bh);
    g.fillStyle = degrade(g, 0, y + by, 0, y + by + bh, ["rgba(255,255,255,.22)", "rgba(255,255,255,0)", "rgba(60,40,20,.16)"]);
    g.fillRect(x + bx, y + by, bw, bh);
    g.strokeStyle = borda || "rgba(60,50,40,.55)"; g.lineWidth = 1.5; g.strokeRect(x + bx, y + by, bw, bh);
  };
  const janela = (bx, by, bw, bh, arco) => {
    g.fillStyle = degrade(g, x + bx, y + by, x + bx + bw, y + by + bh, ["#a9d3e6", "#5d86a0", "#3f6680"]); g.beginPath();
    if (arco) { g.arc(x + bx + bw / 2, y + by + bw / 2, bw / 2, Math.PI, 0); g.lineTo(x + bx + bw, y + by + bh); g.lineTo(x + bx, y + by + bh); }
    else g.rect(x + bx, y + by, bw, bh);
    g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 1.2; g.stroke();
  };
  const grade = (bx, by, cols, lins, dx, dy, jw, jh, arco) => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < lins; j++) janela(bx + i * dx, by + j * dy, jw, jh, arco);
  };
  const placa = (t, cx, cy, cor, fundo) => {
    g.font = "bold 12px sans-serif"; g.textAlign = "center";
    const lw = g.measureText(t).width + 10;
    g.fillStyle = fundo; g.fillRect(x + cx - lw / 2, y + cy - 11, lw, 15);
    g.fillStyle = cor; g.fillText(t, x + cx, y + cy);
  };
  const porta = arco => {
    const pw = 26, ph = 32;
    g.fillStyle = "#7a4f33"; g.beginPath();
    if (arco) { g.arc(x + px, y + h - ph + pw / 2, pw / 2, Math.PI, 0); g.lineTo(x + px + pw / 2, y + h); g.lineTo(x + px - pw / 2, y + h); }
    else g.rect(x + px - pw / 2, y + h - ph, pw, ph);
    g.fill();
    g.fillStyle = "#f1d9a0"; g.fillRect(x + px + 5, y + h - 14, 3, 3);
  };

  if (qual === "F") { // casa branco-creme, torre central, escadaria e busto
    const creme = "#f3ead2";
    bloco(4, h * .3, w - 8, h * .7, creme);
    bloco(w * .34, 2, w * .32, h - 2, "#f7f0dc");
    bloco(w * .32, 0, w * .36, 7, "#e2d3ac");
    bloco(0, h * .3 - 7, w * .34, 8, "#b96a47");
    bloco(w * .66, h * .3 - 7, w * .34, 8, "#b96a47");
    g.fillStyle = "#c9b77f"; g.beginPath(); g.arc(x + w / 2, y + h * .17, 9, 0, Math.PI * 2); g.fill();
    grade(14, h * .4, 3, 2, w * .095, h * .27, 11, 18, true);
    grade(w * .7, h * .4, 3, 2, w * .095, h * .27, 11, 18, true);
    grade(w * .38, h * .3, 3, 1, w * .09, 0, 11, 20, true);
    porta(true);
    g.fillStyle = "#cbbf9f"; g.fillRect(x + px - 24, y + h - 5, 48, 5);
    g.fillStyle = "#9a6b52"; g.fillRect(x + w * .24, y + h - 20, 12, 20);
    g.fillStyle = "#4d6b5c"; g.beginPath(); g.arc(x + w * .24 + 6, y + h - 26, 7, 0, Math.PI * 2); g.fill();
    placa("MEDICINA USP", w / 2, h * .62, "#fff", "#2f7d4f");
  } else if (qual === "H") { // blocos beges ao fundo e o pórtico branco do Instituto Central
    bloco(10, 4, w - 20, h - 4, "#d9cdb2");
    bloco(w * .32, -8, w * .36, 14, "#cabd9f");
    grade(18, 13, 7, 3, (w - 36) / 7, 17, 10, 11);
    bloco(0, h - 52, w, 17, "#fbfbf8");
    bloco(6, h - 35, 9, 35, "#fbfbf8");
    bloco(w - 15, h - 35, 9, 35, "#fbfbf8");
    porta(false);
    placa("INSTITUTO CENTRAL", w * .42, h - 39, "#1d3f66", "#fbfbf8");
    placa("HC", w - 18, h - 39, "#fff", "#1f6fb2");
  } else if (qual === "C") { // concreto bege, faixas de vidro e volume arredondado
    bloco(0, 8, w, h - 8, "#d8c6a4");
    [18, 38, 58].forEach(t => bloco(6, t, w - 12, 9, "#5d86a0"));
    bloco(w * .06, 0, 30, h - 40, "#c9b38c");
    g.fillStyle = "#c9b38c"; g.beginPath(); g.arc(x + w * .06 + 15, y + 1, 15, Math.PI, 0); g.fill();
    bloco(0, h - 40, w, 14, "#c2ac85");
    porta(false);
    placa("InCor", w * .72, h - 29, "#fff", "#8f2f2a");
    g.fillStyle = "#d3453f"; g.font = "16px sans-serif"; g.textAlign = "center"; g.fillText("♥", x + w * .88, y + h - 8);
  } else if (qual === "U") { // HU: bloco horizontal claro com faixas cor de tijolo
    bloco(0, 10, w, h - 10, "#e9e4d6");
    bloco(w * .62, 0, w * .26, 12, "#b9654a");
    [18, 46].forEach(t => { bloco(0, t - 6, w, 6, "#b9654a"); grade(10, t + 4, 7, 1, (w - 20) / 7, 0, 13, 14); });
    bloco(px - 30, h - 42, 60, 9, "#b9654a");
    porta(false);
    placa("HU · USP", w * .3, 14, "#fff", "#8f3f2a");
  } else if ("EQRT".includes(qual)) { // institutos do HC
    const [nome, parede, faixa] = {
      E: ["ICESP", "#e7ecef", "#c8453b"], Q: ["IPq", "#efe6cf", "#6b5b95"],
      R: ["ICr", "#fbf1d8", "#e08a2e"], T: ["IOT", "#dfe6dc", "#2f7d6f"],
    }[qual];
    bloco(0, 8, w, h - 8, parede);
    bloco(0, 2, w, 8, faixa);
    grade(10, 38, 4, 2, (w - 20) / 4, 22, 17, 13);
    bloco(px - 26, h - 42, 52, 8, faixa);
    porta(false);
    placa(nome, w / 2, 26, "#fff", faixa);
  } else { // ICB: concreto modernista, janelas em fita e marquise verde
    bloco(0, 8, w, h - 8, "#c9ccc6");
    bloco(-3, 4, w + 6, 8, "#9ea39c");
    [20, 46, 72].filter(t => t + 14 < h - 12).forEach(t => {
      bloco(6, t, w - 12, 14, "#5d86a0");
      for (let i = 1; i < 10; i++) { g.fillStyle = "#c9ccc6"; g.fillRect(x + 6 + i * (w - 12) / 10, y + t, 3, 14); }
    });
    bloco(px - 34, h - 44, 68, 9, "#2f7d4f");
    porta(false);
    placa("ICB II · USP", w / 2, 17, "#1d4b3a", "#f4f5f2");
  }
}

/* Prédios do mapa em 2.5D: telhado, parede da frente (sul), lateral e sombra.
   "alto" é a altura em pixels; a entrada virada pro norte aparece atrás. */
const PREDIO_3D = {
  F: { nome: "MEDICINA USP", alto: 84, parede: "#f3ead2", lado: "#cdbf98", telhado: "#b96a47", placa: "#2f7d4f", janelas: "arco", torre: true },
  E: { nome: "ICESP", alto: 96, parede: "#dfe5ea", lado: "#9aa9b5", telhado: "#eef2f4", placa: "#c8453b", janelas: "bola" },
  C: { nome: "InCor ♥", alto: 70, parede: "#d8c6a4", lado: "#ad9a77", telhado: "#c9b38c", placa: "#8f2f2a", janelas: "fita" },
  H: { nome: "INSTITUTO CENTRAL · HC", alto: 62, parede: "#e6dcc4", lado: "#bfb294", telhado: "#d3c7a9", placa: "#1f6fb2", janelas: "grade" },
  R: { nome: "ICr", alto: 44, parede: "#fbf1d8", lado: "#d3c4a0", telhado: "#e9b36a", placa: "#e08a2e", janelas: "grade" },
  T: { nome: "IOT", alto: 56, parede: "#f4f4ee", lado: "#c2c6bc", telhado: "#cfd8cc", placa: "#2f7d6f", janelas: "fita" },
  Q: { nome: "IPq", alto: 46, parede: "#efe6cf", lado: "#c6bb9d", telhado: "#a75f45", placa: "#6b5b95", janelas: "arco" },
  I: { nome: "ICB II · USP", alto: 46, parede: "#c9ccc6", lado: "#989d97", telhado: "#b4b9b2", placa: "#2f7d4f", janelas: "fita" },
  D: { nome: "InRad", alto: 48, parede: "#e4e1d8", lado: "#b3b0a5", telhado: "#c4c1b5", placa: "#54646d", janelas: "grade" },
  U: { nome: "HU · USP", alto: 26, parede: "#e9e4d6", lado: "#bdb6a4", telhado: "#b9654a", placa: "#8f3f2a", janelas: "grade" },
};

/* Silhueta de cada prédio: blocos [início, largura, altura, avanço], em fração
   da largura e da altura e em pixels pra frente. */
const PLANTAS = {
  H: [[.2, .6, 1, 0], [0, .22, .82, 8], [.78, .22, .82, 8]],   // corpo alto e duas alas que avançam
  U: [[0, 1, .8, 0], [.06, .2, 1, 6], [.74, .2, 1, 6]],
  C: [[0, .5, .78, 0], [.4, .6, 1, 6]],                         // dois blocos desencontrados
  E: [[0, 1, .24, 10], [.14, .72, 1, 0]],                       // torre sobre um embasamento
  T: [[0, .68, 1, 0], [.62, .38, .68, 8]],
  R: [[0, .55, 1, 0], [.5, .5, .72, 8]],
  I: [[0, 1, .82, 0], [.3, .4, 1, 8]],
};
const TELHA = "#a75f45";

function predio25D(g, p) {
  const e = p.porta ? PREDIO_3D[p.porta] : p.estilo, T = TILE;
  if (e.tipo) return areaVerde(g, p, e);
  // Na Dr. Arnaldo se olha ladeira abaixo: o que está longe (e mais baixo) fica menor.
  const k = p.zona === "pinheiros" ? Math.max(.84, 1 - (13 - p.y) * .015) : 1;
  const funda = Math.round(14 * k), alto = Math.round(e.alto * k * (e.torre ? 1 : 1.25)), aperto = (1 - k) * 14;
  const x = p.x * T + 4 + aperto, larg = p.w * T - 8 - funda - 2 * aperto;
  const base = (p.y + p.h) * T - 2;
  const poli = (cor, pontos) => { g.fillStyle = cor; g.beginPath(); pontos.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); g.strokeStyle = "rgba(60,50,40,.45)"; g.lineWidth = 1; g.stroke(); };
  if (e.torre) { // a Medicina é o marco da avenida: um pouco maior que o terreno
    g.save(); g.translate(x + (larg + funda) / 2, base); g.scale(1.1, 1.1); g.translate(-x - (larg + funda) / 2, -base);
    fachadaMedicina(g, x, larg + funda, base, poli);
    return g.restore();
  }
  g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.ellipse(x + larg / 2 + 14, base + 1, larg / 2 + 14, 10, 0, 0, Math.PI * 2); g.fill();
  const telha = e.telhado === TELHA && !p.porta || p.porta === "Q";
  (PLANTAS[p.porta] || [[0, 1, 1, 0]]).forEach(([a, w, h, avanca]) => {
    const bx = x + a * larg, bw = w * larg, bb = base + (avanca ? Math.min(avanca, 8) - 8 : -8), bf = bb - alto * h;
    const fundo = Math.max(funda, Math.min(p.h * T * .6, 34) * k);
    poli(e.lado, [[bx + bw, bb], [bx + bw + funda, bb - funda], [bx + bw + funda, bf - funda], [bx + bw, bf]]);
    if (telha) { // telhado de quatro águas
      poli(e.telhado, [[bx - 3, bf], [bx + bw * .2, bf - fundo], [bx + bw * .8, bf - fundo], [bx + bw + 3, bf]]);
      poli("#8d4c36", [[bx + bw + 3, bf], [bx + bw * .8, bf - fundo], [bx + bw + funda, bf - funda]]);
    } else { // laje com platibanda
      poli(e.telhado, [[bx, bf], [bx + funda, bf - funda], [bx + bw + funda, bf - funda], [bx + bw, bf]]);
      poli("rgba(0,0,0,.1)", [[bx + 7, bf - 3], [bx + funda + 2, bf - funda + 3], [bx + bw + funda - 7, bf - funda + 3], [bx + bw - 3, bf - 3]]);
    }
    poli(e.parede, [[bx, bf], [bx + bw, bf], [bx + bw, bb], [bx, bb]]);
    const m = { x: bx, larg: bw, base: bb, frente: bf, topo: bf, funda, poli };
    if (p.porta) fachada(g, p, e, m); else janelas(g, e, bx, bw, bb, bf);
    const sombra = g.createLinearGradient(bx, 0, bx + bw, 0); // dá volume: um lado mais claro
    sombra.addColorStop(0, "rgba(255,255,255,.16)"); sombra.addColorStop(1, "rgba(0,0,0,.14)");
    g.fillStyle = sombra; g.fillRect(bx, bf, bw, bb - bf);
  });
  if (p.porta && !p.cima) { // entrada só aparece em quem está de frente
    const px = (p.dx + .5) * T, pb = base - 2;
    pintar(g, "#3f5563", px - 11, pb - 20, 22, 20); pintar(g, "#a9d3e6", px - 9, pb - 18, 8, 18); pintar(g, "#a9d3e6", px + 1, pb - 18, 8, 18);
    pintar(g, e.placa, px - 19, pb - 26, 38, 6);
  }
  g.font = "bold " + (p.porta ? 12 : 10) + "px sans-serif"; g.textAlign = "center";
  const cx = x + larg / 2 + funda / 2, cy = base - 8 - alto - funda / 2 - 2, lw = g.measureText(e.nome).width + 12;
  caixa(g, cx - lw / 2, cy - 9, lw, 18, 4, e.placa);
  g.fillStyle = "#fff"; g.fillText(e.nome, cx, cy + 4);
}

function janelas(g, e, x, larg, base, frente) {
  const vidro = "#5d86a0", cols = Math.max(3, Math.floor((larg - 8) / 20)), passo = (larg - 8) / cols;
  for (let y = frente + 6; y + 10 < base - 4; y += 15) {
    if (e.janelas === "fita") { pintar(g, vidro, x + 4, y, larg - 8, 8); continue; }
    for (let i = 0; i < cols; i++) {
      const jx = x + 4 + i * passo + (passo - 9) / 2;
      if (e.janelas === "arco") { bola(g, vidro, jx + 4.5, y + 4, 4.5); pintar(g, vidro, jx, y + 4, 9, 7); }
      else pintar(g, vidro, jx, y, 9, 9);
    }
  }
}

/* Cada instituto com a cara que tem na rua. */
function fachada(g, p, e, m) {
  const { x, larg, base, frente, topo, funda, poli } = m, cx = x + larg / 2, alto = base - frente;
  if (p.porta === "H") { // bloco modernista comprido: andares e andares de janela
    for (let y = frente + 5; y + 6 < base - 4; y += 10) {
      pintar(g, "#4f7590", x + 4, y, larg - 8, 6);
      for (let jx = x + 14; jx < x + larg - 6; jx += 11) pintar(g, e.parede, jx, y, 2, 6);
    }
    pintar(g, "#f7f2e4", cx - 22, frente, 44, alto - 26);
    for (let y = frente + 8; y < base - 34; y += 12) pintar(g, "#4f7590", cx - 14, y, 28, 6);
    poli("#cdbf9f", [[cx - 18, topo - 14], [cx + 18, topo - 14], [cx + 18, topo], [cx - 18, topo]]); // casa de máquinas
  } else if (p.porta === "E") { // torre de vidro escuro com faixas brancas e janelas redondas
    pintar(g, "#2f4a63", x + 3, frente + 3, larg - 6, alto - 6);
    for (let y = frente + 22; y < base - 30; y += 11) pintar(g, "#e8edf2", x + 3, y, larg - 6, 2.5);
    for (let jx = x + 11; jx < x + larg - 6; jx += 13) bola(g, "#cfe4f2", jx, frente + 12, 4);
    pintar(g, "#e8edf2", cx - 6, frente + 22, 12, alto - 50);
    poli("#eef2f4", [[x + 8, topo - 12], [x + larg - 8, topo - 12], [x + larg, topo], [x, topo]]);
  } else if (p.porta === "C") { // concreto bege com panos de vidro escuro na vertical
    for (let jx = x + 8; jx + 12 < x + larg; jx += 20) {
      pintar(g, "#3f5f78", jx, frente + 8, 12, alto - 14);
      for (let y = frente + 18; y < base - 8; y += 10) pintar(g, e.parede, jx, y, 12, 2);
    }
    pintar(g, "#c2ac85", x, frente, larg, 6);
  } else if (p.porta === "T") { // branco, com sacadas corridas
    for (let y = frente + 6; y + 10 < base - 4; y += 14) {
      pintar(g, "#5d86a0", x + 4, y, larg - 8, 7);
      pintar(g, "#fff", x - 1, y + 7, larg + 2, 4); pintar(g, "#c2c6bc", x - 1, y + 11, larg + 2, 1.5);
    }
  } else if (p.porta === "Q") { // prédio antigo creme, telhado de barro e janelas em arco
    janelas(g, e, x, larg, base, frente);
    pintar(g, "#d8c79c", x, frente, larg, 4);
    poli("#f7f0dc", [[cx - 22, frente - 4], [cx, frente - 18], [cx + 22, frente - 4], [cx + 22, frente + 4], [cx - 22, frente + 4]]);
  } else if (p.porta === "R") { // baixo, claro, com marquise e jardim na frente
    janelas(g, e, x, larg, base, frente);
    for (let jx = x + 6; jx < x + larg - 4; jx += 13) bola(g, "#4f9a5b", jx, base - 2, 6);
  } else if (p.porta === "I") { // concreto aparente, janelas em fita e pilotis
    for (let y = frente + 6; y + 8 < base - 16; y += 13) pintar(g, "#4f7590", x + 4, y, larg - 8, 8);
    pintar(g, "#8a8f88", x, base - 14, larg, 14);
    for (let jx = x + 6; jx < x + larg - 4; jx += 24) pintar(g, "#c9ccc6", jx, base - 14, 5, 14);
  } else if (p.porta === "D") { // radiologia: o símbolo de radiação na fachada
    janelas(g, e, x, larg, base, frente);
    const sx = x + larg - 14, sy = base - 16;
    bola(g, "#ffd84d", sx, sy, 9);
    g.fillStyle = "#3a2d00";
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, 7.5, a - .5, a + .5); g.fill(); }
    bola(g, "#ffd84d", sx, sy, 2.5); bola(g, "#3a2d00", sx, sy, 1.5);
  } else { // HU: blocos baixos e compridos, bege com faixas de tijolo
    for (let y = frente + 6; y + 10 < base - 4; y += 15) { pintar(g, "#b9654a", x, y - 3, larg, 3); janelas(g, { janelas: "grade" }, x, larg, y + 18, y - 6); }
  }
}

function fachadaMedicina(g, x, larg, base, poli) {
  // Como no prédio de verdade: claro, baixo e comprido, com frisos, três corpos
  // parecidos, janelas altas de arco abatido em cima, retas embaixo, e caixilhos
  // escuros em quadriculado.
  const cx = x + larg / 2, pe = base - 8;
  const parede = "#f1eee3", sombra = "#d9d4c4", friso = "#c3bdaa", pedra = "#faf8f0", vidro = "#56666f", caixilho = "#d5ddde";
  const forma = (cor, pontos) => { g.fillStyle = cor; g.beginPath(); pontos.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); };
  // contorno com arco abatido e levemente pontudo
  const arco = (cor, ax, ay, w, h) => {
    const r = w / 2;
    g.fillStyle = cor; g.beginPath();
    g.moveTo(ax - r, ay + h); g.lineTo(ax - r, ay + r * .6);
    g.quadraticCurveTo(ax - r, ay, ax, ay - r * .25);
    g.quadraticCurveTo(ax + r, ay, ax + r, ay + r * .6);
    g.lineTo(ax + r, ay + h); g.closePath(); g.fill();
  };
  const grade = (ax, ay, w, h) => { // caixilho em quadriculado
    for (let i = 1; i * 3 < w; i++) pintar(g, caixilho, ax - w / 2 + i * w / Math.ceil(w / 3), ay, .6, h);
    for (let j = 4; j < h; j += 4) pintar(g, caixilho, ax - w / 2, ay + j, w, .6);
  };
  const emArco = (ax, ay, w, h) => { arco(pedra, ax, ay - 1.5, w + 3, h + 3); arco(vidro, ax, ay, w, h); grade(ax, ay, w, h); };
  const reta = (ax, ay, w, h) => { pintar(g, pedra, ax - w / 2 - 1.2, ay - 1.2, w + 2.4, h + 3); pintar(g, vidro, ax - w / 2, ay, w, h); grade(ax, ay, w, h); };
  const corpo = (e, w, alto, cor) => { // parede com frisos e platibanda
    const topo = pe - alto;
    pintar(g, cor, e, topo, w, alto);
    g.fillStyle = "rgba(120,110,85,.14)"; for (let q = topo + 7; q < pe - 3; q += 5) g.fillRect(e, q, w, .7);
    pintar(g, friso, e - 1.5, topo, w + 3, 3); pintar(g, pedra, e - 1.5, topo - 2, w + 3, 2);
  };
  g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(cx + 12, base, larg / 2 + 14, 11, 0, 0, Math.PI * 2); g.fill();

  const meia = larg / 2, lt = 56;
  const torres = [[cx - meia + lt / 2, 82], [cx + meia - lt / 2, 82], [cx, 92]];
  // alas entre os três corpos
  [[torres[0][0] + lt / 2, torres[2][0] - lt / 2], [torres[2][0] + lt / 2, torres[1][0] - lt / 2]].forEach(([x1, x2]) => {
    const w = x2 - x1;
    corpo(x1 - 2, w + 4, 68, sombra);
    const n = Math.max(1, Math.floor(w / 13)), passo = w / n;
    for (let i = 0; i < n; i++) {
      const jx = x1 + passo * (i + .5);
      emArco(jx, pe - 58, 9, 16); reta(jx, pe - 34, 9, 12); reta(jx, pe - 16, 9, 10);
    }
    pintar(g, friso, x1, pe - 38, w, 2);
  });
  torres.forEach(([tx, alto], k) => {
    const e = tx - lt / 2, topo = pe - alto;
    poli(sombra, [[e + lt, pe - 3], [e + lt + 6, pe - 8], [e + lt + 6, topo - 4], [e + lt, topo]]); // lado
    corpo(e, lt, alto, parede);
    forma(parede, [[tx - 12, topo - 2], [tx - 12, topo - 7], [tx - 5, topo - 7], [tx, topo - 11], [tx + 5, topo - 7], [tx + 12, topo - 7], [tx + 12, topo - 2]]); // pequeno frontão
    [e + 3, e + lt - 3].forEach(px => pintar(g, friso, px - 2, topo + 3, 4, alto - 3)); // pilastras
    [-13, 0, 13].forEach(d => emArco(tx + d, topo + 14, d ? 10 : 12, 22));
    pintar(g, friso, e, topo + 41, lt, 2.5); pintar(g, pedra, e, topo + 39.5, lt, 1.5);
    if (k !== 2) [-13, 0, 13].forEach(d => { reta(tx + d, pe - 35, 9, 13); reta(tx + d, pe - 16, 9, 11); });
    else [-19, 19].forEach(d => reta(tx + d, pe - 35, 8, 13));
  });
  // Portal: arco abatido, bandeira de janelinhas em ponta e portão de ferro.
  arco(friso, cx, pe - 37, 38, 37); arco(pedra, cx, pe - 34, 32, 34); arco("#4a555c", cx, pe - 30, 25, 30);
  [-9, -4.5, 0, 4.5, 9].forEach(d => arco("#a9bcc6", cx + d, pe - 27 + Math.abs(d) * .25, 3.4, 6));
  pintar(g, pedra, cx - 13, pe - 20, 26, 2.5);
  pintar(g, "#2f2a26", cx - 6, pe - 17.5, 12, 17.5); // meio aberto
  [-12.5, 6].forEach(a => { pintar(g, "#8b929a", cx + a, pe - 17.5, 6.5, 17.5); for (let q = 1.5; q < 6; q += 2) pintar(g, "#555c64", cx + a + q, pe - 16, .7, 15); });
  [-22, 22].forEach(d => { pintar(g, "#2b2f33", cx + d - .5, pe - 25, 1, 6); caixa(g, cx + d - 3, pe - 34, 6, 9, 2, "#2b2f33"); pintar(g, "#ffe6a0", cx + d - 1.5, pe - 32, 3, 5); });
  [0, 1, 2, 3].forEach(n => pintar(g, n % 2 ? "#b9a398" : "#cbb7ab", cx - 20 - n * 4, pe - 1 + n * 2.5, 40 + n * 8, 2.5));
  g.font = "bold 10px sans-serif"; g.textAlign = "center";
  caixa(g, cx - 39, pe - 122, 78, 16, 4, "#2f7d4f"); g.fillStyle = "#fff"; g.fillText("MEDICINA USP", cx, pe - 110);
}

// Praças e o campo da Atlética: chão, não prédio.
function areaVerde(g, p, e) {
  const T = TILE, x = p.x * T + 3, y = p.y * T + 3, w = p.w * T - 6, h = p.h * T - 6;
  if (e.tipo === "porao") { // o terreno desce: atrás da Medicina o porão fica à mostra
    pintar(g, "#a98b66", x, y, w, h + 6); pintar(g, "#8fbf7d", x, y, w, 8);
    pintar(g, "#d9cdb0", x + 8, y + 12, w - 16, h - 12);
    for (let jx = x + 18; jx < x + w - 24; jx += 30) pintar(g, "#4f6474", jx, y + 30, 16, 9);
    g.font = "bold 10px sans-serif"; g.textAlign = "center";
    caixa(g, x + 8, y + 12, 34, 16, 4, "#54646d"); g.fillStyle = "#fff"; g.fillText("SVO", x + 25, y + 24);
    return;
  }
  if (e.tipo === "campo") {
    caixa(g, x, y, w, h, 8, "#4f9a5b");
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2; g.strokeRect(x + 10, y + 10, w - 20, h - 20);
    g.beginPath(); g.moveTo(x + w / 2, y + 10); g.lineTo(x + w / 2, y + h - 10); g.stroke();
    g.beginPath(); g.arc(x + w / 2, y + h / 2, 16, 0, Math.PI * 2); g.stroke();
  } else {
    caixa(g, x, y, w, h, 14, "#a9d69b");
    [[.2, .35], [.75, .3], [.35, .72], [.82, .72]].forEach(([a, b]) => arvore(g, x + w * a, y + h * b - 6));
  }
  g.font = "bold 10px sans-serif"; g.textAlign = "center";
  const lw = g.measureText(e.nome).width + 10;
  caixa(g, x + w / 2 - lw / 2, y + h - 22, lw, 16, 4, e.placa);
  g.fillStyle = "#fff"; g.fillText(e.nome, x + w / 2, y + h - 10);
}

const PISOS = { inrad: ["#eeeef2", "#e2e3ea"], icb: ["#e4f0e6", "#d7e8da"], fmusp: ["#e9d3ad", "#e1c89e"], hc: ["#eef5f8", "#e0edf3"], incor: ["#f7e9e6", "#f1ddd9"], hu: ["#f1f1e6", "#e6e8d8"], icesp: ["#f4eef0", "#eae1e4"], iot: ["#edf3ea", "#e0eadc"], ipq: ["#f0edf7", "#e5e0f0"], icr: ["#fdf4e0", "#f8ebce"] };

function pintar(g, cor, x, y, w, h) {
  g.fillStyle = cor; g.fillRect(x, y, w, h);
}

function bola(g, cor, x, y, r) {
  g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

// Entrada da estação Clínicas: a escada que leva à outra calçada.
function entradaMetro(g, x, y, nome) { // x, y: canto do vão da escada
  pintar(g, "#3a3f46", x, y + 2, 44, 20);
  for (let i = 0; i < 5; i++) { // degraus sumindo para dentro
    const v = 190 - i * 28;
    pintar(g, `rgb(${v},${v},${v + 6})`, x + 3 + i * 8, y + 5, 6, 14);
  }
  [y, y + 20].forEach(cy => { pintar(g, "#1f5fbf", x - 2, cy, 48, 3); for (let i = 0; i <= 48; i += 12) pintar(g, "#163f80", x - 2 + i, cy - 1, 2, 5); });
  pintar(g, "#1f5fbf", x + 43, y, 3, 23);
  // totem com o M
  pintar(g, "#8d949c", x + 52, y + 12, 3, 11);
  caixa(g, x + 44, y - 3, 19, 18, 4, "#1f5fbf");
  g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "bold 14px sans-serif"; g.fillText("M", x + 53.5, y + 11);
  if (!nome) return;
  caixa(g, x - 3, y - 14, 46, 11, 3, "#1f5fbf");
  g.fillStyle = "#fff"; g.font = "bold 8px sans-serif"; g.fillText("CLÍNICAS", x + 20, y - 5.5);
}

// Estacionamento na frente do ICB II, com as vagas e alguns carros.
function estacionamento(g, x, y, w, h) {
  caixa(g, x + 3, y + 3, w - 6, h - 6, 6, "#8f9499");
  for (let i = 0; i <= 8; i++) {
    const vx = x + 10 + i * (w - 20) / 8;
    pintar(g, "#fff", vx, y + 8, 2, 24); pintar(g, "#fff", vx, y + h - 30, 2, 22);
  }
  [[0, 0, "#c0392b"], [2, 0, "#f4f4f4"], [3, 0, "#2466c9"], [6, 0, "#3b3f46"], [1, 1, "#e8a817"], [5, 1, "#f4f4f4"], [7, 1, "#1f8a70"]].forEach(([i, fila, cor]) => {
    const cx = x + 14 + i * (w - 20) / 8, cy = fila ? y + h - 31 : y + 9;
    caixa(g, cx, cy, 18, 24, 5, cor);
    pintar(g, "#bfe3f7", cx + 3, cy + 5, 12, 5); pintar(g, "#bfe3f7", cx + 3, cy + 16, 12, 4);
  });
  caixa(g, x + w / 2 - 9, y + h / 2 - 8, 18, 16, 3, "#1f5fbf");
  g.fillStyle = "#fff"; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText("P", x + w / 2, y + h / 2 + 4);
}

function enfeitarCidade(g) {
  const T = TILE;
  const calcada = (x1, y1, x2, y2) => pintar(g, "#e6dcc3", x1 * T + 6, y1 * T + 6, (x2 - x1 + 1) * T - 12, (y2 - y1 + 1) * T - 12);
  const avenida = () => {
    const topo = RUA[lugar][0] * T;
    pintar(g, "#6f7478", T, topo, 15 * T, 2 * T);
    for (let x = 1; x < 16; x++) pintar(g, "#f2e7a8", x * T + 8, topo + T - 2, 22, 4);
  };
  const faixaDePedestre = x => { for (let i = 0; i < 4; i++) pintar(g, "#fff", x * T + 5 + i * 9, RUA[lugar][0] * T + 4, 5, 2 * T - 8); };
  const nome = (t, x, y) => { g.fillStyle = "#fff"; g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText(t, x * T, y * T); };
  const placaRua = (t, x, y, w) => { caixa(g, x * T, y * T, w, 22, 5, "#1f5fbf"); nome(t, x + w / 2 / T, y + 15 / T); };
  if (lugar !== "pinheiros") {
    calcada(1, 5, 15, 5); calcada(1, 8, 15, 8);
    const pas = PASSAGENS[lugar];
    [5, 8].forEach(y => pintar(g, "#e6dcc3", pas.x * T, y * T + 6, T, T - 12));
    avenida(); faixaDePedestre(lugar === "butanta" ? 8 : 4);
    nome("AV. PROF. LINEU PRESTES", lugar === "butanta" ? 3.6 : 9, 6.6);
    if (lugar === "butanta") estacionamento(g, 6 * T, 3 * T, 6 * T, 2 * T);
    if (lugar === "butanta") { placaRua("← HU", .3, 8.4, 56); placaRua("CLÍNICAS →", 12.6, 8.4, 90); }
    else placaRua("ICB II →", 14.1, 4.2, 70);
  } else {
    [1, 5, 8, 10, 15, 18].forEach(y => calcada(1, y, 15, y));
    calcada(11, 1, 11, 5); calcada(12, 8, 12, 15); calcada(3, 4, 3, 8); calcada(13, 4, 13, 8); calcada(4, 8, 4, 15);
    // A Dr. Arnaldo fica no alto: dali pra trás o terreno vai descendo.
    for (let y = 1; y < 15; y++) pintar(g, `rgba(70,60,30,${((15 - y) * .012).toFixed(3)})`, T, y * T, 15 * T, T);
    [[5, 12], [10, 12]].forEach(([y, x]) => {
      for (let i = 0; i < 5; i++) { pintar(g, "#b9ad92", x * T + 6, y * T + 3 + i * 8, T - 12, 3); pintar(g, "#f1e9d5", x * T + 6, y * T + 6 + i * 8, T - 12, 3); }
    });
    // Cada patamar acaba numa beirada com guarda-corpo; o de trás fica na sombra, lá embaixo.
    [5, 8, 13].forEach(n => {
      const y = n * T, sombraBaixo = g.createLinearGradient(0, y - 26, 0, y);
      sombraBaixo.addColorStop(0, "rgba(40,35,20,0)"); sombraBaixo.addColorStop(1, "rgba(40,35,20,.34)");
      g.fillStyle = sombraBaixo; g.fillRect(T, y - 26, 15 * T, 26);
      pintar(g, "#c9b48c", T, y, 15 * T, 5); pintar(g, "#f6ecd2", T, y, 15 * T, 2);
      for (let px = T + 4; px < 16 * T; px += 14) pintar(g, "#6f6a5c", px, y - 6, 2, 8);
      pintar(g, "#8a8475", T, y - 7, 15 * T, 2);
    });
    // Rua entre a Enfermagem e o InRad.
    pintar(g, "#83888c", 10 * T + 5, 5 * T, T - 10, 4 * T);
    // R. Teodoro Sampaio subindo em diagonal do metrô até o lado do ICr.
    g.strokeStyle = "#83888c"; g.lineWidth = 28; g.beginPath(); g.moveTo(14.3 * T, 16 * T); g.lineTo(16 * T, 9 * T); g.stroke();
    [[9, "R. DR. ENÉAS CARVALHO DE AGUIAR", 8], [4, "R. DR. OVÍDIO PIRES DE CAMPOS", 8]].forEach(([y, t, x]) => {
      pintar(g, "#83888c", T, y * T + 4, 15 * T, T - 8);
      for (let i = 1; i < 16; i++) pintar(g, "#f2e7a8", i * T + 10, (y + .5) * T - 1, 18, 3);
      nome(t, x, y + .4);
    });
    avenida(); // sem faixa: atravessa-se pelo metrô
    for (let x = T + 6; x < 16 * T; x += 16) pintar(g, "#c9ced2", x, 17 * T - 6, 3, 10);
    pintar(g, "#c9ced2", T, 17 * T - 6, 15 * T, 3);
    nome("⬆ descida", 13, 14.1); nome("AV. DR. ARNALDO", 3.2, 16.7);
    g.save(); g.translate(15.5 * T, 11 * T); g.rotate(-Math.atan2(7, 1.7)); nome("R. TEODORO SAMPAIO", 0, .1); g.restore();
    METRO.forEach((p, i) => entradaMetro(g, p.x * T - 6, p.y * T + (i ? 17 : -15), !i));
    pintar(g, "#cfc8b8", T, 19 * T + 3, 15 * T, T - 6); // muro e túmulos do Araçá
    for (let x = 1; x < 16; x++) { pintar(g, "#b7ad98", x * T + 16, 19 * T + 6, 8, T - 14); pintar(g, "#8b836f", x * T + 13, 19 * T + 12, 14, 3); }
    pintar(g, "rgba(207,200,184,.95)", 5.8 * T, 19 * T + 10, 5.4 * T, 20);
    g.fillStyle = "#3d392f"; g.font = "bold 13px sans-serif"; g.fillText("CEMITÉRIO DO ARAÇÁ", 8.5 * T, 19 * T + 25);
  }
  // Ondas no rio.
  g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2;
  [1.6, 3.2, 4.4, 8.2, 9.3].forEach((y, i) => {
    if (!RIO[lugar].length) return;
    const x = (RIO[lugar][0] + (i % 2 ? 1.1 : .3)) * T;
    g.beginPath(); g.arc(x, y * T, 6, 0, Math.PI); g.arc(x + 12, y * T, 6, Math.PI, 0, true); g.stroke();
  });
  const flores = { butanta: [[5.4, 4.3], [12.4, 9.4], [7.4, 10.3]], huRua: [[9.6, 1.6], [7.4, 9.3], [11.4, 11.3]], pinheiros: [[2.4, 2.2], [11.4, 2.6], [12.4, 12.4], [6.4, 11.4]] }[lugar];
  flores.forEach(([x, y], i) => {
    const cor = ["#e8708a", "#f2c14e", "#ffffff"][i % 3];
    [[0, 0], [9, 5], [-7, 7]].forEach(([dx, dy]) => { bola(g, cor, x * T + dx, y * T + dy, 3.5); bola(g, "#8a5a3b", x * T + dx, y * T + dy, 1.2); });
  });
  }
