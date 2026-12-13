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

/* Desenho liso (vetorial) numa caixa de 48 x 72; chapéus e black power passam um
   pouco acima. Rosto discreto, para os bonecos não ficarem infantis. */
const TRACO = "#2a2320";

function tom(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map(b => Math.min(255, Math.round(((n >> b) & 255) * f + (f > 1 ? 18 : 0)))).join(",")})`;
}

// Preenche e contorna o caminho descrito em f.
function forma(g, cor, f, traco = TRACO, grossura = 1.1) {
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

// Parte do cabelo que fica atrás da cabeça.
function cabeloAtras(g, a, cor) {
  const { cabelo: tipo, tamanho: tam, penteado: pen } = a;
  if (tipo === 4) return;
  if (tipo === 3) {
    const [rx, ry, cy] = [[17, 14, 15], [20, 17, 15], [22, 19, 17]][tam];
    if (pen === 1) crespo(g, cor, 24, -2, 8, 7);
    if (pen === 2) crespo(g, cor, 40, 12, 7, 9);
    if (!pen) crespo(g, cor, 24, cy, rx, ry);
    return;
  }
  if (pen === 1) {
    circulo(g, cor, 24, 5, [5, 6.5, 8][tam]);
    risco(g, tom(cor, 1.3), .8, () => g.arc(24, 5, [3, 4, 5][tam], 3.6, 5.6));
    return;
  }
  const fim = [34, 43, 52][tam];
  if (pen === 2) {
    forma(g, cor, () => { g.moveTo(33, 11); g.bezierCurveTo(47, 10, 46, fim - 16, 43, fim); g.quadraticCurveTo(40, fim + 3, 37, fim); g.quadraticCurveTo(41, fim - 12, 35, 22); g.closePath(); });
    return;
  }
  if (tam === 0 && tipo !== 2) return;
  if (tipo === 2) {
    const cachos = [[10, 20, 5.5], [38, 20, 5.5]];
    for (let cy = 27; cy <= fim - 4; cy += 7) cachos.push([9.5, cy, 5], [38.5, cy, 5]);
    cachos.forEach(([x, y, r]) => circulo(g, cor, x, y, r));
    cachos.forEach(([x, y, r]) => risco(g, tom(cor, 1.3), .7, () => g.arc(x, y, r * .5, 1, 5)));
    return;
  }
  const onda = tipo === 1 ? 3.5 : 0;
  forma(g, cor, () => {
    g.moveTo(10, 20);
    g.bezierCurveTo(9 - onda, 30, 9 + onda, fim - 10, 8, fim);
    g.quadraticCurveTo(14, fim + 3, 19, fim - 3);
    g.lineTo(29, fim - 3);
    g.quadraticCurveTo(34, fim + 3, 40, fim);
    g.bezierCurveTo(39 - onda, fim - 10, 39 + onda, 30, 38, 20);
    g.closePath();
  });
}

// Topo e franja, por cima da testa.
function cabeloFrente(g, a, cor) {
  const tipo = a.cabelo;
  if (tipo === 4) { risco(g, "rgba(255,255,255,.4)", 1.6, () => g.arc(24, 21, 11, 3.9, 4.5)); return; }
  if (tipo === 3) {
    // linha do cabelo redonda, emendando no volume de trás
    forma(g, cor, () => {
      g.moveTo(10.6, 23); g.bezierCurveTo(8, 1, 40, 1, 37.4, 23);
      g.bezierCurveTo(36, 13, 31, 11.5, 24, 11.5); g.bezierCurveTo(17, 11.5, 12, 13, 10.6, 23);
    }, null);
    for (let i = 0; i < 9; i++) risco(g, tom(cor, 1.25), .55, () => g.arc(14 + i * 2.5, 9.5 - Math.sin(i / 8 * Math.PI) * 2.5, 1.1, i, i + 4));
    return;
  }
  if (tipo === 2) {
    const cachos = [[13, 15, 4.5], [18, 10.5, 5], [25, 9, 5.5], [31.5, 10.5, 5], [35.5, 15, 4.5]];
    cachos.forEach(([x, y, r]) => circulo(g, cor, x, y, r));
    cachos.forEach(([x, y, r]) => risco(g, tom(cor, 1.3), .7, () => g.arc(x, y, r * .5, 2, 6)));
    return;
  }
  forma(g, cor, () => {
    g.moveTo(10.5, 24); g.bezierCurveTo(7.5, 2, 40.5, 1, 37.5, 24);
    g.quadraticCurveTo(36.5, 16, 33, 13.5);
    if (tipo === 1) { g.quadraticCurveTo(29, 19, 24, 14.5); g.quadraticCurveTo(19, 20, 15, 16); }
    else g.bezierCurveTo(27, 18, 19, 17, 14.5, 15);
    g.quadraticCurveTo(12, 17, 10.5, 24); g.closePath();
  });
  risco(g, tom(cor, 1.35), 1.2, () => { g.moveTo(17, 10); g.quadraticCurveTo(23, 6.5, 31, 9); });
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

function oculos(g, tipo, tamanho, aro) {
  if (!tipo) return;
  const e = [1, .82, 1.2][tamanho], w = 4.6 * e, h = 3.6 * e, lente = "rgba(190,225,255,.22)";
  [18.5, 29.5].forEach((x, i) => {
    const lado = i ? 1 : -1;
    if (tipo === 1) oval(g, lente, x, 23.8, w, w * .9, aro);
    else if (tipo === 2) forma(g, lente, () => g.roundRect(x - w, 23.8 - h, w * 2, h * 2, 1.6), aro, 1.3);
    else if (tipo === 3) {
      forma(g, "#23232b", () => g.roundRect(x - w, 23.8 - h, w * 2, h * 2, [1.5, 1.5, 4, 4]), aro, 1.3);
      risco(g, "rgba(255,255,255,.55)", 1, () => { g.moveTo(x - w * .6, 23); g.lineTo(x - w * .2, 21.8); });
    } else if (tipo === 4) {
      forma(g, lente, () => { g.moveTo(x - lado * w, 22); g.quadraticCurveTo(x, 20, x + lado * (w + 1.8), 19.6); g.quadraticCurveTo(x + lado * w, 28, x, 23.8 + h); g.quadraticCurveTo(x - lado * w, 26.5, x - lado * w, 22); }, aro, 1.3);
    } else {
      forma(g, lente, () => { g.moveTo(x - w, 21); g.lineTo(x + w, 21); g.bezierCurveTo(x + w + .5, 25, x + w * .5, 23.8 + h + 1, x, 23.8 + h + .6); g.bezierCurveTo(x - w * .8, 23.8 + h, x - w - .5, 25, x - w, 21); }, aro, 1);
    }
  });
  risco(g, aro, 1.2, () => { g.moveTo(29.5 - w, 23); g.quadraticCurveTo(24, 21.6, 18.5 + w, 23); });
  risco(g, aro, 1.1, () => { g.moveTo(18.5 - w, 22.8); g.lineTo(10.8, 22); g.moveTo(29.5 + w, 22.8); g.lineTo(37.2, 22); });
}

function adesivo(g, tipo) {
  const x = 31.5, y = 51;
  if (tipo === 1) forma(g, "#e0413a", () => { g.moveTo(x, y + 4); g.bezierCurveTo(x - 7, y - 1, x - 3, y - 6, x, y - 2); g.bezierCurveTo(x + 3, y - 6, x + 7, y - 1, x, y + 4); }, TRACO, .8);
  if (tipo === 2) forma(g, "#f4c542", () => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.8 : 4.2, t = i * Math.PI / 5 - Math.PI / 2; g.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)); } g.closePath(); }, TRACO, .8);
  if (tipo === 3) {
    for (let i = 0; i < 5; i++) circulo(g, "#ee6fae", x + 2.4 * Math.cos(i * 1.257), y + 2.4 * Math.sin(i * 1.257), 1.8, TRACO, .6);
    circulo(g, "#f4c542", x, y, 1.5, null);
  }
  if (tipo === 4) ["#e0413a", "#f08a24", "#f4c542", "#3fae6a", "#2f7ee0", "#3f4fc4", "#8e62d9"].forEach((c, i) => risco(g, c, .75, () => g.arc(x, y + 2.5, 5.6 - i * .7, Math.PI, 0)));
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

  cabeloAtras(g, a, fio);

  // pernas e calçado
  [15.5, 25].forEach(px => bloco(g, calca, px, 55, 7.5, 12, 2));
  [18.5, 29.5].forEach(px => {
    oval(g, tenis, px, 68, 5.8, 3.2);
    if (a.calcado === 1) {
      [[-2, 67], [.5, 66.6], [3, 67.2]].forEach(([dx, fy]) => circulo(g, tom(tenis, .5), px + dx - .5, fy, .6, null));
      risco(g, tom(tenis, .5), 1, () => g.arc(px, 66.5, 3.6, 3.5, 5.9));
    } else risco(g, "rgba(255,255,255,.6)", .9, () => { g.moveTo(px - 3, 66.8); g.lineTo(px + 1.5, 66.2); });
  });

  // braços, mãos e tronco (jaleco sobre a blusa, ou scrub de manga curta)
  [[13 - d, 9 - d], [35 + d, 39 + d]].forEach(([ombro, punho]) => {
    const dentro = punho < 24 ? 2 : -2;
    const braco = (tinta) => forma(g, tinta, () => { g.moveTo(ombro, 40); g.quadraticCurveTo(punho - 3, 43, punho - 3, 54); g.lineTo(punho + 3, 55); g.quadraticCurveTo(punho + 3, 48, ombro + dentro, 45); g.closePath(); });
    braco(scrub ? pele : roupa);
    if (scrub) forma(g, roupa, () => { g.moveTo(ombro, 40); g.quadraticCurveTo(punho - 2, 42, punho - 2.5, 48); g.lineTo(punho + 3.2, 49); g.lineTo(ombro + dentro, 45); g.closePath(); });
    circulo(g, mao, punho, 56.5, 3);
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
    risco(g, cor("cracha"), 1.3, () => { g.moveTo(20, 37.5); g.lineTo(24, 51); g.lineTo(28, 37.5); });
    bloco(g, "#ffffff", 20.8, 50, 6.4, 8, 1);
    bloco(g, "#6aa7d8", 22.2, 51.5, 3.6, 3, .6, null);
    risco(g, "#8a98a5", .8, () => { g.moveTo(22.2, 56); g.lineTo(25.8, 56); });
  }

  const tubo = cor("esteto");
  if (tubo) {
    const caminho = () => {
      g.moveTo(19.5, 38); g.bezierCurveTo(13, 43, 13, 50, 16.5, 51);
      g.moveTo(28.5, 38); g.bezierCurveTo(35, 42, 34, 47, 30.5, 48);
    };
    risco(g, TRACO, 2.4, caminho);
    risco(g, tubo, 1.4, caminho);
    circulo(g, "#c9d2da", 16.8, 52.3, 2.9);
    circulo(g, "#8593a0", 16.8, 52.3, 1.1, null);
    circulo(g, "#c9d2da", 30.3, 48.2, 1.5);
  }
  adesivo(g, a.adesivo);

  // cabeça, com queixo mais marcado que um círculo
  [10.7, 37.3].forEach(px => { oval(g, pele, px, 24.5, 2.6, 3.4); risco(g, sombra, .8, () => g.arc(px, 24.5, 1.4, 1.5, 4.8)); });
  forma(g, pele, () => { g.moveTo(11, 20); g.bezierCurveTo(11, 4, 37, 4, 37, 20); g.bezierCurveTo(37, 30, 32, 36.5, 24, 36.5); g.bezierCurveTo(16, 36.5, 11, 30, 11, 20); });

  // rosto: olhos amendoados com a cor escolhida, sobrancelhas retas, sorriso leve
  [18.5, 29.5].forEach(px => {
    oval(g, "#ffffff", px, 23.8, 2.5, 1.55, null);
    circulo(g, cor("olhos"), px, 23.9, 1.4, null);
    circulo(g, "#140d0a", px, 23.9, .7, null);
    circulo(g, "#ffffff", px + .5, 23.4, .35, null);
    risco(g, TRACO, .9, () => { g.moveTo(px - 2.7, 23.3); g.quadraticCurveTo(px, 21.2, px + 2.7, 23.3); });
    risco(g, tom(pelo, .75), 1.25, () => { g.moveTo(px - 3, 20.2); g.quadraticCurveTo(px, 19, px + 3, 19.9); });
  });
  risco(g, sombra, 1, () => { g.moveTo(24.4, 24.5); g.lineTo(23.2, 28.6); g.lineTo(25, 29); });
  if (a.sardas) [[15, 27], [17, 28.2], [14.5, 29.2], [33, 27], [31, 28.2], [33.5, 29.2]].forEach(([i, j]) => circulo(g, tom(pele, .66), i, j, .45, null));

  if (a.barba === 1) for (let j = 29; j <= 35.5; j += 1.3) for (let i = 15; i <= 33; i += 1.6) {
    if (Math.abs(i - 24) > 11 - (j - 29) * .8 || (j < 33.5 && j > 30 && Math.abs(i - 24) < 3.5)) continue;
    circulo(g, "rgba(40,28,22,.38)", i + (Math.round(j) % 2) * .6, j, .4, null);
  }
  if (a.barba === 4) forma(g, pelo, () => { g.moveTo(11.3, 23); g.bezierCurveTo(11, 33, 16, 39, 24, 39); g.bezierCurveTo(32, 39, 37, 33, 36.7, 23); g.bezierCurveTo(34, 30, 30, 29, 24, 29.6); g.bezierCurveTo(18, 29, 14, 30, 11.3, 23); });
  if (a.barba === 3) forma(g, pelo, () => { g.moveTo(20.5, 34); g.quadraticCurveTo(24, 35.4, 27.5, 34); g.quadraticCurveTo(27, 38, 24, 38); g.quadraticCurveTo(21, 38, 20.5, 34); }, null);
  if (a.barba >= 2) forma(g, pelo, () => { g.moveTo(19.5, 31.6); g.quadraticCurveTo(21.5, 29.2, 24, 30.4); g.quadraticCurveTo(26.5, 29.2, 28.5, 31.6); g.quadraticCurveTo(24, 30.9, 19.5, 31.6); }, null);

  const batom = cor("batom");
  if (batom) forma(g, batom, () => { g.moveTo(21, 32.2); g.quadraticCurveTo(22.7, 31, 24, 31.8); g.quadraticCurveTo(25.3, 31, 27, 32.2); g.quadraticCurveTo(24, 35.2, 21, 32.2); }, null);
  risco(g, batom ? tom(batom, .7) : a.barba === 4 ? "#f3d6c6" : tom(pele, .55), 1, () => { g.moveTo(21, 32.2); g.quadraticCurveTo(24, 33.4, 27, 32.2); });

  cabeloFrente(g, a, fio);

  if (a.brinco) [10.6, 37.4].forEach(px => a.brinco === 1 ? risco(g, "#e8b23a", 1.1, () => g.arc(px, 29.6, 2.2, 0, 7)) : circulo(g, "#f4c542", px, 27.6, 1.1, TRACO, .5));

  if (a.mascara) {
    const alto = a.mascara === 1 ? 27 : 35.5, baixo = a.mascara === 1 ? 37 : 42.5;
    risco(g, "#6fb4da", .8, () => { g.moveTo(15, alto + 1); g.lineTo(11, 22.5); g.moveTo(33, alto + 1); g.lineTo(37, 22.5); });
    forma(g, "#a9dcf5", () => { g.moveTo(15, alto); g.quadraticCurveTo(24, alto - 2.5, 33, alto); g.lineTo(32, baixo - 3); g.quadraticCurveTo(24, baixo + 2, 16, baixo - 3); g.closePath(); });
    [3.5, 6].forEach(dy => risco(g, "#6fb4da", .7, () => { g.moveTo(16.5, alto + dy - 1); g.quadraticCurveTo(24, alto + dy - 2, 31.5, alto + dy - 1); }));
  }

  oculos(g, a.oculos, a.armacao, cor("corOculos"));
  chapeu(g, a.chapeu);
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
