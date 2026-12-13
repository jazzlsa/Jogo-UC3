/* Mapa: estado, movimento, portas, painel e teclado. */
const TILE = 40;
const NITIDEZ = 2;
const FILA_KEY = "uc3-plantao-filas-3";
const NIVEIS = ["facil", "medio", "dificil"];
const COR_GRAVIDADE = { facil: "#2e9e5b", medio: "#d99a1e", dificil: "#c8453b" };
const NOME_NIVEL = { facil: "fácil", medio: "médio", dificil: "difícil" };

let veioDoMapa = false;
// O jogo começa na porta da Faculdade de Medicina.
let lugar = "pinheiros";
let jogador = { x: 9, y: 15 };
let viagem = null; // ônibus chegando ou em viagem: o jogador não anda
let onibus = null; // ônibus desenhado no mapa: { zona, x, y, esquerda, pista, levando }
let partida = null;
let caminho = [];
let passoTimer = null;
let leitos = []; // casos do lugar atual, na ordem 1, 2, 3
function mapaAtual() {
  return LUGARES[lugar].mapa;
}

function posicaoDe(letra) {
  const m = mapaAtual();
  const y = m.findIndex(l => l.includes(letra));
  return { x: y < 0 ? -9 : m[y].indexOf(letra), y };
}

/* Os prédios são desenhados mais altos que o terreno. Para ninguém andar por cima
   deles, também fica fechado todo quadrado que o desenho cobre. Só se abre uma
   passagem onde, sem ela, uma porta ou um ponto ficaria sem acesso. */
const cobertosPorZona = {};
function cobertos(zona) {
  if (cobertosPorZona[zona]) return cobertosPorZona[zona];
  const mapa = LUGARES[zona].mapa, L = mapa[0].length, A = mapa.length;
  const tela = document.createElement("canvas");
  tela.width = L * TILE; tela.height = A * TILE;
  const g = tela.getContext("2d", { willReadFrequently: true });
  PREDIOS.filter(p => p.zona === zona && !(p.estilo && p.estilo.tipo)).forEach(p => predio25D(g, p));
  const px = g.getImageData(0, 0, tela.width, tela.height).data;
  const tampado = new Set();
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    if (mapa[y][x] !== ".") continue;
    let n = 0;
    for (let j = 2; j < TILE; j += 4) for (let i = 2; i < TILE; i += 4) if (px[((y * TILE + j) * tela.width + x * TILE + i) * 4 + 3] > 200) n++;
    if (n > 20) tampado.add(x + "," + y); // um quinto do quadrado já basta
  }
  // caminho mais barato (atravessando o mínimo de prédio) até cada porta e ponto
  const inicio = { pinheiros: [11, 15], butanta: [10, 5], huRua: [5, 5] }[zona];
  const passa = (x, y) => ".IFHCUQERTDSOWXM".includes(mapa[y]?.[x] || "#") && !(zona === "pinheiros" && RUA.pinheiros.includes(y));
  const custo = new Map([[inicio.join(","), 0]]), de = new Map(), fila = [inicio];
  while (fila.length) {
    const [x, y] = fila.shift();
    const viz = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    if (mapa[y][x] === "M") { const o = outraEntrada({ y }); viz.push([o.x, o.y]); }
    for (const [a, b] of viz) {
      if (!passa(a, b)) continue;
      const k = a + "," + b, c = custo.get(x + "," + y) + (tampado.has(k) ? 100 : 1);
      if (custo.has(k) && custo.get(k) <= c) continue;
      custo.set(k, c); de.set(k, x + "," + y); fila.push([a, b]);
    }
  }
  mapa.forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c === "." || c === "#" || c === "~") return;
    for (let k = x + "," + y; k; k = de.get(k)) tampado.delete(k);
  }));
  return (cobertosPorZona[zona] = tampado);
}

function livre(x, y) {
  if (LUGARES[lugar].zona && cobertos(lugar).has(x + "," + y)) return false;
  if (lugar === "pinheiros" && RUA.pinheiros.includes(y)) return false;
  return ".IFHCUQERTDSOWXM".includes(mapaAtual()[y]?.[x] || "#");
}

function vizinho(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

/* Pisar numa porta troca de lugar: entra no prédio, ou sai e reaparece na
   frente da porta por onde entrou. */
function conferirPorta() {
  const c = mapaAtual()[jogador.y][jogador.x];
  if (c === "M") { // mesma região: só muda de calçada, sem redesenhar a tela
    jogador = { x: jogador.x, y: outraEntrada(jogador).y };
    if (caminho[0]?.y === jogador.y && caminho[0]?.x === jogador.x) caminho.shift();
    desenharMapa();
    atualizarPainel();
    return false;
  }
  if (c === "S") {
    const porta = LUGARES[lugar].porta;
    const predio = PREDIOS.find(p => p.porta === porta);
    lugar = predio.zona;
    const p = posicaoDe(porta);
    jogador = { x: p.x, y: p.y + (predio.cima ? -1 : 1) };
  } else if (c === "W" || c === "X") {
    const pas = PASSAGENS[lugar];
    lugar = pas.para;
    jogador = { x: pas.chega, y: jogador.y };
    onibus = null;
  } else if (c === "O") {
    chamarOnibus();
    return true;
  } else {
    const destino = Object.keys(LUGARES).find(k => LUGARES[k].porta === c);
    if (!destino) return false;
    lugar = destino;
    jogador = { x: 7, y: 9 };
  }
  caminho = [];
  leitos = [];
  render();
  return true;
}

function renderMapa() {
  const m = mapaAtual();
  return `
    <div class="game-window">
      <div class="window-bar">
        <span class="window-title">${LUGARES[lugar].nome} · ${tituloCarreira()}</span>
      </div>
      <div class="scene">
        <div class="actions menu-topo"><button class="btn ghost" data-voltar-home>← Sair do mapa</button> <button class="btn ghost" data-ir-avatar>Meu boneco</button> <button class="btn ghost" data-voz>${vozLigada() ? "Voz ligada" : "Voz desligada"}</button></div>
        <p class="stage-hint"><strong>${avisoFase()}</strong></p>
        <p class="stage-hint">${LUGARES[lugar].zona ? "Ande com as setas ou WASD, ou toque no mapa. Entre pela porta. Pra pegar o 701U-10, vá até a placa do ponto e espere. " + ({ pinheiros: "O da Cidade Universitária fica do outro lado da Av. Dr. Arnaldo: atravesse pela entrada do metrô.", butanta: "Na porta do ICB II ele vai pro HU; do outro lado da rua, pras Clínicas.", huRua: "Na porta do HU ele vai pro ICB II ou pras Clínicas." }[lugar]) : "Chegue ao lado de um caso pra atender. Pra sair, use a porta."}</p>
        ${avisoPacientes()}
        <div data-horarios>${horariosHTML()}</div>
        <canvas data-mapa width="${m[0].length * TILE * NITIDEZ}" height="${m.length * TILE * NITIDEZ}" style="width:100%;height:auto;border-radius:8px;touch-action:manipulation;cursor:pointer"></canvas>
        ${LUGARES[lugar].zona ? '<div class="actions"><button class="btn primary" data-onibus hidden>Pular viagem</button></div>' : ""}
        <div data-painel aria-live="polite" style="position:fixed;left:8px;right:8px;margin:0 auto;max-width:520px;max-height:55vh;overflow:auto;z-index:20;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.3);background:var(--surface,#fff)" hidden></div>
      </div>
    </div>`;
}

function wireMapa() {
  veioDoMapa = true;
  caminho = [];
  document.querySelector("[data-voltar-home]").addEventListener("click", () => { calar(); voltarHome(); });
  document.querySelector("[data-ir-avatar]").addEventListener("click", () => { calar(); state = { screen: "avatar", volta: "mapa" }; render(); });
  const voz = document.querySelector("[data-voz]");
  voz.addEventListener("click", () => {
    gravarJSONLocal(VOZ_KEY, !vozLigada());
    calar();
    voz.textContent = vozLigada() ? "Voz ligada" : "Voz desligada";
  });
  document.querySelector("[data-mapa]").addEventListener("click", e => {
    const r = e.target.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * mapaAtual()[0].length);
    const y = Math.floor((e.clientY - r.top) / r.height * mapaAtual().length);
    if (viagem) return;
    const predio = LUGARES[lugar].zona && PREDIOS.find(p => p.porta && p.zona === lugar && x >= p.x && x < p.x + p.w && ((y >= p.y && y < p.y + p.h) || (p.cima && y === p.y - 1 && x === p.dx)));
    const alvo = predio ? { x: predio.dx, y: linhaDaPorta(predio) } : { x, y };
    const p = LUGARES[lugar].zona && EMBARQUE[lugar].find(q => x === q.x && (y === q.y || y === q.y - 1));
    const naPlaca = !!p;
    if (naPlaca && jogador.x === p.x && jogador.y === p.y) chamarOnibus();
    else if (naPlaca) andarAte(p.x, p.y);
    else andarAte(alvo.x, alvo.y);
  });
  const embarcar = document.querySelector("[data-onibus]");
  if (embarcar) embarcar.addEventListener("click", () => { if (viagem) pularViagem(); });
  desenharMapa();
  ligarRelogioOnibus();
  atualizarPainel();
  carregarLeitos().catch(e => console.error("Falha ao carregar os leitos", e));
}

/* Busca em largura até o ponto tocado; se ele não for chão (paciente, Burns),
   para no primeiro quadrado vizinho. */
function andarAte(x, y) {
  const alvo = { x, y };
  const chegou = p => livre(x, y) ? p.x === x && p.y === y : vizinho(p, alvo);
  const vistos = new Set([`${jogador.x},${jogador.y}`]);
  const filaBusca = [{ ...jogador, rota: [] }];
  while (filaBusca.length) {
    const p = filaBusca.shift();
    if (chegou(p)) { caminho = p.rota; seguirCaminho(); return; }
    const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }));
    if (mapaAtual()[p.y][p.x] === "M") vizinhos.push(outraEntrada(p)); // passagem por baixo da avenida
    for (const n of vizinhos) {
      const k = `${n.x},${n.y}`;
      if (!livre(n.x, n.y) || vistos.has(k)) continue;
      // Só passa pelo ponto quem tocou nele.
      const embarque = mapaAtual()[n.y][n.x] === "O";
      if (embarque && mapaAtual()[y]?.[x] !== "O") continue;
      vistos.add(k);
      filaBusca.push({ ...n, rota: [...p.rota, n] });
    }
  }
}

function seguirCaminho() {
  clearInterval(passoTimer);
  passoTimer = setInterval(() => {
    if (state.screen !== "mapa" || !caminho.length) { clearInterval(passoTimer); return; }
    jogador = caminho.shift();
    if (conferirPorta()) { clearInterval(passoTimer); return; }
    desenharMapa();
    atualizarPainel();
  }, 90);
}

function pacienteAoLado() {
  return leitos.findIndex((_, i) => vizinho(jogador, posicaoDe(String(i + 1))));
}

function atualizarPainel() {
  const painel = document.querySelector("[data-painel]");
  if (!painel) return;
  const i = pacienteAoLado();
  let chave = "vazio", html = "";
  if (i >= 0) {
    const p = leitos[i];
    chave = p.arquivo;
    html = `
      <div class="intro-panel">
        <p class="intro-panel-title">${LUGARES[lugar].tipo === "leito" ? "Leito" : "Paciente"} ${i + 1} · caso ${NOME_NIVEL[p.dificuldade]}</p>
        <p>${p.queixa}</p>
        <div class="actions"><button class="btn primary" data-atender>Atender (Enter)</button></div>
      </div>`;
  } else if (vizinho(jogador, posicaoDe("B"))) {
    chave = "burns";
    html = burnsPopHTML({ who: LUGARES[lugar].nome, texto: LUGARES[lugar].fala }, false);
  }
  if (painel.dataset.chave === chave) return;
  painel.dataset.chave = chave;
  painel.innerHTML = html;
  painel.hidden = !html;
  // Do lado oposto ao do jogador, pra não cobrir quem está falando.
  const emCima = jogador.y >= 6;
  painel.style.top = emCima ? "8px" : "auto";
  painel.style.bottom = emCima ? "auto" : "8px";
  calar();
  if (i >= 0) falar(leitos[i].queixa, leitos[i].sexo);
  else if (chave === "burns") falar(LUGARES[lugar].fala, "M");
  const atender = painel.querySelector("[data-atender]");
  if (atender) atender.addEventListener("click", () => atenderLeito(i));
}

function atenderLeito(i) {
  calar();
  selecionarCaso(leitos[i].arquivo, null);
}

document.addEventListener("keydown", e => {
  if (state.screen !== "mapa" || viagem) return;
  const dir = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[e.key.toLowerCase()];
  if (dir) {
    e.preventDefault();
    caminho = [];
    const x = jogador.x + dir[0], y = jogador.y + dir[1];
    if (!livre(x, y)) return;
    jogador = { x, y };
    if (conferirPorta()) return;
    desenharMapa();
    atualizarPainel();
  } else if (e.key === "Enter" && pacienteAoLado() >= 0 && !e.target.closest("button")) {
    atenderLeito(pacienteAoLado());
  }
});
