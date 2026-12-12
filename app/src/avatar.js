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

// Linhas desenhadas por cima do boneco: [linha inicial, desenho].
const CABELOS = [
  [],
  [[5, [".kh.......hk", ".kh.......hk", ".khh.....hhk", ".hhh.....hhh", ".hh......hh.", ".hh......hh.", ".h........h."]]],
  [[0, ["..khkhhkhk..", ".khhhhhhhhk.", "khhhhhhhhhhk", "khhhsssshhhk", "khhsssssshhk", "khskssskshhk"]]],
  [[-2, ["...kkkkkk...", ".khhhhhhhhk.", "khhhhhhhhhhk", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhsssshhhh", "hhhsssssshhh", "khskssskshhk"]]],
  [[-2, ["....kkkk....", "...khhhhk..."]]],
  [[2, ["..........hh", "..........hh", "..........hh", "...........h", "..........hh", "..........hh", "..........h."]]],
  [[1, ["..kssssssk..", ".kssssssssk.", ".kssssssssk.", ".kssssssssk."]]],
];
const CHAPEUS = [
  [],
  [[-1, ["...kkkkkk...", "..kaaaaaak..", ".kaaaaaaaak.", ".kaaaaaaaak."]]],
  [[0, ["...kkkkkk...", "..kaaaaaak..", ".kaaaaaaaak.", ".kaaaabbbbbb"]]],
  [[-2, [".....bb.....", "....kbbk....", "..kaaaaaak..", ".kaaaaaaaak.", ".kbbbbbbbbk."]]],
  [[-1, [".kkkkkkkkkk.", "kkkkkkkkkkkk", "...kkkkkk.m.", "..........m.", "..........m."]]],
];
const CORES_CHAPEU = [{}, { a: "#2fb5a8" }, { a: "#d33c34", b: "#8f231e" }, { a: "#7a4fc4", b: "#f4c542" }, {}];
const OCULOS = [
  [],
  [[4, ["...i...i....", "..i.iii.i...", "...i...i...."]]],
  [[4, ["..jjj.jjj...", "..j.jjj.j...", "..jjj.jjj..."]]],
  [[5, ["..ffffffff..", "..fff..fff.."]]],
];
// n é o tubo, l a parte que encosta no paciente
const ESTETOSCOPIO = [8, ["...n....n...", "...n....n...", "...n....n...", "...n........", "..ll........"]];
const ADESIVOS = [
  null,
  ["r.r", "rrr", ".r."],
  [".m.", "mmm", "m.m"],
  ["q.q", ".m.", "q.q"],
  ["rrr", "mmm", "zzz"],
];

function lerAvatar(texto) {
  if (texto === undefined) texto = localStorage.getItem(AVATAR_KEY);
  const n = String(texto || "").split("-");
  const a = {};
  AVATAR_OPCOES.forEach(([chave, , itens], i) => { const v = Number(n[i]); a[chave] = v >= 0 && v < itens.length ? Math.floor(v) : 0; });
  return a;
}
const textoAvatar = a => AVATAR_OPCOES.map(([chave]) => a[chave]).join("-");

// Desenha na grade de 12 x 18 quadradinhos de lado p; chapéus passam um pouco acima.
function desenharAvatar(g, x, y, p, a) {
  const cor = chave => AVATAR_OPCOES.find(o => o[0] === chave)[2][a[chave]];
  const cores = { ...CORES, s: cor("pele"), h: cor("corCabelo"), g: cor("camisa"), p: cor("calca"), o: cor("tenis"),
    f: "#1b1b22", i: "#f4c542", j: "#3f8cf0", m: "#f4c542", r: "#e0413a", q: "#ee6fae", z: "#2f7ee0", ...CORES_CHAPEU[a.chapeu] };
  if (a.cabelo === 6) cores.t = "#8d5a40";
  const camada = (linhas, dx, dy) => sprite(g, linhas, x + dx * p, y + dy * p, p, cores);
  // careca: o cabelo da base vira pele
  camada(a.cabelo === 6 ? ESTUDANTE.map((l, j) => (j < 8 ? l.replace(/h/g, "s") : l)) : ESTUDANTE, 0, 0);
  [...CABELOS[a.cabelo], ...OCULOS[a.oculos], ...CHAPEUS[a.chapeu]].forEach(([linha, desenho]) => camada(desenho, 0, linha));
  if (cor("esteto")) {
    cores.n = cor("esteto"); cores.l = "#aab6c0";
    camada(ESTETOSCOPIO[1], 0, ESTETOSCOPIO[0]);
  }
  if (ADESIVOS[a.adesivo]) camada(ADESIVOS[a.adesivo], 7, 11);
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
