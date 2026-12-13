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

function desenharAvatar(g, x, y, p, a) {
  const cor = chave => AVATAR_OPCOES.find(o => o[0] === chave)[2][a[chave]];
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
  const jaleco = "#ffffff", dobra = "#d5dfe6", tipo = a.cabelo;

  // cabelo que fica atrás
  const atras = camada();
  if (tipo === 1) atras.meio({ 5: 8, 6: 9, 7: 10, 8: 10, 9: 10, 10: 10, 11: 10, 12: 10, 13: 10, 14: 10, 15: 10, 16: 10, 17: 10, 18: 10, 19: 10, 20: 10, 21: 10, 22: 10, 23: 9, 24: 8 }, fio);
  if (tipo === 2) [[4, 8, 3.2], [19, 8, 3.2], [3, 13, 2.8], [20, 13, 2.8], [4, 18, 2.6], [19, 18, 2.6]].forEach(([cx, cy, r]) => atras.bola(cx, cy, r, fio));
  if (tipo === 3) atras.bola(11.5, 8, 11.2, fio);
  if (tipo === 4) atras.bola(11.5, 0, 3.6, fio);
  if (tipo === 5) atras.bola(20.5, 8, 2.6, fio).ret(20, 22, 9, 17, fio).ret(20, 21, 18, 19, fio);
  pintar(atras);

  // pernas e tênis
  pintar(camada().ret(7, 10, 30, 33, calca).ret(13, 16, 30, 33, calca));
  pintar(camada().ret(6, 10, 34, 35, tenis).ret(13, 17, 34, 35, tenis).ret(7, 8, 34, 34, "#ffffff").ret(15, 16, 34, 34, "#ffffff"));

  // braços, mãos e jaleco
  pintar(camada().ret(3, 5, 23, 26, jaleco).ret(18, 20, 23, 26, jaleco).ret(4, 5, 22, 22, jaleco).ret(18, 19, 22, 22, jaleco));
  pintar(camada().ret(3, 4, 27, 28, pele).ret(19, 20, 27, 28, pele));
  const corpo = camada().meio({ 21: 5, 22: 6, 23: 6, 24: 6, 25: 6, 26: 6, 27: 6, 28: 7, 29: 7 }, jaleco);
  corpo.ret(16, 17, 23, 29, dobra);
  corpo.meio({ 21: 3, 22: 2, 23: 2, 24: 1, 25: 1 }, blusa);
  [[8, 21], [9, 22], [9, 23], [10, 24], [10, 25], [11, 26], [15, 21], [14, 22], [14, 23], [13, 24], [13, 25], [12, 26]].forEach(([i, j]) => corpo.px(i, j, "#93a5b2"));
  corpo.ret(11, 11, 27, 29, "#b7c4cd").px(10, 28, "#7d909d");
  pintar(corpo);
  pintar(camada().ret(10, 13, 19, 20, pele).ret(10, 13, 20, 20, escura(pele, .82)), false);

  // estetoscópio: tubo grosso descendo dos dois lados e a peça redonda na ponta
  if (cor("esteto")) {
    const tubo = cor("esteto");
    pintar(camada().ret(7, 8, 20, 25, tubo).ret(8, 9, 26, 26, tubo).ret(15, 16, 20, 25, tubo), false);
    pintar(camada().arte(8, 27, [".mm.", "mnnm", "mnnm", ".mm."], { m: "#b9c6d1", n: "#3b4650" }));
  }

  // adesivo
  const ADESIVOS = [null,
    [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."],
    ["..m..", ".mmm.", "mmmmm", ".mmm.", "m...m"],
    [".q.q.", "qqmqq", ".mmm.", "qqmqq", ".q.q."],
    [".rrr.", "rmmmr", "mzzzm", "z...z"]];
  if (a.adesivo) pintar(camada().arte(13, 27, ADESIVOS[a.adesivo], { r: "#e0413a", m: "#f4c542", q: "#ee6fae", z: "#2f7ee0" }));

  // orelhas e cabeça
  pintar(camada().ret(3, 3, 12, 14, pele).ret(20, 20, 12, 14, pele));
  pintar(camada().meio({ 4: 4, 5: 6, 6: 7, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 7, 17: 7, 18: 6, 19: 4 }, pele));

  // rosto
  const sobr = escura(tipo === 6 ? "#4a2f22" : fio, .65);
  const rosto = camada().ret(6, 9, 9, 9, sobr).ret(14, 17, 9, 9, sobr);
  [7, 15].forEach(ex => rosto.ret(ex, ex + 1, 11, 13, "#221a17").px(ex, 11, "#ffffff"));
  rosto.ret(5, 6, 15, 15, "rgba(232,86,104,.45)").ret(17, 18, 15, 15, "rgba(232,86,104,.45)");
  rosto.ret(11, 12, 14, 14, escura(pele, .75));
  rosto.ret(10, 13, 16, 16, "#8c2f39").ret(11, 12, 17, 17, "#8c2f39").px(9, 15, "#8c2f39").px(14, 15, "#8c2f39");
  pintar(rosto, false);

  // cabelo da frente
  const frente = camada();
  const topo = () => frente.meio({ 2: 5, 3: 7, 4: 8, 5: 9, 6: 9 }, fio);
  if (tipo === 0 || tipo === 1 || tipo === 4 || tipo === 5) {
    topo().ret(3, 8, 7, 7, fio).ret(17, 20, 7, 7, fio).ret(3, 4, 8, 9, fio).ret(19, 20, 8, 9, fio);
    if (tipo === 1) frente.ret(2, 4, 10, 21, fio).ret(19, 21, 10, 21, fio);
    frente.ret(7, 10, 3, 3, "rgba(255,255,255,.3)");
    if (tipo === 5) frente.ret(20, 21, 6, 7, "#e8590c");
  }
  if (tipo === 2) [[5, 6, 2.8], [9, 3.5, 3], [14, 3.5, 3], [18, 6, 2.8], [3.5, 9, 2], [19.5, 9, 2]].forEach(([cx, cy, r]) => frente.bola(cx, cy, r, fio));
  if (tipo === 3) frente.meio({ 1: 5, 2: 7, 3: 9, 4: 9, 5: 9, 6: 9 }, fio).ret(3, 4, 7, 10, fio).ret(19, 20, 7, 10, fio);
  if (tipo === 6) pintar(camada().ret(7, 9, 6, 6, "rgba(255,255,255,.5)").px(6, 7, "rgba(255,255,255,.5)"), false);
  pintar(frente);

  // óculos
  if (a.oculos) {
    const aro = ["", "#c78a0e", "#1f63d6", "#111116"][a.oculos];
    const lentes = camada();
    [5, 13].forEach(ox => {
      if (a.oculos === 3) lentes.ret(ox, ox + 5, 10, 12, "#22222a").ret(ox + 1, ox + 4, 13, 13, "#22222a").px(ox + 1, 11, "#ffffff").px(ox + 2, 10, "#ffffff");
      else {
        lentes.ret(ox + 1, ox + 4, 10, 10, aro).ret(ox + 1, ox + 4, 14, 14, aro).ret(ox, ox, 11, 13, aro).ret(ox + 5, ox + 5, 11, 13, aro);
        if (a.oculos === 2) [[0, 10], [5, 10], [0, 14], [5, 14]].forEach(([dx, j]) => lentes.px(ox + dx, j, aro));
      }
    });
    lentes.ret(11, 12, 11, 11, aro).ret(3, 4, 11, 11, aro).ret(19, 20, 11, 11, aro);
    pintar(lentes, false);
  }

  // chapéu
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
