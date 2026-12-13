/* Boneco do jogador (mapa e ranking) e modo noturno. */
const AVATAR_KEY = "uc3-avatar";
// A ordem aqui é a ordem em que o boneco é gravado: opção nova entra no fim.
const AVATAR_OPCOES = [
  ["pele", "Cor de pele", ["#c98e68", "#f6d3bd", "#e8b48f", "#a86b48", "#7d4a30", "#543020"], true],
  ["cabelo", "Tipo de cabelo", ["Liso", "Ondulado", "Cacheado", "Black power", "Careca"]],
  ["corCabelo", "Cor do cabelo", ["#4a2f22", "#141014", "#8a5a2b", "#e0b34a", "#b5452a", "#b9bcc2", "#d9559c", "#3a6fd8"], true],
  ["camisa", "Cor da blusa ou do scrub", ["#1f8a70", "#2466c9", "#c0392b", "#7a4fc4", "#e8590c", "#e05a9b", "#26262e"], true],
  ["calca", "Calça", ["#3d4f6b", "#26262e", "#7b5a3c", "#2f6b4f", "#8e2f4f", "#8f98a5", "#1f8a70", "#2466c9"], true],
  ["tenis", "Cor do calçado", ["#26262e", "#f4f4f4", "#c0392b", "#2466c9", "#e05a9b", "#3fae6a", "#f4c542", "#7a4fc4"], true],
  ["chapeu", "Na cabeça", ["Nada", "Touca cirúrgica", "Boné", "Gorro", "Capelo"]],
  ["oculos", "Formato dos óculos", ["Nenhum", "Redondo", "Quadrado", "Escuro", "Gatinho", "Aviador"]],
  ["adesivo", "Adesivo", ["Nenhum", "Coração", "Estrela", "Flor", "Arco-íris"]],
  ["esteto", "Estetoscópio", ["#4a5563", "#2466c9", "#d6457f", "#8e2f4f", ""], true],
  ["tamanho", "Tamanho do cabelo", ["Curto", "Médio", "Longo"]],
  ["penteado", "Penteado", ["Solto", "Coque", "Rabo de cavalo"]],
  ["roupa", "Roupa", ["Jaleco", "Scrub"]],
  ["calcado", "Calçado", ["Tênis", "Crocs"]],
  ["cracha", "Cordão com crachá", ["", "#2466c9", "#1f8a70", "#c0392b", "#d6457f"], true],
  ["mascara", "Máscara", ["Nenhuma", "No rosto", "No queixo"]],
  ["luvas", "Luvas", ["Nenhuma", "Azuis", "Roxas"]],
  ["brinco", "Brinco", ["Nenhum", "Argola", "Pontinho"]],
  ["olhos", "Cor dos olhos", ["#4a2c17", "#171210", "#a5691f", "#2f8f4e", "#2f7ee0", "#7d8a96"], true],
  ["armacao", "Tamanho dos óculos", ["Médio", "Pequeno", "Grande"]],
  ["corOculos", "Cor dos óculos", ["#111116", "#c78a0e", "#1f63d6", "#c0392b", "#d6457f", "#1f8a70", "#7a4fc4", "#8a5a2b", "#b9c6d1", "#f4f4f4"], true],
  ["barba", "Barba e bigode", ["Nenhum", "Por fazer", "Bigode", "Cavanhaque", "Barba cheia"]],
  ["sardas", "Sardas", ["Sem", "Com"]],
  ["batom", "Batom", ["", "#c2324d", "#e0548c", "#7d2e4a", "#e8734a"], true],
  ["corpo", "Corpo", ["Médio", "Fino", "Largo"]],
];
const SECOES = [
  ["Rosto", ["pele", "olhos", "sardas", "batom", "barba", "corpo"]],
  ["Cabelo", ["cabelo", "tamanho", "penteado", "corCabelo"]],
  ["Óculos", ["oculos", "armacao", "corOculos"]],
  ["Roupa", ["roupa", "camisa", "calca", "calcado", "tenis"]],
  ["Adereços", ["esteto", "cracha", "chapeu", "mascara", "luvas", "brinco", "adesivo"]],
];

/* Pixel art numa grade de 24 x 36 (chapéus sobem até a linha -4). Cada parte é
   uma camada de quadradinhos com o próprio contorno, para não se misturarem. */
const TRACO = "#2a2320";

function camada() {
  const m = new Map();
  const c = {
    m,
    px(x, y, cor) { m.set(x + "," + y, cor); return c; },
    ret(x1, x2, y1, y2, cor) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) c.px(x, y, cor); return c; },
    // linhas centradas: {linha: metade da largura}
    meio(larguras, cor) { for (const [y, l] of Object.entries(larguras)) c.ret(12 - l, 11 + l, +y, +y, cor); return c; },
    bola(cx, cy, r, cor) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) c.px(x, y, cor); return c; },
    arte(x, y, linhas, cores) { linhas.forEach((l, j) => [...l].forEach((ch, i) => { if (ch !== ".") c.px(x + i, y + j, cores[ch]); })); return c; },
  };
  return c;
}

// Cabelo em duas partes: a que fica atrás da cabeça e a que cai por cima da testa.
function cabelos(a, fio) {
  const atras = camada(), frente = camada();
  const tipo = a.cabelo, tam = a.tamanho, solto = a.penteado === 0;
  if (tipo === 4) return [atras, frente];
  const fim = [10, 18, 26][tam];
  if (solto) {
    if ((tipo === 0 || tipo === 1) && tam > 0) for (let y = 5; y <= fim; y++) atras.meio({ [y]: y < 7 ? 9 : y === fim ? 9 : 10 }, fio);
    if (tipo === 1 && tam > 0) for (let y = 9; y <= fim; y += 4) atras.bola(2, y, 1.7, fio).bola(21, y + 2 > fim ? fim - 1 : y + 2, 1.7, fio);
    if (tipo === 2) for (let y = 8; y <= fim; y += 4) atras.bola(3.5, y, 3, fio).bola(19.5, y, 3, fio);
    if (tipo === 3) {
      atras.bola(11.5, 8, [9.8, 11.2, 11.4][tam], fio);
      if (tam === 2) for (let y = 13; y <= 23; y += 3) atras.bola(4, y, 3.6, fio).bola(19, y, 3.6, fio);
    }
  }
  if (a.penteado === 1) atras.bola(11.5, -0.5, (tipo >= 2 ? 3.8 : 3) + tam * 0.5, fio);
  if (a.penteado === 2) {
    const ate = [13, 18, 25][tam];
    if (tipo >= 2) for (let y = 7; y <= ate; y += 3) atras.bola(20.5, y, tipo === 3 ? 3.2 : 2.6, fio);
    else {
      atras.bola(20.5, 8, 2.6, fio).ret(20, 22, 9, ate - 1, fio).ret(20, 21, ate, ate, fio);
      if (tipo === 1) for (let y = 11; y <= ate; y += 4) atras.bola(22, y, 1.7, fio);
    }
  }

  const topo = () => frente.meio({ 2: 5, 3: 7, 4: 8, 5: 9, 6: 9 }, fio).ret(3, 8, 7, 7, fio).ret(17, 20, 7, 7, fio).ret(3, 4, 8, 9, fio).ret(19, 20, 8, 9, fio);
  if (tipo === 0 || tipo === 1) {
    topo();
    if (solto && tam > 0) frente.ret(2, 4, 10, [0, 17, 23][tam], fio).ret(19, 21, 10, [0, 17, 23][tam], fio);
    if (tipo === 1) {
      [[8, 7.5], [11, 7], [14, 7.5]].forEach(([x, y]) => frente.bola(x, y, 1.2, fio));
      if (solto && tam > 0) for (let y = 12; y <= [0, 17, 23][tam]; y += 4) frente.bola(2, y, 1.3, fio).bola(21, y, 1.3, fio);
    }
    frente.ret(7, 10, 3, 3, "rgba(255,255,255,.3)");
  }
  if (tipo === 2) [[5, 6, 2.8], [9, 3.5, 3], [14, 3.5, 3], [18, 6, 2.8], [3.5, 9, 2], [19.5, 9, 2]].forEach(([cx, cy, r]) => frente.bola(cx, cy, r, fio));
  if (tipo === 3) {
    frente.meio({ 1: 5, 2: 7, 3: 9, 4: 9, 5: 9, 6: 9 }, fio).ret(3, 4, 7, 10, fio).ret(19, 20, 7, 10, fio);
    if (tam === 0 && solto) frente.meio({ 1: 5 }, fio);
  }
  if (a.penteado === 2) frente.ret(20, 21, 6, 7, "#e8590c");
  return [atras, frente];
}

function arcoIris(g, x, y, c) {
  // 7 cores, em meio quadradinho para cada faixa caber inteira
  const faixas = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#3949ab", "#8e24aa"];
  const s = c / 2;
  for (let j = 0; j < 11; j++) for (let i = -11; i < 11; i++) {
    const r = Math.hypot(i + .5, j + .5);
    const n = Math.floor(10.5 - r);
    if (n < -1 || n > 7) continue;
    g.fillStyle = n < 0 || n > 6 ? TRACO : faixas[n];
    g.fillRect(x + 15.5 * c + i * s, y + 31 * c - (j + 1) * s, s + .3, s + .3);
  }
}

function desenharAvatar(g, x, y, p, a) {
  // número = cor pronta; texto "#rrggbb" = cor escolhida no seletor
  const cor = chave => typeof a[chave] === "string" ? a[chave] : AVATAR_OPCOES.find(o => o[0] === chave)[2][a[chave]];
  const pele = cor("pele"), fio = cor("corCabelo"), blusa = cor("camisa"), calca = cor("calca"), tenis = cor("tenis");
  const escura = (hex, f) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map(b => Math.round(((n >> b) & 255) * f)).join(",")})`; };
  const c = p / 2;
  const ponto = (i, j, tinta) => {
    g.fillStyle = tinta;
    g.fillRect(x + Math.floor(i * c), y + Math.floor(j * c), Math.floor((i + 1) * c) - Math.floor(i * c), Math.floor((j + 1) * c) - Math.floor(j * c));
  };
  const pintar = (cam, contorno = true) => {
    const chaves = [...cam.m.keys()].map(k => k.split(",").map(Number));
    if (contorno) chaves.forEach(([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => { if (!cam.m.has(i + di + "," + (j + dj))) ponto(i + di, j + dj, TRACO); }));
    chaves.forEach(([i, j]) => ponto(i, j, cam.m.get(i + "," + j)));
  };
  const jaleco = "#ffffff", scrub = a.roupa === 1;
  const mao = a.luvas ? ["", "#4aa8e8", "#8e62d9"][a.luvas] : pele;
  const [atras, frente] = cabelos(a, fio);
  pintar(atras);

  // pernas e calçado
  pintar(camada().ret(7, 10, 30, 33, calca).ret(13, 16, 30, 33, calca));
  if (a.calcado === 1) {
    pintar(camada().ret(5, 10, 34, 35, tenis).ret(13, 18, 34, 35, tenis).ret(6, 10, 33, 33, tenis).ret(13, 17, 33, 33, tenis));
    const furo = escura(tenis, .55);
    pintar(camada().px(6, 34, furo).px(8, 34, furo).px(15, 34, furo).px(17, 34, furo).ret(7, 10, 33, 33, furo).ret(13, 16, 33, 33, furo), false);
  } else {
    pintar(camada().ret(6, 10, 34, 35, tenis).ret(13, 17, 34, 35, tenis).ret(7, 8, 34, 34, "#ffffff").ret(15, 16, 34, 34, "#ffffff"));
  }

  // tronco: jaleco sobre a blusa, ou scrub de manga curta
  const roupa = scrub ? blusa : jaleco;
  const d = [0, -1, 1][a.corpo];
  const braco = (y1, y2, tinta) => camada().ret(3 - d, 5 - d, y1, y2, tinta).ret(18 + d, 20 + d, y1, y2, tinta);
  if (scrub) pintar(braco(25, 26, pele));
  pintar(braco(23, scrub ? 24 : 26, roupa).ret(4 - d, 5 - d, 22, 22, roupa).ret(18 + d, 19 + d, 22, 22, roupa));
  pintar(camada().ret(3 - d, 4 - d, 27, 28, mao).ret(19 + d, 20 + d, 27, 28, mao));
  const corpo = camada().meio({ 21: 5 + d, 22: 6 + d, 23: 6 + d, 24: 6 + d, 25: 6 + d, 26: 6 + d, 27: 6 + d, 28: (scrub ? 6 : 7) + d, 29: (scrub ? 6 : 7) + d }, roupa);
  if (scrub) {
    const dobra = escura(blusa, .72);
    corpo.ret(16 + d, 17 + d, 23, 29, dobra).meio({ 21: 3, 22: 2, 23: 1 }, pele);
    [[8, 21], [9, 22], [10, 23], [11, 24], [12, 24], [13, 23], [14, 22], [15, 21]].forEach(([i, j]) => corpo.px(i, j, dobra));
    corpo.ret(13, 15, 26, 26, dobra).ret(6 - d, 17 + d, 29, 29, dobra);
  } else {
    corpo.ret(16 + d, 17 + d, 23, 29, "#d5dfe6").meio({ 21: 3, 22: 2, 23: 2, 24: 1, 25: 1 }, blusa);
    [[8, 21], [9, 22], [9, 23], [10, 24], [10, 25], [11, 26], [15, 21], [14, 22], [14, 23], [13, 24], [13, 25], [12, 26]].forEach(([i, j]) => corpo.px(i, j, "#93a5b2"));
    corpo.ret(11, 11, 27, 29, "#b7c4cd").px(10, 28, "#7d909d");
  }
  pintar(corpo);
  pintar(camada().ret(10, 13, 19, 20, pele).ret(10, 13, 20, 20, escura(pele, .82)), false);

  if (a.cracha) {
    const fita = cor("cracha");
    pintar(camada().px(9, 21, fita).px(9, 22, fita).px(10, 23, fita).px(10, 24, fita).px(11, 25, fita)
      .px(14, 21, fita).px(14, 22, fita).px(13, 23, fita).px(13, 24, fita).px(12, 25, fita), false);
    pintar(camada().ret(10, 13, 26, 30, "#ffffff").ret(11, 12, 27, 28, "#6aa7d8").ret(11, 12, 30, 30, "#8a98a5"));
  }

  // estetoscópio: tubo grosso descendo dos dois lados e a peça redonda na ponta
  if (cor("esteto")) {
    const tubo = cor("esteto"), px = a.cracha ? 5 : 8;
    pintar(camada().ret(7, 8, 20, 25, tubo).ret(px === 5 ? 7 : 8, px === 5 ? 8 : 9, 26, 26, tubo).ret(15, 16, 20, 25, tubo), false);
    pintar(camada().arte(px, 27, [".mm.", "mnnm", "mnnm", ".mm."], { m: "#b9c6d1", n: "#3b4650" }));
  }

  // adesivo
  const ADESIVOS = [null,
    [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."],
    ["..m..", ".mmm.", "mmmmm", ".mmm.", "m...m"],
    [".q.q.", "qqmqq", ".mmm.", "qqmqq", ".q.q."]];
  if (a.adesivo === 4) arcoIris(g, x, y, c);
  else if (a.adesivo) pintar(camada().arte(13, 27, ADESIVOS[a.adesivo], { r: "#e0413a", m: "#f4c542", q: "#ee6fae" }));

  // orelhas e cabeça
  pintar(camada().ret(3, 3, 12, 14, pele).ret(20, 20, 12, 14, pele));
  pintar(camada().meio({ 4: 4, 5: 6, 6: 7, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 7, 17: 7, 18: 6, 19: 4 }, pele));

  // rosto: traços simples, olhos redondos com brilho e um sorriso pequeno
  const sobr = escura(a.cabelo === 4 ? "#4a2f22" : fio, .7);
  const iris = cor("olhos");
  const rosto = camada().ret(7, 8, 9, 9, sobr).ret(15, 16, 9, 9, sobr);
  [7, 15].forEach(ex => rosto.ret(ex, ex + 1, 11, 13, iris).ret(ex, ex + 1, 11, 11, "#1c1412").px(ex, 11, "#ffffff"));
  rosto.ret(5, 6, 15, 15, "rgba(232,86,104,.35)").ret(17, 18, 15, 15, "rgba(232,86,104,.35)");
  if (a.sardas) [[6, 14], [8, 15], [5, 16], [17, 14], [15, 15], [18, 16]].forEach(([i, j]) => rosto.px(i, j, escura(pele, .66)));
  pintar(rosto, false);

  const pelo = a.cabelo === 4 ? "#4a2f22" : fio;
  if (a.barba === 1) {
    const b = camada();
    for (let j = 15; j <= 19; j++) for (let i = 6; i <= 17; i++) if ((i + j) % 2 === 0 && (j < 19 || (i > 8 && i < 15))) b.px(i, j, "rgba(40,28,22,.45)");
    pintar(b, false);
  }
  if (a.barba === 2 || a.barba === 3) pintar(camada().ret(9, 14, 15, 15, pelo).px(8, 16, pelo).px(15, 16, pelo), false);
  if (a.barba === 3) pintar(camada().ret(10, 13, 18, 19, pelo), false);
  if (a.barba === 4) pintar(camada().ret(4, 5, 13, 16, pelo).ret(18, 19, 13, 16, pelo).ret(5, 18, 16, 17, pelo).ret(6, 17, 18, 18, pelo).ret(8, 15, 19, 20, pelo).ret(9, 14, 15, 15, pelo), false);

  const labio = cor("batom") || escura(pele, .48);
  const boca = camada().px(10, 16, labio).ret(11, 12, 17, 17, labio).px(13, 16, labio);
  if (cor("batom")) boca.ret(11, 12, 16, 16, labio);
  pintar(boca, false);

  if (a.cabelo === 4) pintar(camada().ret(7, 9, 6, 6, "rgba(255,255,255,.5)").px(6, 7, "rgba(255,255,255,.5)"), false);
  pintar(frente);

  if (a.brinco) {
    const ouro = camada();
    [3, 20].forEach(bx => a.brinco === 1 ? ouro.px(bx, 15, "#f4c542").px(bx, 17, "#f4c542").px(bx - 1, 16, "#f4c542").px(bx + 1, 16, "#f4c542") : ouro.px(bx, 15, "#f4c542"));
    pintar(ouro, false);
  }

  if (a.mascara) {
    const azul = "#9ed3f0", dobra = "#6fb4da";
    const m = camada();
    if (a.mascara === 1) m.meio({ 15: 4, 16: 5, 17: 5, 18: 4, 19: 3 }, azul).ret(8, 15, 17, 17, dobra).px(5, 14, dobra).px(6, 15, dobra).px(18, 14, dobra).px(17, 15, dobra).px(4, 13, dobra).px(19, 13, dobra);
    else m.meio({ 19: 4, 20: 4, 21: 3 }, azul).ret(9, 14, 20, 20, dobra).px(6, 18, dobra).px(7, 18, dobra).px(16, 18, dobra).px(17, 18, dobra);
    pintar(m);
  }

  // óculos
  if (a.oculos) {
    const aro = cor("corOculos");
    const [y1, y2, larg] = [[10, 14, 6], [11, 14, 6], [9, 15, 7]][a.armacao];
    const lentes = camada();
    [[11 - larg, false], [13, true]].forEach(([x1, direita]) => {
      const x2 = x1 + larg - 1;
      const forma = a.oculos;
      const canto = (i, j) => (i === x1 || i === x2) && (j === y1 || j === y2);
      const fora = direita ? x2 : x1;
      for (let j = y1; j <= y2; j++) for (let i = x1; i <= x2; i++) {
        const borda = i === x1 || i === x2 || j === y1 || j === y2;
        if (forma === 1 && canto(i, j)) continue;
        if (forma === 4 && j === y2 && (i === x1 || i === x2)) continue;
        if (forma === 5 && ((j === y2 && (i <= x1 + 1 || i >= x2 - 1)) || (j === y2 - 1 && (i === x1 || i === x2)))) continue;
        const quina = (forma === 1 && (i === x1 + 1 || i === x2 - 1) && (j === y1 + 1 || j === y2 - 1)) ||
          (forma === 5 && ((j === y2 - 1 && (i === x1 + 1 || i === x2 - 1))));
        if (borda || quina) lentes.px(i, j, aro);
        else if (forma === 3) lentes.px(i, j, "#22222a");
      }
      if (forma === 3) lentes.px(x1 + 1, y1 + 1, "#ffffff").px(x1 + 2, y1 + 1, "#ffffff");
      if (forma === 4) lentes.px(direita ? fora + 1 : fora - 1, y1 - 1, aro).px(fora, y1 - 1, aro);
    });
    lentes.ret(11, 12, y1 + 1, y1 + 1, aro).ret(3, 11 - larg - 1, y1 + 1, y1 + 1, aro).ret(13 + larg, 20, y1 + 1, y1 + 1, aro);
    if (a.oculos === 5) lentes.ret(11, 12, y1, y1, aro);
    pintar(lentes, false);
  }

  // na cabeça
  const ch = camada();
  if (a.chapeu === 1) {
    ch.meio({ 0: 4, 1: 7, 2: 8, 3: 9, 4: 9, 5: 9, 6: 9 }, "#2fb5a8").ret(3, 20, 6, 6, "#1f8a80");
    [[7, 2], [12, 1], [16, 3], [9, 4], [14, 4], [18, 5], [5, 4]].forEach(([i, j]) => ch.px(i, j, "#e3fbf8"));
  }
  if (a.chapeu === 2) ch.meio({ 0: 4, 1: 7, 2: 8, 3: 9, 4: 9, 5: 9 }, "#d33c34").ret(11, 23, 6, 7, "#8f231e").ret(11, 12, -1, -1, "#8f231e").ret(9, 14, 2, 3, "#ffffff");
  if (a.chapeu === 3) ch.meio({ 0: 5, 1: 7, 2: 8, 3: 9 }, "#7a4fc4").meio({ 4: 9, 5: 9, 6: 9 }, "#f4c542").bola(11.5, -2, 2.2, "#f4c542");
  if (a.chapeu === 4) ch.meio({ "-1": 3, 0: 8, 1: 12, 2: 12, 3: 8 }, "#2c2c38").meio({ 4: 8, 5: 8 }, "#1c1c24").ret(12, 21, 1, 1, "#f4c542").ret(21, 21, 2, 7, "#f4c542").ret(20, 22, 8, 9, "#f4c542");
  pintar(ch);
}

// O primeiro editor tinha um só campo de cabelo: traduz para tipo, tamanho e penteado.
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
    c.width = 112; c.height = 168;
    desenharAvatar(c.getContext("2d"), 8, 24, 8, lerAvatar(chave));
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
