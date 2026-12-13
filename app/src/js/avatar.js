/* Boneco do jogador (mapa e ranking) e modo noturno. */
const AVATAR_KEY = "uc3-avatar";
// A ordem aqui é a ordem em que o boneco é gravado: opção nova entra no fim.
const AVATAR_OPCOES = [
  ["pele", "Cor de pele", ["#c98e68", "#f6d3bd", "#e8b48f", "#a86b48", "#7d4a30", "#543020"], true],
  ["cabelo", "Tipo de cabelo", ["Liso", "Ondulado", "Cacheado", "Black power", "Careca", "Raspado", "Topete", "Trancinhas"]],
  ["corCabelo", "Cor do cabelo", ["#4a2f22", "#141014", "#8a5a2b", "#e0b34a", "#b5452a", "#b9bcc2", "#d9559c", "#3a6fd8"], true],
  ["camisa", "Cor da blusa ou do scrub", ["#1f8a70", "#2466c9", "#c0392b", "#7a4fc4", "#e8590c", "#e05a9b", "#26262e"], true],
  ["calca", "Calça", ["#3d4f6b", "#26262e", "#7b5a3c", "#2f6b4f", "#8e2f4f", "#8f98a5", "#1f8a70", "#2466c9"], true],
  ["tenis", "Cor do calçado", ["#26262e", "#f4f4f4", "#c0392b", "#2466c9", "#e05a9b", "#3fae6a", "#f4c542", "#7a4fc4"], true],
  ["chapeu", "Na cabeça", ["Nada", "Touca cirúrgica", "Boné", "Gorro", "Capelo"]],
  ["oculos", "Formato dos óculos", ["Nenhum", "Redondo", "Quadrado", "Arredondado", "Gatinho", "Aviador"]],
  ["adesivo", "Bóton", ["Nenhum", "Coração", "Estrela", "Flor", "Arco-íris", "Pulmões", "Lua", "Patinha", "ECG", "Carinha", "Bisturi", "Tesoura cirúrgica", "Cruz", "Pílula", "Seringa", "Cérebro", "DNA", "Curativo", "Gota de sangue"]],
  ["esteto", "Estetoscópio", ["#4a5563", "#2466c9", "#d6457f", "#8e2f4f", ""], true],
  ["tamanho", "Tamanho do cabelo", ["Curto", "Médio", "Longo"]],
  ["penteado", "Penteado", ["Solto", "Coque", "Rabo de cavalo", "Trança", "Duas tranças", "Dois coques", "Meio preso"]],
  ["roupa", "Roupa", ["Jaleco", "Scrub"]],
  ["calcado", "Calçado", ["Tênis", "Crocs", "Sapato social"]],
  ["cracha", "Crachá no bolso", ["", "#2466c9", "#1f8a70", "#c0392b", "#d6457f"], true],
  ["mascara", "Máscara", ["Nenhuma", "No rosto", "No queixo"]],
  ["luvas", "Luvas", ["Nenhuma", "Azuis", "Roxas"]],
  // brinco saiu do editor (NR-32); a posição fica para os bonecos já gravados
  ["brinco", "Brinco", ["Nenhum", "Argola", "Pontinho"]],
  ["olhos", "Cor dos olhos", ["#4a2c17", "#171210", "#a5691f", "#2f8f4e", "#2f7ee0", "#7d8a96"], true],
  ["armacao", "Tamanho dos óculos", ["Médio", "Pequeno", "Grande"]],
  ["corOculos", "Cor dos óculos", ["#111116", "#c78a0e", "#1f63d6", "#c0392b", "#d6457f", "#1f8a70", "#7a4fc4", "#8a5a2b", "#b9c6d1", "#f4f4f4"], true],
  ["barba", "Barba e bigode", ["Nenhum", "Por fazer", "Bigode", "Cavanhaque", "Barba cheia"]],
  ["sardas", "Sardas", ["Sem", "Com"]],
  ["batom", "Batom", ["", "#c2324d", "#e0548c", "#7d2e4a", "#e8734a"], true],
  ["corpo", "Corpo", ["Médio", "Fino", "Largo"]],
  ["expressao", "Expressão", ["Sorriso", "Sorrisão", "Foco", "Confiança", "Piscadinha", "Surpresa"]],
  ["cilios", "Cílios", ["Discretos", "Marcados"]],
  ["lente", "Lente (escura para quem tem fotossensibilidade)", ["", "#23232b", "#6b4226", "#1f3f7a", "#245c45", "#8e2f6b"], true],
  ["mao", "Na mão", ["Nada", "Diapasão", "Oxímetro", "Cilindro de O₂", "Bisturi", "Martelo de reflexo", "Prancheta", "Seringa", "Café", "Otoscópio"]],
  ["pins", "Pins do Crocs", ["Sem", "Coração", "Estrela", "Flor", "Arco-íris", "Pulmões", "Lua", "Patinha", "Carinha", "Misturados", "Onda do coração", "Bisturi", "Tesoura cirúrgica", "Cruz", "Pílula", "Seringa", "Cérebro", "DNA", "Curativo", "Gota de sangue"]],
];
const SECOES = [
  ["Rosto", ["pele", "expressao", "olhos", "cilios", "sardas", "batom", "barba", "corpo"]],
  ["Cabelo", ["cabelo", "tamanho", "penteado", "corCabelo"]],
  ["Óculos", ["oculos", "armacao", "corOculos", "lente"]],
  ["Roupa", ["roupa", "camisa", "calca", "calcado", "tenis", "pins"]],
  ["Adereços", ["mao", "esteto", "cracha", "chapeu", "mascara", "luvas", "adesivo"]],
];

/* Desenho liso (vetorial) numa caixa de 48 x 72; chapéus e black power passam um
   pouco acima. Rosto discreto, para os bonecos não ficarem infantis. */
const TRACO = "#2a2320";

function tom(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map(b => Math.min(255, Math.round(((n >> b) & 255) * f + (f > 1 ? 18 : 0)))).join(",")})`;
}

// Preenche e contorna o caminho descrito em f.
function forma(g, cor, f, traco, grossura = .9) {
  if (traco === undefined) traco = /^#[0-9a-f]{6}$/i.test(cor) ? tom(cor, .52) : TRACO;
  g.beginPath(); f();
  if (cor) { g.fillStyle = cor; g.fill(); }
  if (traco) { g.strokeStyle = traco; g.lineWidth = grossura; g.stroke(); }
}
const circulo = (g, cor, x, y, r, traco, grossura) => forma(g, cor, () => g.arc(x, y, r, 0, 7), traco, grossura);
const oval = (g, cor, x, y, rx, ry, traco) => forma(g, cor, () => g.ellipse(x, y, rx, ry, 0, 0, 7), traco);
const bloco = (g, cor, x, y, w, h, r, traco) => forma(g, cor, () => g.roundRect(x, y, w, h, r), traco);
const risco = (g, cor, grossura, f) => forma(g, null, f, cor, grossura);

// Volume crespo: contorno de muitos gomos pequenos e textura de voltinhas por dentro.
function crespo(g, cor, cx, cy, rx, ry) {
  const gomos = 40;
  forma(g, cor, () => {
    for (let i = 0; i <= gomos; i++) {
      const t = i / gomos * Math.PI * 2, m = (i - .5) / gomos * Math.PI * 2;
      const px = cx + rx * Math.cos(t), py = cy + ry * Math.sin(t);
      if (!i) g.moveTo(px, py);
      else g.quadraticCurveTo(cx + (rx + 2) * Math.cos(m), cy + (ry + 2) * Math.sin(m), px, py);
    }
    g.closePath();
  });
  for (let i = 0; i < 70; i++) {
    const t = i * 2.39996, r = Math.sqrt((i + .5) / 70) * .9;
    const px = cx + rx * r * Math.cos(t), py = cy + ry * r * Math.sin(t);
    risco(g, tom(cor.startsWith("#") ? cor : "#2a1c14", 1.25), .55, () => g.arc(px, py, 1.1, t, t + 4));
  }
}

// Preenchimento de cabelo: mais claro em cima, mais escuro nas pontas, com contorno.
function pelagem(g, cor, caminho, y1 = 4, y2 = 46) {
  const luz = g.createLinearGradient(0, y1, 0, y2);
  luz.addColorStop(0, tom(cor, 1.16)); luz.addColorStop(.45, cor); luz.addColorStop(1, tom(cor, .78));
  forma(g, luz, caminho, tom(cor, .45), .9);
}
// Fios: riscos curvos finos, claros ou escuros, cada um [x1, y1, cx, cy, x2, y2].
function fios(g, cor, f, lista, grossura = .7) {
  lista.forEach(([x1, y1, cx, cy, x2, y2]) => risco(g, tom(cor, f), grossura, () => { g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); }));
}
// Cacho: mecha redonda com uma espiral de luz dentro.
function cacho(g, cor, x, y, r) {
  pelagem(g, cor, () => g.arc(x, y, r, 0, 7), y - r, y + r);
  risco(g, tom(cor, 1.4), .75, () => g.arc(x, y, r * .62, 3.3, 5.6));
  risco(g, tom(cor, .6), .65, () => g.arc(x + r * .1, y + r * .12, r * .34, .2, 4.2));
}

// Trança: gomos que alternam de lado, com um elástico e a pontinha.
function tranca(g, cor, x, y1, y2, r = 2.8) {
  const n = Math.max(2, Math.round((y2 - y1) / (r * 1.25))), passo = (y2 - y1) / n;
  for (let i = 0; i < n; i++) {
    const y = y1 + passo * (i + .5), l = i % 2 ? 1 : -1, k = 1 - i / n * .3;
    forma(g, i % 2 ? cor : tom(cor, 1.14), () => g.ellipse(x + l * .5, y, r * k, passo * .8, l * .55, 0, 7), tom(cor, .45), .7);
  }
  bloco(g, "#e8590c", x - 1.6, y2 - .4, 3.2, 1.6, .7);
  forma(g, cor, () => { g.moveTo(x - 1.3, y2 + 1.2); g.quadraticCurveTo(x, y2 + 5.5, x + 1.3, y2 + 1.2); g.closePath(); }, tom(cor, .45), .6);
}

// Parte do cabelo que fica atrás da cabeça.
function cabeloAtras(g, a, cor) {
  const { cabelo: tipo, tamanho: tam, penteado: pen } = a;
  if (tipo === 4 || tipo === 5) return;
  const comprimento = [34, 43, 52][tam];
  if (pen === 3 || pen === 4) {
    const fimT = Math.max(comprimento, 40);
    (pen === 3 ? [39.5] : [8.5, 39.5]).forEach(x => tranca(g, cor, x, 23, fimT));
    return;
  }
  if (pen === 5) {
    [11.5, 36.5].forEach(x => {
      if (tipo === 3) crespo(g, cor, x, 5, 6.5, 6); else cacho(g, cor, x, 6, [4.5, 5.5, 6.5][tam]);
    });
    return;
  }
  if (tipo === 7 && (pen === 0 || pen === 6)) {
    if (pen === 6) cacho(g, cor, 24, 2, 5);
    for (let i = 0; i < 9; i++) {
      const x = 7 + i * 4.25, fimT = comprimento - 3 - (i > 1 && i < 7 ? 3 : 0) + (i % 2) * 2;
      if (i < 3 || i > 5) tranca(g, cor, x, 14 + (i > 1 && i < 7 ? 0 : 4), Math.max(fimT, 27), 1.9);
    }
    return;
  }
  if (tipo === 3) {
    if (pen === 6) crespo(g, cor, 24, -2, 7, 6);
    const [rx, ry, cy] = [[17, 14, 15], [20, 17, 15], [22, 19, 17]][tam];
    if (pen === 1) crespo(g, cor, 24, -3, 8, 7);
    if (pen === 2) crespo(g, cor, 40, 12, 7, 9);
    if (pen === 0 || pen === 6) crespo(g, cor, 24, cy, rx, ry);
    return;
  }
  if (pen === 1) {
    const r = [5, 6.5, 8][tam];
    pelagem(g, cor, () => g.arc(24, 2, r, 0, 7), 2 - r, 2 + r);
    [.75, .45].forEach(k => risco(g, tom(cor, 1.35), .7, () => g.arc(24, 2.5, r * k, 3.4, 6)));
    return;
  }
  if (pen === 6) { // meio preso: um coquinho em cima e o resto solto
    pelagem(g, cor, () => g.arc(24, 2.5, 4.5, 0, 7), -2, 7);
    bloco(g, "#e8590c", 21, 5.2, 6, 2, .9);
  }
  const fim = comprimento;
  if (pen === 2) {
    pelagem(g, cor, () => { g.moveTo(33, 10); g.bezierCurveTo(48, 8, 47, fim - 18, 44, fim); g.quadraticCurveTo(42, fim - 2, 41, fim + 2); g.quadraticCurveTo(39, fim - 2, 37, fim); g.quadraticCurveTo(41, fim - 13, 35, 22); g.closePath(); }, 8, fim);
    fios(g, cor, 1.35, [[37, 13, 43, 20, 42, fim - 7], [36, 17, 40, 26, 39.5, fim - 4]]);
    bloco(g, "#e8590c", 34.5, 10.5, 3, 6, 1.4);
    return;
  }
  if (tam === 0 && tipo !== 2) return;
  if (tipo === 2) {
    const lista = [];
    for (let cy = 20; cy <= fim - 4; cy += 6) lista.push([8.5 + (cy % 4) * .4, cy, 5], [39.5 - (cy % 4) * .4, cy, 5]);
    for (let cy = 24; cy <= fim - 6; cy += 7) lista.push([13, cy, 4.5], [35, cy, 4.5]);
    lista.forEach(([x, y, r]) => cacho(g, cor, x, y, r));
    return;
  }
  const onda = tipo === 1 ? 4 : 0;
  pelagem(g, cor, () => {
    g.moveTo(10.5, 18);
    g.bezierCurveTo(8.5 - onda, 29, 9 + onda, fim - 11, 7.5 - onda / 3, fim - 2);
    g.quadraticCurveTo(9, fim + 3, 12.5, fim - .5); g.quadraticCurveTo(15, fim + 3, 19, fim - 3);
    g.lineTo(29, fim - 3);
    g.quadraticCurveTo(33, fim + 3, 35.5, fim - .5); g.quadraticCurveTo(39, fim + 3, 40.5 + onda / 3, fim - 2);
    g.bezierCurveTo(39 - onda, fim - 11, 39.5 + onda, 29, 37.5, 18);
    g.closePath();
  }, 10, fim);
  fios(g, cor, 1.35, [[10.5, 26, 10 - onda, fim - 14, 10.5, fim - 4], [37.5, 26, 38 + onda, fim - 14, 37.5, fim - 4]]);
  fios(g, cor, .65, [[13.5, 30, 13 + onda, fim - 10, 14.5, fim - 3], [34.5, 30, 35 - onda, fim - 10, 33.5, fim - 3]]);
}

// Topo e franja, por cima da testa.
function cabeloFrente(g, a, cor) {
  const tipo = a.cabelo;
  if (tipo === 4) { risco(g, "rgba(255,255,255,.4)", 1.6, () => g.arc(24, 21, 11, 3.9, 4.5)); return; }
  if (tipo === 3) {
    // linha do cabelo redonda, emendando no volume de trás
    forma(g, cor, () => {
      g.moveTo(10.6, 22); g.bezierCurveTo(8, 1, 40, 1, 37.4, 22);
      g.bezierCurveTo(36, 13.5, 31, 12, 24, 12); g.bezierCurveTo(17, 12, 12, 13.5, 10.6, 22);
    }, null);
    for (let i = 0; i < 16; i++) {
      const x = 13 + (i % 8) * 3.1 + (i > 7 ? 1.4 : 0), y = (i > 7 ? 10 : 7) - Math.sin((i % 8) / 7 * Math.PI) * 2.6;
      risco(g, tom(cor, 1.35), .55, () => g.arc(x, y, 1.1, i, i + 4));
    }
    return;
  }
  if (tipo === 5) { // raspado: só a sombra dos fios na cabeça
    const rala = () => { g.moveTo(10.9, 20); g.bezierCurveTo(10.9, 3.6, 37.1, 3.6, 37.1, 20); g.bezierCurveTo(34, 12.5, 30, 11.5, 24, 11.5); g.bezierCurveTo(18, 11.5, 14, 12.5, 10.9, 20); };
    g.save(); g.globalAlpha = .55; forma(g, cor, rala, null); g.restore();
    for (let i = 0; i < 60; i++) {
      const x = 12 + (i * 7.3) % 24, y = 9 + (i * 3.7) % 7;
      if ((x - 24) ** 2 / 169 + (y - 17) ** 2 / 81 < 1) circulo(g, tom(cor, .8), x, y, .35, null);
    }
    return;
  }
  if (tipo === 6) { // topete
    pelagem(g, cor, () => { g.moveTo(10.5, 23); g.bezierCurveTo(9, 13, 11, 8, 15, 6); g.bezierCurveTo(17, -3, 31, -4, 36, 3); g.bezierCurveTo(33, 3, 32, 4, 32.5, 5.5); g.bezierCurveTo(38, 8, 39, 14, 37.5, 23); g.quadraticCurveTo(36, 15, 32, 13); g.bezierCurveTo(26, 15.5, 17, 15, 14, 13.5); g.quadraticCurveTo(11.5, 17, 10.5, 23); g.closePath(); }, -2, 22);
    fios(g, cor, 1.4, [[15, 11, 18, 0, 31, .5], [18, 12, 22, 3, 33, 3], [23, 12.5, 27, 7, 33, 7]], .9);
    fios(g, cor, .62, [[13, 13, 14, 7, 20, 3], [21, 13, 25, 9.5, 31, 10]]);
    return;
  }
  if (tipo === 7) { // trancinhas: raiz dividida em fileiras
    pelagem(g, cor, () => { g.moveTo(10.5, 22); g.bezierCurveTo(8, 1, 40, 1, 37.5, 22); g.bezierCurveTo(35, 12, 30, 11.5, 24, 11.5); g.bezierCurveTo(18, 11.5, 13, 12, 10.5, 22); }, 3, 20);
    for (let x = 14; x <= 34; x += 3.3) risco(g, tom(cor, 1.55), .6, () => { g.moveTo(x, 12.2); g.quadraticCurveTo(24 + (x - 24) * 1.05, 8.5, 24 + (x - 24) * .55, 7.6); });
    return;
  }
  if (tipo === 2) {
    pelagem(g, cor, () => { g.moveTo(10.5, 22); g.bezierCurveTo(8, 2, 40, 2, 37.5, 22); g.bezierCurveTo(34, 12, 14, 12, 10.5, 22); }, 4, 20);
    [[12, 17, 4], [14.5, 11.5, 4.6], [20, 8.5, 5], [26.5, 8, 5], [32.5, 10, 4.8], [36, 16, 4.2], [18, 13.5, 3.4], [25, 12.5, 3.6], [31, 13.8, 3.2]].forEach(([x, y, r]) => cacho(g, cor, x, y, r));
    return;
  }
  // liso: risca de lado e franja varrida; ondulado: duas ondas na testa
  pelagem(g, cor, () => {
    g.moveTo(10.3, 25); g.bezierCurveTo(6.5, 9, 14, 2.5, 25, 3.5); g.bezierCurveTo(36, 3, 42, 11, 37.7, 25);
    g.quadraticCurveTo(36.8, 19, 34.8, 17); g.quadraticCurveTo(34.6, 14.5, 32.5, 11.5);
    if (tipo === 1) { g.bezierCurveTo(33, 18, 27, 19.5, 24.5, 14.5); g.bezierCurveTo(23, 19.5, 17, 20, 15.5, 15.5); g.quadraticCurveTo(14.5, 17.5, 12.5, 18); }
    else { g.bezierCurveTo(29, 17.5, 20, 18.5, 13.5, 17.5); }
    g.quadraticCurveTo(11.5, 19.5, 10.3, 25); g.closePath();
  }, 3, 24);
  fios(g, cor, 1.4, [[31, 6, 22, 7, 14, 14.5], [32, 8.5, 26, 12, 19, 15], [33.5, 7, 37.5, 11, 37, 17]]);
  fios(g, cor, .62, [[31.5, 10.5, 27, 14.5, 22, 16], [31, 5.5, 19, 4.5, 12, 14], [34, 10, 35.5, 13, 35.8, 17]]);
  risco(g, tom(cor, 1.55), 1.4, () => { g.moveTo(17.5, 8.2); g.quadraticCurveTo(22, 5.8, 27.5, 6.2); });
}

function chapeu(g, tipo) {
  const domo = (cor, baixo) => forma(g, cor, () => { g.moveTo(9.5, baixo); g.bezierCurveTo(8, -3, 40, -3, 38.5, baixo); g.quadraticCurveTo(24, baixo - 5, 9.5, baixo); });
  if (tipo === 1) {
    domo("#2fb5a8", 17);
    [[17, 7], [24, 4], [31, 8], [21, 10], [28, 11]].forEach(([x, y]) => circulo(g, "#d8f5f1", x, y, .9, null));
  }
  if (tipo === 2) {
    domo("#d33c34", 16);
    forma(g, "#8f231e", () => { g.moveTo(24, 12); g.quadraticCurveTo(44, 8, 46, 16); g.quadraticCurveTo(36, 16, 26, 16); g.closePath(); });
    circulo(g, "#8f231e", 24, 2, 1.8);
  }
  if (tipo === 3) {
    domo("#7a4fc4", 16);
    bloco(g, "#f4c542", 9, 12, 30, 5.5, 2.5);
    circulo(g, "#f4c542", 24, -1, 4);
  }
  if (tipo === 4) {
    bloco(g, "#23232b", 14, 7, 20, 9, 3);
    forma(g, "#31313d", () => { g.moveTo(4, 7); g.lineTo(24, -1); g.lineTo(44, 7); g.lineTo(24, 13); g.closePath(); });
    risco(g, "#f4c542", 1.5, () => { g.moveTo(24, 6); g.lineTo(40, 9); g.lineTo(40, 19); });
    circulo(g, "#f4c542", 40, 20, 2.2);
  }
}

function oculos(g, tipo, tamanho, aro, escura) {
  if (!tipo) return;
  const e = [1, .82, 1.2][tamanho], w = 4.6 * e, h = 3.6 * e, lente = escura || "rgba(190,225,255,.22)";
  [18.5, 29.5].forEach((x, i) => {
    const lado = i ? 1 : -1;
    if (tipo === 1) oval(g, lente, x, 23.8, w, w * .9, aro);
    else if (tipo === 2) forma(g, lente, () => g.roundRect(x - w, 23.8 - h, w * 2, h * 2, 1.6), aro, 1.3);
    else if (tipo === 3) {
      forma(g, lente, () => g.roundRect(x - w, 23.8 - h, w * 2, h * 2, [1.5, 1.5, 4, 4]), aro, 1.3);
    } else if (tipo === 4) {
      forma(g, lente, () => { g.moveTo(x - lado * w, 22); g.quadraticCurveTo(x, 20, x + lado * (w + 1.8), 19.6); g.quadraticCurveTo(x + lado * w, 28, x, 23.8 + h); g.quadraticCurveTo(x - lado * w, 26.5, x - lado * w, 22); }, aro, 1.3);
    } else {
      forma(g, lente, () => { g.moveTo(x - w, 21); g.lineTo(x + w, 21); g.bezierCurveTo(x + w + .5, 25, x + w * .5, 23.8 + h + 1, x, 23.8 + h + .6); g.bezierCurveTo(x - w * .8, 23.8 + h, x - w - .5, 25, x - w, 21); }, aro, 1);
    }
  });
  if (escura) [18.5, 29.5].forEach(x => risco(g, "rgba(255,255,255,.6)", .9, () => { g.moveTo(x - w * .55, 23.4); g.lineTo(x - w * .1, 21.9); }));
  risco(g, aro, 1.2, () => { g.moveTo(29.5 - w, 23); g.quadraticCurveTo(24, 21.6, 18.5 + w, 23); });
  risco(g, aro, 1.1, () => { g.moveTo(18.5 - w, 22.8); g.lineTo(10.8, 22); g.moveTo(29.5 + w, 22.8); g.lineTo(37.2, 22); });
}

// Bóton redondo preso no jaleco: aro colorido, fundo claro e um desenho no meio.
function adesivo(g, tipo, x = 14.9, y = 43.6, k = .76) {
  if (!tipo) return;
  const aro = ["", "#e0413a", "#e8a817", "#d6457f", "#2f7ee0", "#e8737a", "#7a4fc4", "#8a5a2b", "#1f8a70", "#e8590c",
    "#2f8f9e", "#2f7a5a", "#c0392b", "#e8590c", "#4a7fc4", "#c2648a", "#3f4fc4", "#b98452", "#a8243a"][tipo];
  const coracao = (cor, k) => forma(g, cor, () => { g.moveTo(0, 2.3 * k); g.bezierCurveTo(-3.8 * k, -.2 * k, -2.2 * k, -3.2 * k, 0, -1.2 * k); g.bezierCurveTo(2.2 * k, -3.2 * k, 3.8 * k, -.2 * k, 0, 2.3 * k); }, null);
  g.save(); g.translate(x, y); g.scale(k, k);
  circulo(g, "rgba(40,30,20,.18)", .35, .6, 4.4, null);
  circulo(g, aro, 0, 0, 4.4, tom(aro, .55), .6);
  circulo(g, tipo === 6 ? "#2c2a55" : "#fffdf6", 0, 0, 3.5, null);
  if (tipo === 1) coracao("#e0413a", 1);
  if (tipo === 2) forma(g, "#f4c542", () => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.35 : 2.9, t = i * Math.PI / 5 - Math.PI / 2; g.lineTo(r * Math.cos(t), r * Math.sin(t) + .15); } g.closePath(); }, "#b9861a", .4);
  if (tipo === 3) {
    for (let i = 0; i < 5; i++) circulo(g, "#ee6fae", 1.6 * Math.cos(i * 1.257 - 1.57), 1.6 * Math.sin(i * 1.257 - 1.57), 1.25, null);
    circulo(g, "#f4c542", 0, 0, 1.05, null);
  }
  if (tipo === 4) ["#e0413a", "#f08a24", "#f4c542", "#3fae6a", "#2f7ee0", "#8e62d9"].forEach((c, i) => risco(g, c, .52, () => g.arc(0, 1.4, 2.9 - i * .45, Math.PI, 0)));
  if (tipo === 5) { // pulmões
    [-1, 1].forEach(l => forma(g, "#e8737a", () => { g.moveTo(l * .5, -1.3); g.bezierCurveTo(l * 2.6, -2, l * 3, 1, l * 2.6, 2.1); g.quadraticCurveTo(l * 1.5, 2.6, l * .5, 1.5); g.closePath(); }, "#a8424c", .35));
    risco(g, "#a8424c", .55, () => { g.moveTo(0, -2.7); g.lineTo(0, -.6); g.lineTo(-.9, .3); g.moveTo(0, -.6); g.lineTo(.9, .3); });
  }
  if (tipo === 6) { // lua e estrelas
    circulo(g, "#f7dd72", -.3, .2, 2.1, null); circulo(g, "#2c2a55", .7, -.5, 1.8, null);
    [[1.8, .9], [1.2, -2], [-1.9, -1.9]].forEach(([x, y]) => circulo(g, "#ffffff", x, y, .35, null));
  }
  if (tipo === 7) { // patinha
    oval(g, "#8a5a2b", 0, .9, 1.55, 1.25, null);
    [[-2, -.5], [-.75, -1.8], [.75, -1.8], [2, -.5]].forEach(([x, y]) => circulo(g, "#8a5a2b", x, y, .7, null));
  }
  if (tipo === 8) risco(g, "#1f8a70", .65, () => { g.moveTo(-3, .3); g.lineTo(-1.5, .3); g.lineTo(-.7, -1.9); g.lineTo(.4, 2); g.lineTo(1.2, .3); g.lineTo(3, .3); });
  if (tipo === 9) { // carinha
    circulo(g, "#f4c542", 0, 0, 2.8, null);
    [-1, 1].forEach(x => circulo(g, "#3a2a10", x, -.8, .42, null));
    risco(g, "#3a2a10", .5, () => g.arc(0, .1, 1.5, .4, 2.75));
  }
  const linha = (cor, l, f) => risco(g, cor, l, f);
  if (tipo === 10) { // bisturi
    linha("#56626e", 1.3, () => { g.moveTo(-2.2, 2.2); g.lineTo(.2, -.2); });
    forma(g, "#cfd8e0", () => { g.moveTo(-.4, -.4); g.lineTo(2.9, -2.9); g.quadraticCurveTo(2.5, -.1, .4, .5); g.closePath(); }, "#56626e", .35);
  }
  if (tipo === 11) { // tesoura cirúrgica
    linha("#56626e", .7, () => { g.moveTo(-1.3, 1.2); g.lineTo(1.7, -2.8); g.moveTo(1.3, 1.2); g.lineTo(-1.7, -2.8); });
    [-1.55, 1.55].forEach(x => linha("#2f7a5a", .65, () => g.arc(x, 1.9, .95, 0, 7)));
    circulo(g, "#56626e", 0, -.55, .4, null);
  }
  if (tipo === 12) { bloco(g, "#e0413a", -.95, -2.7, 1.9, 5.4, .3, null); bloco(g, "#e0413a", -2.7, -.95, 5.4, 1.9, .3, null); }
  if (tipo === 13) { // pílula
    g.save(); g.rotate(-.7);
    bloco(g, "#ffffff", -2.9, -1.25, 5.8, 2.5, 1.25, null);
    forma(g, "#e8590c", () => g.roundRect(-2.9, -1.25, 2.9, 2.5, [1.25, 0, 0, 1.25]), null);
    bloco(g, null, -2.9, -1.25, 5.8, 2.5, 1.25, "#8a4a1a");
    g.restore();
  }
  if (tipo === 14) { // seringa
    g.save(); g.rotate(.75);
    linha("#56626e", .35, () => { g.moveTo(0, -2.2); g.lineTo(0, -3.3); });
    bloco(g, "#eaf7ff", -.95, -2.2, 1.9, 3.8, .3, "#2a4a70");
    bloco(g, "#4a9be8", -.65, -.4, 1.3, 1.8, .1, null);
    linha("#2a4a70", .55, () => { g.moveTo(-1.4, 1.7); g.lineTo(1.4, 1.7); g.moveTo(0, 1.7); g.lineTo(0, 2.8); g.moveTo(-.9, 2.9); g.lineTo(.9, 2.9); });
    g.restore();
  }
  if (tipo === 15) { // cérebro
    [[-1.4, -.9], [0, -1.5], [1.4, -.9], [-1.7, .5], [1.7, .5], [-.6, .9], [.7, .9]].forEach(([x, y]) => circulo(g, "#ee8fb0", x, y, 1.15, null));
    linha("#a8446a", .35, () => { g.moveTo(0, -2.5); g.quadraticCurveTo(-.6, -.6, .2, .3); g.quadraticCurveTo(.5, 1.2, 0, 2); g.moveTo(-2.3, -.1); g.quadraticCurveTo(-1.2, -.6, -.9, .5); g.moveTo(2.3, -.1); g.quadraticCurveTo(1.2, -.6, .9, .5); });
  }
  if (tipo === 16) { // DNA
    [[-1, -.5, .5], [0, -1.6, 1.6], [1, -.5, .5]].forEach(([y, x1, x2]) => linha("#e8a817", .4, () => { g.moveTo(x1, y * 1.3); g.lineTo(x2, y * 1.3); }));
    [[-1, "#3f4fc4"], [1, "#d6457f"]].forEach(([l, c]) => linha(c, .65, () => { g.moveTo(l * 1.5, -2.8); g.bezierCurveTo(l * 1.5, -1.2, -l * 1.5, -1.2, -l * 1.5, 0); g.bezierCurveTo(-l * 1.5, 1.2, l * 1.5, 1.2, l * 1.5, 2.8); }));
  }
  if (tipo === 17) { // curativo
    g.save(); g.rotate(-.7);
    bloco(g, "#e8b48f", -3, -1.3, 6, 2.6, 1.3, "#8a5a3a");
    bloco(g, "#f7d8bd", -1.1, -1.1, 2.2, 2.2, .2, null);
    [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([x, y]) => circulo(g, "#8a5a3a", x, y, .18, null));
    g.restore();
  }
  if (tipo === 18) { // gota de sangue
    forma(g, "#c81e3a", () => { g.moveTo(0, -3); g.bezierCurveTo(1, -1.4, 2.2, -.2, 2.2, .9); g.bezierCurveTo(2.2, 3.6, -2.2, 3.6, -2.2, .9); g.bezierCurveTo(-2.2, -.2, -1, -1.4, 0, -3); }, null);
    linha("rgba(255,255,255,.7)", .45, () => g.arc(0, 1, 1.3, 2, 3.2));
  }
  g.restore();
}

// Instrumento na mão. O ponto (0, 0) é o meio da mão; o que se segura sobe a partir dele.
function naMao(g, tipo) {
  const metal = "#cfd8e0", aco = "#56626e";
  const barra = (cor, x1, y1, x2, y2, l) => { risco(g, aco, l + .9, () => { g.moveTo(x1, y1); g.lineTo(x2, y2); }); risco(g, cor, l, () => { g.moveTo(x1, y1); g.lineTo(x2, y2); }); };
  if (tipo === 1) { // diapasão
    barra(metal, 0, 3, 0, -5, 1.2);
    const u = () => { g.moveTo(-2.2, -15); g.lineTo(-2.2, -7.5); g.bezierCurveTo(-2.2, -4, 2.2, -4, 2.2, -7.5); g.lineTo(2.2, -15); };
    risco(g, aco, 2.2, u); risco(g, metal, 1.3, u);
    circulo(g, metal, 0, 3.6, 1.1, aco, .6);
  }
  if (tipo === 2) { // oxímetro de dedo
    bloco(g, "#2f7ee0", -3.6, -9, 7.2, 9.5, 2.4);
    bloco(g, "#0f1c2e", -2.6, -7.8, 5.2, 5, .9, null);
    risco(g, "#5dffa0", .6, () => { g.moveTo(-2.1, -4.2); g.lineTo(-1, -4.2); g.lineTo(-.4, -5.4); g.lineTo(.4, -3.4); g.lineTo(1, -4.2); g.lineTo(2.1, -4.2); });
    risco(g, "#ff6b6b", .7, () => { g.moveTo(-1.8, -6.4); g.lineTo(.2, -6.4); });
    circulo(g, "#ffffff", 0, -1.3, .8, null);
  }
  if (tipo === 3) { // cilindro de oxigênio em pé no chão, com registro e manômetro
    risco(g, aco, 1, () => { g.moveTo(1.5, -3); g.lineTo(1.5, -8); });
    bloco(g, "#2f9e5b", -1.6, -3, 6.4, 15.5, 3);
    bloco(g, "#ffffff", -1.6, 2.5, 6.4, 3.6, .2, null);
    risco(g, "rgba(255,255,255,.45)", 1, () => { g.moveTo(.2, -.8); g.lineTo(.2, 10); });
    bloco(g, metal, -.2, -6, 3.6, 3, .8, aco);
    circulo(g, "#ffffff", -.8, -6.4, 1.7, aco, .6);
    risco(g, "#e0413a", .5, () => { g.moveTo(-.8, -6.4); g.lineTo(.2, -7.3); });
    bloco(g, "#1d1d24", -.4, -9.2, 4, 1.6, .7);
  }
  if (tipo === 4) { // bisturi
    barra(metal, 0, 3.5, 0, -8, 1.5);
    [-1, -3, -5].forEach(y => risco(g, aco, .4, () => { g.moveTo(-.7, y); g.lineTo(.7, y); }));
    forma(g, "#f4f7f9", () => { g.moveTo(-.9, -8); g.lineTo(-.9, -12); g.quadraticCurveTo(-.6, -15.5, .6, -16.5); g.quadraticCurveTo(2.8, -12.5, .9, -8); g.closePath(); }, aco, .6);
  }
  if (tipo === 5) { // martelo de reflexo
    barra(metal, 0, 3.5, 0, -10, 1.2);
    forma(g, "#e8590c", () => { g.moveTo(-4.4, -11.8); g.lineTo(4.4, -15); g.quadraticCurveTo(5, -12, 4.4, -9); g.closePath(); });
    circulo(g, metal, 0, -11.7, 1, aco, .5);
  }
  if (tipo === 6) { // prancheta
    bloco(g, "#b07a46", -5, -10, 9.5, 13, 1.2);
    bloco(g, "#ffffff", -4, -8.6, 7.5, 10.4, .5, null);
    bloco(g, metal, -2.2, -11, 4, 2.2, .6, aco);
    [-5.6, -3.6, -1.6, .4].forEach(y => risco(g, "#8a98a5", .5, () => { g.moveTo(-2.8, y); g.lineTo(2.2, y); }));
  }
  if (tipo === 7) { // seringa
    barra(metal, 0, 3.5, 0, -1, .9);
    bloco(g, metal, -2, 3, 4, 1.1, .4, aco);
    bloco(g, "#eaf7ff", -1.9, -10, 3.8, 9.5, .6, aco);
    bloco(g, "#f08aa8", -1.4, -7, 2.8, 6, .2, null);
    [-8, -6, -4, -2].forEach(y => risco(g, aco, .35, () => { g.moveTo(.3, y); g.lineTo(1.8, y); }));
    barra(metal, 0, -10, 0, -12, 1);
    risco(g, aco, .5, () => { g.moveTo(0, -12); g.lineTo(0, -16.5); });
  }
  if (tipo === 8) { // copo de café
    forma(g, "#ffffff", () => { g.moveTo(-3.4, -7); g.lineTo(3.4, -7); g.lineTo(2.5, 2.5); g.lineTo(-2.5, 2.5); g.closePath(); });
    forma(g, "#8a5a2b", () => { g.moveTo(-3.1, -4.4); g.lineTo(3.1, -4.4); g.lineTo(2.7, -.4); g.lineTo(-2.7, -.4); g.closePath(); }, null);
    bloco(g, "#3b2a20", -3.9, -8.4, 7.8, 1.8, .7);
    [-1.2, 1.4].forEach(x => risco(g, "rgba(255,255,255,.85)", .7, () => { g.moveTo(x, -9.6); g.bezierCurveTo(x - 1.5, -11.5, x + 1.5, -12.5, x, -14.5); }));
  }
  if (tipo === 9) { // otoscópio
    bloco(g, "#26262e", -1.5, -8, 3, 12, 1.2);
    bloco(g, metal, -1.8, -9.5, 3.6, 1.8, .4, aco);
    circulo(g, "#26262e", 0, -12, 3.1);
    circulo(g, "#bfe3f7", 0, -12, 1.7, aco, .5);
    forma(g, "#26262e", () => { g.moveTo(2.4, -14); g.lineTo(6, -13); g.lineTo(6, -12); g.lineTo(2.9, -10.6); g.closePath(); });
  }
}

function desenharAvatar(g, x, y, p, a) {
  // número = cor pronta; texto "#rrggbb" = cor escolhida no seletor
  const cor = chave => typeof a[chave] === "string" ? a[chave] : AVATAR_OPCOES.find(o => o[0] === chave)[2][a[chave]];
  const pele = cor("pele"), fio = cor("corCabelo"), blusa = cor("camisa"), calca = cor("calca"), tenis = cor("tenis");
  const sombra = tom(pele, .8), pelo = a.cabelo === 4 ? "#4a2f22" : fio;
  const scrub = a.roupa === 1, roupa = scrub ? blusa : "#ffffff";
  const mao = a.luvas ? ["", "#4aa8e8", "#8e62d9"][a.luvas] : pele;
  const d = [0, -1.5, 2][a.corpo];
  g.save();
  g.translate(x, y); g.scale(p / 4, p / 4);
  g.lineJoin = "round"; g.lineCap = "round";

  const cabeca = desenho => { g.save(); g.translate(24, 37); g.scale(1.08, 1.08); g.translate(-24, -37); desenho(); g.restore(); };
  cabeca(() => cabeloAtras(g, a, fio));

  // pernas e calçado
  [15.5, 25].forEach(px => bloco(g, calca, px, 55, 7.5, 12, 2));
  [18.5, 29.5].forEach((px, pe) => {
    if (a.calcado === 2) { // sapato social: couro liso, bico fino, brilho, sola e salto
      const fora = pe ? 1 : -1;
      bloco(g, "#3a2a20", px - 5.2, 69.4, 10.4, 1.8, .7, "#1d130d");
      forma(g, tenis, () => { g.moveTo(px - 3.6 * fora, 65); g.bezierCurveTo(px - 6 * fora, 66.5, px - 6 * fora, 69.6, px - 4.4 * fora, 70); g.lineTo(px + 4 * fora, 70); g.bezierCurveTo(px + 9 * fora, 70, px + 7.5 * fora, 66.6, px + 3 * fora, 65); g.quadraticCurveTo(px, 64.2, px - 3.6 * fora, 65); });
      risco(g, tom(tenis, .55), .55, () => { g.moveTo(px - 2.6, 65.6); g.quadraticCurveTo(px, 68, px + 2.6, 65.6); });
      [66, 67].forEach(cy => risco(g, tom(tenis, 1.5), .4, () => { g.moveTo(px - 1.1, cy - .2); g.lineTo(px + 1.1, cy + .2); }));
      risco(g, "rgba(255,255,255,.75)", .9, () => { g.moveTo(px + 2.4 * fora, 67); g.quadraticCurveTo(px + 5 * fora, 67.4, px + 5.4 * fora, 68.6); });
      return;
    }
    if (a.calcado !== 1) { // tênis
      forma(g, tenis, () => { g.moveTo(px - 4, 65); g.bezierCurveTo(px - 7, 66, px - 6.6, 69.5, px - 5.4, 70); g.lineTo(px + 5.4, 70); g.bezierCurveTo(px + 6.6, 69.5, px + 7, 66, px + 4, 65); g.quadraticCurveTo(px, 64, px - 4, 65); });
      bloco(g, "#f4f4f4", px - 6, 69, 12, 2.4, 1.2, "#8a98a5");
      [65.6, 67, 68.2].forEach(cy => risco(g, "#ffffff", .65, () => { g.moveTo(px - 1.9, cy - .3); g.lineTo(px + 1.9, cy + .3); }));
      return;
    }
    // Crocs: bico largo e redondo, furinhos e a tira de trás
    forma(g, tenis, () => { g.moveTo(px - 4.6, 64.8); g.bezierCurveTo(px - 8, 67, px - 7, 71.8, px, 71.8); g.bezierCurveTo(px + 7, 71.8, px + 8, 67, px + 4.6, 64.8); g.quadraticCurveTo(px, 63.4, px - 4.6, 64.8); });
    risco(g, tom(tenis, .5), 1.7, () => { g.moveTo(px - 4.8, 65.4); g.quadraticCurveTo(px, 63.2, px + 4.8, 65.4); });
    risco(g, tom(tenis, 1.25), .7, () => { g.moveTo(px - 4.8, 65.4); g.quadraticCurveTo(px, 63.2, px + 4.8, 65.4); });
    risco(g, tom(tenis, .6), .5, () => { g.moveTo(px - 6, 69.6); g.quadraticCurveTo(px, 71, px + 6, 69.6); });
    [[-3.6, 67], [-1.2, 66.3], [1.2, 66.3], [3.6, 67], [-2.4, 68.9], [0, 68.6], [2.4, 68.9]].forEach(([dx, fy]) => circulo(g, tom(tenis, .45), px + dx, fy, .65, null));
    [-1, 1].forEach(l => circulo(g, "#cfd8e0", px + l * 4.9, 65.7, .75, "#56626e", .4));
    if (a.pins) {
      // posições antigas ficam como estavam; os desenhos novos entram depois de "Misturados"
      const desenhos = a.pins === 9 ? [[1, 10, 8], [5, 12, 3]][pe] : Array(3).fill([0, 1, 2, 3, 4, 5, 6, 7, 9, 0, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18][a.pins]);
      [[-2.9, 68], [.2, 66.6], [2.9, 68.6]].forEach(([dx, fy], i) => adesivo(g, desenhos[i], px + dx, fy, .37));
    }
  });

  // braços, mãos e tronco (jaleco sobre a blusa, ou scrub de manga curta)
  [[13 - d, 9 - d, 1], [35 + d, 39 + d, -1]].forEach(([ombro, punho, l]) => { // l espelha o lado direito
    const braco = tinta => forma(g, tinta, () => { g.moveTo(ombro, 40); g.quadraticCurveTo(punho - 3 * l, 43, punho - 3 * l, 54.5); g.lineTo(punho + 3 * l, 54.5); g.quadraticCurveTo(punho + 3 * l, 48, ombro + 2 * l, 45); g.closePath(); });
    braco(scrub ? pele : roupa);
    if (scrub) forma(g, roupa, () => { g.moveTo(ombro, 40); g.quadraticCurveTo(punho - 2 * l, 42, punho - 2.6 * l, 48); g.lineTo(punho + 3.1 * l, 49); g.lineTo(ombro + 2 * l, 45); g.closePath(); });
    else risco(g, "#9aa9b5", .7, () => { g.moveTo(punho - 3 * l, 52.6); g.lineTo(punho + 3 * l, 52.6); });
    const borda = tom(mao, .52);
    // polegar por baixo, do lado do corpo, e a palma com os dedos por cima
    forma(g, mao, () => g.ellipse(punho + 2.5 * l, 57, 1.25, 2.1, -.55 * l, 0, 7), borda, .7);
    forma(g, mao, () => { g.moveTo(punho - 2.7 * l, 54.6); g.lineTo(punho + 2.5 * l, 54.6); g.bezierCurveTo(punho + 3 * l, 58, punho + 2.2 * l, 61, punho, 61); g.bezierCurveTo(punho - 2.6 * l, 61, punho - 3.1 * l, 58, punho - 2.7 * l, 54.6); }, borda, .8);
    [-.9, .6].forEach(dx => risco(g, borda, .5, () => { g.moveTo(punho + dx * l, 58.6); g.lineTo(punho + dx * l, 60.6); }));
  });
  const barra = scrub ? 58 : 61;
  forma(g, roupa, () => { g.moveTo(19, 37); g.quadraticCurveTo(12 - d, 38, 12.5 - d, 44); g.lineTo(12.5 - d * 1.3, barra); g.quadraticCurveTo(24, barra + 3, 35.5 + d * 1.3, barra); g.lineTo(35.5 + d, 44); g.quadraticCurveTo(36 + d, 38, 29, 37); g.closePath(); });
  forma(g, scrub ? tom(blusa, .8) : "#e1e8ee", () => { g.moveTo(31 + d, 44); g.lineTo(35 + d, 45); g.lineTo(35.5 + d, barra - 1); g.lineTo(31 + d, barra); g.closePath(); }, null);
  bloco(g, pele, 21, 33, 6, 7, 2);
  forma(g, sombra, () => g.rect(21.5, 35, 5, 2.2), null);
  if (scrub) {
    forma(g, pele, () => { g.moveTo(20, 37.3); g.lineTo(28, 37.3); g.lineTo(24, 45); g.closePath(); }, null);
    risco(g, tom(blusa, .65), 1.6, () => { g.moveTo(19.5, 37.5); g.lineTo(24, 45.5); g.lineTo(28.5, 37.5); });
    bloco(g, null, 26.5, 49, 7, 5, 1, tom(blusa, .65));
    risco(g, tom(blusa, .65), .9, () => { g.moveTo(13 - d * 1.3, barra - 2.5); g.quadraticCurveTo(24, barra, 35 + d * 1.3, barra - 2.5); });
  } else {
    forma(g, blusa, () => { g.moveTo(19.5, 37.5); g.lineTo(28.5, 37.5); g.lineTo(24, 49); g.closePath(); });
    forma(g, roupa, () => { g.moveTo(19, 37); g.lineTo(24, 49); g.lineTo(17, 45); g.closePath(); });
    forma(g, roupa, () => { g.moveTo(29, 37); g.lineTo(24, 49); g.lineTo(31, 45); g.closePath(); });
    risco(g, "#9aa9b5", .9, () => { g.moveTo(24, 49); g.lineTo(24, 62); });
    [53, 58].forEach(by => circulo(g, "#8fa0ad", 22, by, .9, null));
    bloco(g, null, 27.5, 54, 7, 4.5, 1, "#9aa9b5");
  }

  if (a.cracha) {
    bloco(g, "#ffffff", 26.5, 55.6, 6, 6.4, .9);
    bloco(g, cor("cracha"), 26.5, 55.6, 6, 2, .6, null);
    bloco(g, "#9aa9b5", 28.5, 54.4, 2, 2, .4, null);
    risco(g, "#8a98a5", .7, () => { g.moveTo(27.8, 59.2); g.lineTo(31.2, 59.2); g.moveTo(27.8, 60.6); g.lineTo(30, 60.6); });
  }

  // estetoscópio pendurado no pescoço: o tubo passa por trás da nuca e cai dos dois
  // lados, o auscultador de um e a parte dos ouvidos do outro; nada cruza a frente
  const tubo = cor("esteto");
  if (tubo) {
    const borracha = f => { risco(g, tom(tubo, .45), 2.9, f); risco(g, tubo, 1.9, f); risco(g, "rgba(255,255,255,.3)", .45, f); };
    borracha(() => { g.moveTo(20.6, 36); g.bezierCurveTo(17.6, 38.5, 19.2, 44, 19.2, 49.5); });
    borracha(() => { g.moveTo(27.4, 36); g.bezierCurveTo(30, 38, 30.4, 40.5, 30.4, 43.5); });
    // hastes de metal com as olivas nas pontas
    const hastes = () => [-1, 1].forEach(l => { g.moveTo(30.4, 44); g.bezierCurveTo(30.4 + l * 3.2, 45.5, 30.4 + l * 3.6, 49.5, 30.4 + l * 1.7, 52.6); });
    const mola = () => { g.moveTo(28.2, 46.4); g.quadraticCurveTo(30.4, 47.5, 32.6, 46.4); };
    [hastes, mola].forEach(f => { risco(g, "#3b4650", 1.6, f); risco(g, "#eef3f7", .7, f); });
    [-1, 1].forEach(l => forma(g, "#2b2b33", () => g.ellipse(30.4 + l * 1.3, 53.1, 1.25, 1, -.7 * l, 0, 7), "#0f0f14", .5));
    bloco(g, tubo, 29.2, 42.6, 2.4, 2.4, .9, tom(tubo, .45));
    // auscultador
    bloco(g, "#aeb9c6", 18.3, 48.4, 1.8, 2.6, .6, "#3b4650");
    circulo(g, "#cfd8e0", 19.2, 52.8, 2.9, "#3b4650", .8);
    circulo(g, "#f4f7f9", 19.2, 52.8, 1.85, "#8593a0", .5);
    risco(g, "#ffffff", .5, () => g.arc(19.2, 52.8, 2.4, 3.6, 4.8));
  }
  adesivo(g, a.adesivo);
  if (a.mao) {
    g.save(); g.translate(40.3 + d, 57);
    naMao(g, a.mao);
    g.restore();
    // o polegar passa por cima do cabo, para parecer que está segurando
    if (a.mao !== 3) forma(g, mao, () => g.ellipse(39 + d, 57.6, 2.4, 1.3, -.25, 0, 7), tom(mao, .52), .7);
    else forma(g, mao, () => g.ellipse(40 + d, 56.5, 2.6, 2.2, 0, 0, 7), tom(mao, .52), .7);
  }

  // cabeça redonda
  cabeca(() => {
  [10.7, 37.3].forEach(px => { oval(g, pele, px, 24.5, 2.6, 3.4); risco(g, sombra, .8, () => g.arc(px, 24.5, 1.4, 1.5, 4.8)); });
  const volume = g.createRadialGradient(21, 19, 3, 24, 22, 19);
  volume.addColorStop(0, tom(pele, 1.04)); volume.addColorStop(.6, pele); volume.addColorStop(1, tom(pele, .9));
  forma(g, volume, () => { g.moveTo(10.8, 21); g.bezierCurveTo(10.8, 3.5, 37.2, 3.5, 37.2, 21); g.bezierCurveTo(37.2, 32, 32, 36.5, 24, 36.5); g.bezierCurveTo(16, 36.5, 10.8, 32, 10.8, 21); }, tom(pele, .52));

  // rosto: olhos com íris, pálpebra e brilho; sobrancelhas e boca fazem a expressão
  const ex = a.expressao;
  [14.8, 33.2].forEach(px => oval(g, "rgba(232,96,110,.24)", px, 28.8, 2.7, 1.6, null));
  [18.5, 29.5].forEach((px, lado) => {
    const sinal = lado ? 1 : -1;
    const fechado = ex === 4 && lado === 1;
    const abre = [2.6, 2.4, 2.1, 2.2, 2.6, 3.1][ex];
    if (fechado) risco(g, "#2a1a14", 1.2, () => { g.moveTo(px - 2.8, 24.6); g.quadraticCurveTo(px, 21.8, px + 2.8, 24.6); });
    else {
      oval(g, "#ffffff", px, 24, 2.8, abre, null);
      g.save(); g.beginPath(); g.ellipse(px, 24, 2.8, abre, 0, 0, 7); g.clip();
      const iris = cor("olhos");
      circulo(g, iris, px, 24.2, 2.15, tom(iris, .45), .6);
      circulo(g, tom(iris, 1.45), px, 25.2, 1.1, null);
      circulo(g, "#120b08", px, 24.1, 1.15, null);
      g.restore();
      circulo(g, "#ffffff", px + .75, 23.1, .72, null);
      circulo(g, "#ffffff", px - .8, 25, .32, null);
      // pálpebra de cima com o cantinho dos cílios
      risco(g, "#2a1a14", a.cilios ? 1.35 : 1.05, () => { g.moveTo(px - 3, 24 - abre * .35); g.quadraticCurveTo(px, 24 - abre * 1.45, px + 3, 24 - abre * .35); });
      if (a.cilios) [[0, 0], [-.8, -1]].forEach(([dx, dy]) => risco(g, "#2a1a14", .7, () => { g.moveTo(px + sinal * (2.7 + dx), 23.2 + dy); g.lineTo(px + sinal * (4.1 + dx), 21.9 + dy); }));
    }
    // sobrancelha mais grossa perto do nariz
    let dentro = 19.4, fora = 19.6, arco = 17.9;
    if (ex === 2) { dentro = 20.3; fora = 19; arco = 18.8; }
    if (ex === 3 && lado === 1) { dentro = 18.4; fora = 18.2; arco = 16.4; }
    if (ex === 5) { dentro = 17.6; fora = 18; arco = 15.8; }
    const xd = px - sinal * 2.6, xf = px + sinal * 3;
    forma(g, tom(pelo, .72), () => { g.moveTo(xd, dentro); g.quadraticCurveTo(px, arco, xf, fora); g.quadraticCurveTo(px, arco + 1.35, xd, dentro + 1.15); g.closePath(); }, null);
  });
  risco(g, sombra, .9, () => { g.moveTo(23, 28.1); g.quadraticCurveTo(24.2, 29.1, 25.5, 27.9); });
  oval(g, "rgba(255,255,255,.3)", 23.6, 26.8, .7, 1, null);
  if (a.sardas) [[15, 27], [17, 28.2], [14.5, 29.2], [33, 27], [31, 28.2], [33.5, 29.2]].forEach(([i, j]) => circulo(g, tom(pele, .66), i, j, .45, null));

  if (a.barba === 1) for (let j = 29; j <= 35.5; j += 1.3) for (let i = 15; i <= 33; i += 1.6) {
    if (Math.abs(i - 24) > 11 - (j - 29) * .8 || (j < 33.5 && j > 30 && Math.abs(i - 24) < 3.5)) continue;
    circulo(g, "rgba(40,28,22,.38)", i + (Math.round(j) % 2) * .6, j, .4, null);
  }
  if (a.barba === 4) forma(g, pelo, () => { g.moveTo(11.3, 23); g.bezierCurveTo(11, 33, 16, 39, 24, 39); g.bezierCurveTo(32, 39, 37, 33, 36.7, 23); g.bezierCurveTo(34, 30, 30, 29, 24, 29.6); g.bezierCurveTo(18, 29, 14, 30, 11.3, 23); });
  if (a.barba === 3) forma(g, pelo, () => { g.moveTo(20.5, 34); g.quadraticCurveTo(24, 35.4, 27.5, 34); g.quadraticCurveTo(27, 38, 24, 38); g.quadraticCurveTo(21, 38, 20.5, 34); }, null);
  if (a.barba >= 2) forma(g, pelo, () => { g.moveTo(19.5, 31.6); g.quadraticCurveTo(21.5, 29.2, 24, 30.4); g.quadraticCurveTo(26.5, 29.2, 28.5, 31.6); g.quadraticCurveTo(24, 30.9, 19.5, 31.6); }, null);

  const batom = cor("batom");
  const linha = batom ? tom(batom, .7) : a.barba === 4 ? "#f3d6c6" : tom(pele, .5);
  if (ex === 1) {
    forma(g, "#6e1f2c", () => { g.moveTo(20.2, 31.2); g.quadraticCurveTo(24, 32.2, 27.8, 31.2); g.quadraticCurveTo(27, 35.6, 24, 35.6); g.quadraticCurveTo(21, 35.6, 20.2, 31.2); }, batom || "#5a2a22", batom ? 1.1 : .7);
    forma(g, "#ffffff", () => { g.moveTo(21, 31.5); g.quadraticCurveTo(24, 32.3, 27, 31.5); g.lineTo(26.5, 32.7); g.quadraticCurveTo(24, 33.3, 21.5, 32.7); g.closePath(); }, null);
    oval(g, "#e0707a", 24, 34.5, 1.7, .8, null);
  } else if (ex === 5) {
    oval(g, "#6e1f2c", 24, 32.8, 1.6, 2, batom || "#5a2a22");
  } else {
    if (batom) forma(g, batom, () => { g.moveTo(21, 32); g.quadraticCurveTo(22.7, 30.8, 24, 31.6); g.quadraticCurveTo(25.3, 30.8, 27, 32); g.quadraticCurveTo(24, 35.4, 21, 32); }, null);
    risco(g, linha, 1.05, () => {
      if (ex === 2) { g.moveTo(21.6, 32.5); g.lineTo(26.4, 32.5); }
      else if (ex === 3) { g.moveTo(21.3, 32.8); g.quadraticCurveTo(25, 33.8, 27.3, 30.9); }
      else { g.moveTo(20.8, 31.4); g.quadraticCurveTo(24, 34.6, 27.2, 31.4); }
    });
    if (!batom && ex !== 2) risco(g, "rgba(255,255,255,.35)", .7, () => { g.moveTo(22.7, 34.1); g.quadraticCurveTo(24, 34.5, 25.3, 34.1); });
  }

  cabeloFrente(g, a, fio);

  if (a.mascara) {
    const alto = a.mascara === 1 ? 27 : 35.5, baixo = a.mascara === 1 ? 37 : 42.5;
    risco(g, "#6fb4da", .8, () => { g.moveTo(15, alto + 1); g.lineTo(11, 22.5); g.moveTo(33, alto + 1); g.lineTo(37, 22.5); });
    forma(g, "#a9dcf5", () => { g.moveTo(15, alto); g.quadraticCurveTo(24, alto - 2.5, 33, alto); g.lineTo(32, baixo - 3); g.quadraticCurveTo(24, baixo + 2, 16, baixo - 3); g.closePath(); });
    [3.5, 6].forEach(dy => risco(g, "#6fb4da", .7, () => { g.moveTo(16.5, alto + dy - 1); g.quadraticCurveTo(24, alto + dy - 2, 31.5, alto + dy - 1); }));
  }

  oculos(g, a.oculos, a.armacao, cor("corOculos"), cor("lente"));
  chapeu(g, a.chapeu);
  });
  g.restore();
}

const CABELO_ANTIGO = [[0, 0, 0], [0, 2, 0], [2, 0, 0], [3, 1, 0], [0, 1, 1], [0, 1, 2], [4, 0, 0]];

function lerAvatar(texto) {
  if (texto === undefined) texto = localStorage.getItem(AVATAR_KEY);
  const [base, ...livres] = String(texto || "").split("~");
  const n = base.split("-");
  const a = {};
  AVATAR_OPCOES.forEach(([chave, , itens], i) => { const v = Number(n[i]); a[chave] = v >= 0 && v < itens.length ? Math.floor(v) : 0; });
  if (n.length <= 10) [a.cabelo, a.tamanho, a.penteado] = CABELO_ANTIGO[Number(n[1]) || 0] || CABELO_ANTIGO[0];
  // antes a cor da armação vinha junto do formato
  if (n.length <= 18) a.corOculos = a.oculos === 1 ? 1 : a.oculos === 2 ? 2 : 0;
  if (n.length <= 27 && a.oculos === 3) a.lente = 1;
  livres.forEach(par => {
    const [chave, hex] = par.split(".");
    if (AVATAR_OPCOES.some(o => o[0] === chave && o[3]) && /^[0-9a-f]{6}$/i.test(hex || "")) a[chave] = "#" + hex.toLowerCase();
  });
  return a;
}
const textoAvatar = a => AVATAR_OPCOES.map(([chave]) => (typeof a[chave] === "string" ? 0 : a[chave])).join("-") +
  AVATAR_OPCOES.filter(([chave]) => typeof a[chave] === "string").map(([chave]) => `~${chave}.${a[chave].slice(1)}`).join("");

const retratos = new Map();
function retratoAvatar(texto) {
  const chave = textoAvatar(lerAvatar(texto || ""));
  if (!retratos.has(chave)) {
    const c = document.createElement("canvas");
    c.width = 224; c.height = 336;
    desenharAvatar(c.getContext("2d"), 16, 40, 16, lerAvatar(chave));
    retratos.set(chave, c.toDataURL());
  }
  return retratos.get(chave);
}

function avatarHTML() {
  const a = lerAvatar();
  return `
    <h1 class="stage-title">Meu boneco</h1>
    <p class="stage-hint">É ele que anda pelo mapa e aparece ao lado do seu apelido no ranking.</p>
    <div class="avatar-palco"><img src="${retratoAvatar(textoAvatar(a))}" alt="Seu boneco" data-avatar-img></div>
    ${SECOES.map(([titulo, chaves]) => `<h3 class="avatar-secao">${titulo}</h3>${chaves.map(k => AVATAR_OPCOES.find(o => o[0] === k)).map(([chave, rotulo, itens, ehCor]) => `
      <fieldset class="avatar-grupo"><legend>${rotulo}</legend>${itens.map((item, i) => ehCor
        ? `<button class="avatar-cor" style="--cor:${item}" data-av="${chave}" data-i="${i}" aria-pressed="${a[chave] === i}" aria-label="${item ? `${rotulo} ${i + 1}` : "Sem " + rotulo.toLowerCase()}">${item ? "" : "✕"}</button>`
        : `<button class="avatar-item" data-av="${chave}" data-i="${i}" aria-pressed="${a[chave] === i}">${item}</button>`).join("")}${ehCor ? `<label class="avatar-cor livre" title="Escolher qualquer cor" aria-pressed="${typeof a[chave] === "string"}" style="--cor:${typeof a[chave] === "string" ? a[chave] : "transparent"}"><input type="color" data-av-livre="${chave}" value="${typeof a[chave] === "string" ? a[chave] : itens.find(Boolean)}" aria-label="${rotulo}: qualquer cor"></label>` : ""}</fieldset>`).join("")}`).join("")}`;
}

function wireAvatar() {
  document.querySelectorAll("[data-av-livre]").forEach(campo => campo.addEventListener("input", () => {
    const a = lerAvatar(), chave = campo.dataset.avLivre;
    a[chave] = campo.value;
    localStorage.setItem(AVATAR_KEY, textoAvatar(a));
    retratos.clear();
    campo.closest("fieldset").querySelectorAll("[data-av]").forEach(x => x.setAttribute("aria-pressed", false));
    campo.parentElement.setAttribute("aria-pressed", true);
    campo.parentElement.style.setProperty("--cor", campo.value);
    document.querySelector("[data-avatar-img]").src = retratoAvatar(textoAvatar(a));
  }));
  document.querySelectorAll("[data-av]").forEach(b => b.addEventListener("click", () => {
    const a = lerAvatar();
    a[b.dataset.av] = Number(b.dataset.i);
    if (b.dataset.av === "pins" && a.pins) {
      a.calcado = 1;
      document.querySelectorAll('[data-av="calcado"]').forEach(x => x.setAttribute("aria-pressed", x.dataset.i === "1"));
    }
    localStorage.setItem(AVATAR_KEY, textoAvatar(a));
    document.querySelectorAll(`[data-av="${b.dataset.av}"]`).forEach(x => x.setAttribute("aria-pressed", x === b));
    b.closest("fieldset").querySelector(".livre")?.setAttribute("aria-pressed", false);
    document.querySelector("[data-avatar-img]").src = retratoAvatar(textoAvatar(a));
  }));
}

/* ---------------- Modo noturno ---------------- */
(function modoNoturno() {
  const raiz = document.documentElement;
  const guardado = localStorage.getItem("uc3-tema");
  if (guardado) raiz.dataset.theme = guardado;
  const escuro = () => (raiz.dataset.theme ? raiz.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  const lua = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  const sol = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1"/></svg>';
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "tema-btn";
  const pintarBotao = () => {
    botao.innerHTML = escuro() ? sol : lua;
    botao.setAttribute("aria-label", escuro() ? "Ligar modo claro" : "Ligar modo noturno");
    botao.title = botao.getAttribute("aria-label");
  };
  botao.addEventListener("click", () => {
    raiz.dataset.theme = escuro() ? "light" : "dark";
    localStorage.setItem("uc3-tema", raiz.dataset.theme);
    pintarBotao();
  });
  pintarBotao();
  document.body.appendChild(botao);
})();
