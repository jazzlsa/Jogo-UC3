/* Boneco do jogador (mapa e ranking) e modo noturno. O jaleco fica sempre. */
const AVATAR_KEY = "uc3-avatar";
const AVATAR_OPCOES = [
  ["pele", "Cor de pele", ["#c98e68", "#f6d3bd", "#e8b48f", "#a86b48", "#7d4a30", "#543020"], true],
  ["cabelo", "Cabelo", ["Curto", "Longo", "Cacheado", "Black power", "Coque", "Rabo de cavalo", "Careca"]],
  ["corCabelo", "Cor do cabelo", ["#4a2f22", "#141014", "#8a5a2b", "#e0b34a", "#b5452a", "#b9bcc2", "#d9559c", "#3a6fd8"], true],
  ["camisa", "Blusa", ["#1f8a70", "#2466c9", "#c0392b", "#7a4fc4", "#e8590c", "#e05a9b", "#26262e"], true],
  ["calca", "Calça", ["#3d4f6b", "#26262e", "#7b5a3c", "#2f6b4f", "#8e2f4f", "#8f98a5"], true],
  ["tenis", "Tênis", ["#26262e", "#f4f4f4", "#c0392b", "#2466c9", "#e05a9b"], true],
  ["chapeu", "Chapéu", ["Nenhum", "Touca cirúrgica", "Boné", "Gorro", "Capelo"]],
  ["oculos", "Óculos", ["Nenhum", "Redondo", "Quadrado", "Escuro"]],
  ["adesivo", "Adesivo no jaleco", ["Nenhum", "Coração", "Estrela", "Flor", "Arco-íris"]],
  ["esteto", "Estetoscópio", ["#4a5563", "#2466c9", "#d6457f", "#8e2f4f", ""], true],
];

function lerAvatar(texto) {
  if (texto === undefined) texto = localStorage.getItem(AVATAR_KEY);
  const n = String(texto || "").split("-");
  const a = {};
  AVATAR_OPCOES.forEach(([chave, , itens], i) => { const v = Number(n[i]); a[chave] = v >= 0 && v < itens.length ? Math.floor(v) : 0; });
  return a;
}
const textoAvatar = a => AVATAR_OPCOES.map(([chave]) => a[chave]).join("-");

/* O boneco é desenhado numa caixa de 48 x 72; chapéus passam um pouco acima. */
const TRACO = "#2a2320";

function escurecer(cor, f) {
  const n = parseInt(cor.slice(1), 16);
  return `rgb(${[16, 8, 0].map(b => Math.round(((n >> b) & 255) * f)).join(",")})`;
}

// Preenche e contorna o caminho descrito em f.
function forma(g, cor, f, traco = TRACO, grossura = 1.5) {
  g.beginPath(); f(); 
  if (cor) { g.fillStyle = cor; g.fill(); }
  if (traco) { g.strokeStyle = traco; g.lineWidth = grossura; g.stroke(); }
}
const circulo = (g, cor, x, y, r, traco, grossura) => forma(g, cor, () => g.arc(x, y, r, 0, 7), traco, grossura);
const oval = (g, cor, x, y, rx, ry, traco) => forma(g, cor, () => g.ellipse(x, y, rx, ry, 0, 0, 7), traco);
const bloco = (g, cor, x, y, w, h, r, traco) => forma(g, cor, () => g.roundRect(x, y, w, h, r), traco);
const risco = (g, cor, grossura, f) => forma(g, null, f, cor, grossura);

function cachos(g, cor, lista) {
  lista.forEach(([x, y, r]) => circulo(g, cor, x, y, r));
  lista.forEach(([x, y, r]) => circulo(g, cor, x, y, r - 1, null));
}

// Parte do cabelo que fica atrás da cabeça.
function cabeloAtras(g, tipo, cor) {
  if (tipo === 1) forma(g, cor, () => { g.moveTo(9, 20); g.bezierCurveTo(7, 34, 4, 42, 9, 47); g.quadraticCurveTo(16, 49, 18, 42); g.lineTo(30, 42); g.quadraticCurveTo(32, 49, 39, 47); g.bezierCurveTo(44, 42, 41, 34, 39, 20); g.closePath(); });
  if (tipo === 2) cachos(g, cor, [[10, 20, 6], [38, 20, 6], [9, 28, 5.5], [39, 28, 5.5], [11, 35, 5], [37, 35, 5]]);
  if (tipo === 3) cachos(g, cor, [[24, 8, 12], [13, 12, 10], [35, 12, 10], [8, 22, 8.5], [40, 22, 8.5], [11, 31, 7], [37, 31, 7]]);
  if (tipo === 4) circulo(g, cor, 24, 6, 7);
  if (tipo === 5) forma(g, cor, () => { g.moveTo(34, 12); g.bezierCurveTo(48, 12, 47, 28, 45, 36); g.quadraticCurveTo(43, 44, 38, 45); g.quadraticCurveTo(42, 34, 36, 26); g.closePath(); });
}

// Franja e topo, por cima da testa.
function cabeloFrente(g, tipo, cor) {
  if (tipo === 6) { risco(g, "rgba(255,255,255,.45)", 2.2, () => g.arc(24, 23, 11, 3.9, 4.5)); return; }
  if (tipo === 3) { cachos(g, cor, [[15, 13, 4.5], [21, 11, 4.5], [28, 11, 4.5], [34, 13, 4.5]]); return; }
  if (tipo === 2) { cachos(g, cor, [[13, 15, 5], [19, 11, 5.5], [27, 10, 5.5], [34, 13, 5.5]]); return; }
  forma(g, cor, () => {
    g.moveTo(10, 24); g.bezierCurveTo(8, 2, 40, 2, 38, 24);
    g.quadraticCurveTo(36, 17, 33, 15);
    if (tipo === 4 || tipo === 5) g.quadraticCurveTo(24, 12, 15, 16);
    else g.bezierCurveTo(29, 20, 18, 20, 14, 17);
    g.quadraticCurveTo(12, 19, 10, 24); g.closePath();
  });
  risco(g, "rgba(255,255,255,.28)", 1.8, () => { g.moveTo(16, 12); g.quadraticCurveTo(21, 8, 28, 9); });
  if (tipo === 5) circulo(g, "#e8590c", 37, 15, 2.6);
}

function chapeu(g, tipo) {
  const domo = (cor, baixo) => forma(g, cor, () => { g.moveTo(10, baixo); g.bezierCurveTo(9, -2, 39, -2, 38, baixo); g.quadraticCurveTo(24, baixo - 5, 10, baixo); });
  if (tipo === 1) {
    domo("#2fb5a8", 18);
    [[17, 8], [24, 5], [31, 9], [21, 11], [28, 12]].forEach(([x, y]) => circulo(g, "#d8f5f1", x, y, 1, null));
  }
  if (tipo === 2) {
    domo("#d33c34", 17);
    forma(g, "#8f231e", () => { g.moveTo(24, 13); g.quadraticCurveTo(44, 9, 46, 17); g.quadraticCurveTo(36, 17, 26, 17); g.closePath(); });
    circulo(g, "#8f231e", 24, 3, 2);
  }
  if (tipo === 3) {
    domo("#7a4fc4", 17);
    bloco(g, "#f4c542", 9, 13, 30, 6, 3);
    circulo(g, "#f4c542", 24, 0, 4.5);
  }
  if (tipo === 4) {
    bloco(g, "#23232b", 14, 8, 20, 9, 3);
    forma(g, "#31313d", () => { g.moveTo(4, 8); g.lineTo(24, 0); g.lineTo(44, 8); g.lineTo(24, 14); g.closePath(); });
    risco(g, "#f4c542", 1.8, () => { g.moveTo(24, 7); g.lineTo(40, 10); g.lineTo(40, 20); });
    circulo(g, "#f4c542", 40, 21, 2.4);
  }
}

function oculos(g, tipo) {
  if (!tipo) return;
  const aro = ["", "#c28b12", "#2466c9", "#15151a"][tipo];
  [18.5, 29.5].forEach(x => {
    if (tipo === 1) circulo(g, "rgba(190,225,255,.25)", x, 24, 4.8, aro, 1.6);
    else if (tipo === 2) bloco(g, "rgba(190,225,255,.25)", x - 4.8, 20.2, 9.6, 7.6, 2, aro);
    else {
      forma(g, "#23232b", () => g.roundRect(x - 5, 20.5, 10, 7.5, [2, 2, 5, 5]), aro);
      risco(g, "rgba(255,255,255,.6)", 1.2, () => { g.moveTo(x - 3, 23.5); g.lineTo(x - 1, 22); });
    }
  });
  risco(g, aro, 1.6, () => { g.moveTo(22.8, 23.5); g.quadraticCurveTo(24, 22.3, 25.2, 23.5); });
  risco(g, aro, 1.4, () => { g.moveTo(13.6, 23); g.lineTo(10.5, 22); g.moveTo(34.4, 23); g.lineTo(37.5, 22); });
}

function estetoscopio(g, cor) {
  if (!cor) return;
  const tubo = () => {
    g.moveTo(19, 39); g.bezierCurveTo(14, 44, 14, 50, 18, 52); g.moveTo(29, 39); g.bezierCurveTo(34, 43, 33, 48, 29, 49);
    g.moveTo(19, 39); g.quadraticCurveTo(24, 42, 29, 39);
  };
  risco(g, TRACO, 2.5, tubo);
  risco(g, cor, 1.3, tubo);
  circulo(g, "#c9d2da", 18.5, 53, 3.2);
  circulo(g, "#8593a0", 18.5, 53, 1.3, null);
  circulo(g, "#c9d2da", 29, 49, 1.6);
}

function adesivo(g, tipo) {
  const x = 31.5, y = 53;
  if (tipo === 1) forma(g, "#e0413a", () => { g.moveTo(x, y + 4); g.bezierCurveTo(x - 7, y - 1, x - 3, y - 6, x, y - 2); g.bezierCurveTo(x + 3, y - 6, x + 7, y - 1, x, y + 4); }, TRACO, 1);
  if (tipo === 2) forma(g, "#f4c542", () => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 2 : 4.6, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); }, TRACO, 1);
  if (tipo === 3) {
    for (let i = 0; i < 5; i++) circulo(g, "#ee6fae", x + 2.6 * Math.cos(i * 1.257), y + 2.6 * Math.sin(i * 1.257), 2, TRACO, .7);
    circulo(g, "#f4c542", x, y, 1.6, null);
  }
  if (tipo === 4) ["#e0413a", "#f4c542", "#2f7ee0"].forEach((c, i) => risco(g, c, 1.6, () => g.arc(x, y + 2, 5 - i * 1.5, Math.PI, 0)));
}

function desenharAvatar(g, x, y, p, a) {
  const cor = chave => AVATAR_OPCOES.find(o => o[0] === chave)[2][a[chave]];
  const pele = cor("pele"), fio = cor("corCabelo"), calca = cor("calca"), tenis = cor("tenis");
  const sombraPele = escurecer(pele, .8), jaleco = "#ffffff", dobra = "#dbe4ea";
  g.save();
  g.translate(x, y); g.scale(p / 4, p / 4);
  g.lineJoin = "round"; g.lineCap = "round";

  cabeloAtras(g, a.cabelo, fio);

  // pernas e tênis
  [15.5, 25].forEach(px => bloco(g, calca, px, 55, 7.5, 12, 2));
  [18.5, 29.5].forEach(px => { oval(g, tenis, px, 68, 6, 3.4); risco(g, "rgba(255,255,255,.55)", 1, () => { g.moveTo(px - 3, 67); g.lineTo(px + 1, 66.5); }); });

  // braços, mãos e jaleco
  [[13, 9], [35, 39]].forEach(([ombro, mao]) => {
    forma(g, jaleco, () => { g.moveTo(ombro, 40); g.quadraticCurveTo(mao - 3, 44, mao - 3, 54); g.lineTo(mao + 3, 55); g.quadraticCurveTo(mao + 3, 48, ombro + (mao < 24 ? 2 : -2), 45); g.closePath(); });
    circulo(g, pele, mao, 56.5, 3);
  });
  forma(g, jaleco, () => { g.moveTo(19, 37); g.quadraticCurveTo(12, 38, 12.5, 44); g.lineTo(11, 60); g.quadraticCurveTo(24, 64, 37, 60); g.lineTo(35.5, 44); g.quadraticCurveTo(36, 38, 29, 37); g.closePath(); });
  forma(g, dobra, () => { g.moveTo(31, 44); g.lineTo(35, 45); g.lineTo(36, 59); g.lineTo(31, 61); g.closePath(); }, null);
  bloco(g, pele, 21, 33, 6, 7, 2);
  forma(g, cor("camisa"), () => { g.moveTo(19.5, 37.5); g.lineTo(28.5, 37.5); g.lineTo(24, 49); g.closePath(); });
  forma(g, jaleco, () => { g.moveTo(19, 37); g.lineTo(24, 49); g.lineTo(17, 45); g.closePath(); });
  forma(g, jaleco, () => { g.moveTo(29, 37); g.lineTo(24, 49); g.lineTo(31, 45); g.closePath(); });
  risco(g, "#9aa9b5", 1, () => { g.moveTo(24, 49); g.lineTo(24, 62); });
  [53, 58].forEach(by => circulo(g, "#8fa0ad", 22, by, 1, null));
  bloco(g, null, 27.5, 55, 7, 4.5, 1, "#9aa9b5");

  estetoscopio(g, cor("esteto"));
  adesivo(g, a.adesivo);

  // cabeça
  [10.5, 37.5].forEach(px => { circulo(g, pele, px, 25, 3.2); circulo(g, sombraPele, px, 25, 1.2, null); });
  forma(g, pele, () => { g.moveTo(10.5, 21); g.bezierCurveTo(10.5, 3, 37.5, 3, 37.5, 21); g.bezierCurveTo(37.5, 32, 32, 36.5, 24, 36.5); g.bezierCurveTo(16, 36.5, 10.5, 32, 10.5, 21); });
  [15.3, 32.7].forEach(px => oval(g, "rgba(232,86,104,.3)", px, 29.3, 2.8, 1.7, null));
  [18.5, 29.5].forEach(px => {
    oval(g, "#fff", px, 24, 2.9, 3.4, null);
    oval(g, "#2a2320", px, 24.6, 2.1, 2.7, null);
    circulo(g, "#fff", px - .7, 23.5, .85, null);
    risco(g, TRACO, 1.3, () => g.arc(px, 24.4, 3.4, 3.9, 5.5));
    risco(g, escurecer(a.cabelo === 6 ? "#4a2f22" : fio, .65), 1.5, () => { g.moveTo(px - 2.8, 18.6); g.quadraticCurveTo(px, 17.2, px + 2.8, 18.6); });
  });
  risco(g, sombraPele, 1.3, () => { g.moveTo(23.2, 28.2); g.quadraticCurveTo(24.4, 29.2, 25.4, 28); });
  forma(g, "#8c2f39", () => { g.moveTo(20.5, 31); g.quadraticCurveTo(24, 36, 27.5, 31); g.quadraticCurveTo(24, 32.3, 20.5, 31); }, TRACO, .9);

  cabeloFrente(g, a.cabelo, fio);
  oculos(g, a.oculos);
  chapeu(g, a.chapeu);
  g.restore();
}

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
    <p class="stage-hint">É ele que anda pelo mapa e aparece ao lado do seu apelido no ranking. O jaleco vai sempre.</p>
    <div class="avatar-palco"><img src="${retratoAvatar(textoAvatar(a))}" alt="Seu boneco" data-avatar-img></div>
    ${AVATAR_OPCOES.map(([chave, rotulo, itens, ehCor]) => `
      <fieldset class="avatar-grupo"><legend>${rotulo}</legend>${itens.map((item, i) => ehCor
        ? `<button class="avatar-cor" style="--cor:${item}" data-av="${chave}" data-i="${i}" aria-pressed="${a[chave] === i}" aria-label="${item ? `${rotulo} ${i + 1}` : "Sem " + rotulo.toLowerCase()}">${item ? "" : "✕"}</button>`
        : `<button class="avatar-item" data-av="${chave}" data-i="${i}" aria-pressed="${a[chave] === i}">${item}</button>`).join("")}</fieldset>`).join("")}`;
}

function wireAvatar() {
  document.querySelectorAll("[data-av]").forEach(b => b.addEventListener("click", () => {
    const a = lerAvatar();
    a[b.dataset.av] = Number(b.dataset.i);
    localStorage.setItem(AVATAR_KEY, textoAvatar(a));
    document.querySelectorAll(`[data-av="${b.dataset.av}"]`).forEach(x => x.setAttribute("aria-pressed", x === b));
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
