/* ---------------- Plantão: mapa 2D (protótipo) ----------------
   Outra porta de entrada pros mesmos casos: o jogador anda entre os lugares
   onde o estudante de Medicina da USP tem aula (ICB, FMUSP, HC, InCor) e
   resolve os casos de cada um.
   Usa funções e estado de engine.js (state, casesIndex, selecionarCaso...). */

// Chão: . = (ponte). Parede/prédio: #. Rio: ~. Móvel: m. Portas: I F H C U
// (entram no lugar) e S (sai pra cidade). B = Burns. 1 2 3 = onde estão os casos.
// Uma sala por tipo de lugar: parede do fundo alta, casos na linha 3, móveis
// abaixo e o corredor do meio sempre livre.
function sala(fileira1, fileira2) {
  return [
    "###############",
    "###############",
    "#.............#",
    "#..1...2...3..#",
    "#.............#",
    fileira1,
    "#.B...........#",
    fileira2,
    "#.............#",
    "#.............#",
    "#######S#######",
    "###############",
  ];
}
const AULA = sala("#...mmm.mmm...#", "#...mmm.mmm...#");
const LABORATORIO = sala("#..mmmm.mmmm..#", "#..mmmm.mmmm..#");
const ENFERMARIA = sala("#...m.m.m.m...#", "#.........mmm.#");

// Duas regiões ligadas só pelo ônibus. Prédios: retângulo em quadrados
// (x, y, w, h) e coluna da porta, que fica na última linha do retângulo.
// Prédio sem "porta" é só ponto de referência.
const ref = (zona, x, y, w, h, nome, alto, parede, lado, telhado, placa, janelas) =>
  ({ zona, x, y, w, h, estilo: { nome, alto, parede, lado, telhado, placa, janelas: janelas || "grade" } });
const area = (zona, x, y, w, h, nome, tipo) => ({ zona, x, y, w, h, estilo: { nome, alto: 0, placa: "#2f6b3a", tipo } });
const PREDIOS = [
  // Cidade Universitária, trecho leste (norte em cima): ICB II de um lado da
  // Av. Prof. Lineu Prestes, o ponto "Biomédicas" do outro.
  { zona: "butanta", porta: "I", x: 6, y: 1, w: 6, h: 2, dx: 8 },
  ref("butanta", 1, 3, 4, 2, "ICB IV", 26, "#d5d2c6", "#a8a598", "#bdbaac", "#4f6d5a", "fita"),
  ref("butanta", 1, 1, 4, 2, "ICB I", 34, "#d9d6cc", "#aaa79b", "#bcb9ad", "#4f6d5a", "fita"),
  area("butanta", 1, 9, 4, 3, "Praça do Pôr do Sol", "praca"),
  area("butanta", 10, 10, 6, 2, "Praça dos Museus", "praca"),
  // Trecho oeste: o HU, longe do ponto, e os vizinhos.
  { zona: "huRua", porta: "U", x: 1, y: 10, w: 5, h: 2, dx: 3, cima: true },
  ref("huRua", 6, 10, 3, 2, "ICB III", 24, "#d9d6cc", "#aaa79b", "#bcb9ad", "#4f6d5a", "fita"),
  ref("huRua", 9, 10, 3, 2, "Museu Anatomia", 24, "#efe6cf", "#c6bb9d", "#a75f45", "#7a5a3a", "arco"),
  ref("huRua", 13, 10, 3, 2, "Odontologia", 24, "#e6e9ec", "#b4bcc3", "#c9ced2", "#1f6fb2", "fita"),
  ref("huRua", 2, 2, 7, 3, "IPEN", 44, "#dcd9cf", "#aeaa9e", "#c4c0b3", "#54646d", "fita"),
  // Clínicas, vista da Av. Dr. Arnaldo com a Medicina de frente: o leste fica à
  // esquerda. Atrás, a R. Dr. Enéas; depois o Instituto Central, o ICr, IOT e IPq.
  { zona: "pinheiros", porta: "F", x: 7, y: 13, w: 5, h: 2, dx: 9 },
  { zona: "pinheiros", porta: "E", x: 3, y: 13, w: 2, h: 2, dx: 3 },             // ICESP
  { zona: "pinheiros", porta: "C", x: 1, y: 10, w: 3, h: 2, dx: 2, cima: true }, // InCor
  { zona: "pinheiros", porta: "H", x: 4, y: 6, w: 4, h: 2, dx: 5 },
  { zona: "pinheiros", porta: "R", x: 14, y: 6, w: 2, h: 2, dx: 14 },            // ICr
  { zona: "pinheiros", porta: "Q", x: 5, y: 2, w: 3, h: 2, dx: 6 },              // IPq
  { zona: "pinheiros", porta: "T", x: 8, y: 2, w: 3, h: 2, dx: 9 },              // IOT
  ref("pinheiros", 1, 13, 2, 2, "Emílio Ribas", 34, "#e8d9c4", "#bba98f", "#b96a47", "#7a3b2e", "arco"),
  ref("pinheiros", 5, 13, 2, 2, "Adolfo Lutz", 30, "#efe3c8", "#c3b596", "#a75f45", "#6a5a3a", "arco"),
  area("pinheiros", 7, 10, 5, 2, "SVO · no porão da Medicina", "porao"),
  ref("pinheiros", 13, 11, 2, 2, "Oscar Freire", 30, "#f0e2cd", "#c2b299", "#a75f45", "#7a5a3a", "arco"),
  ref("pinheiros", 1, 6, 2, 2, "Conv. Rebouças", 30, "#d5dde2", "#a7b1b8", "#c2cbd1", "#3f5d7a", "fita"),
  { zona: "pinheiros", porta: "D", x: 8, y: 6, w: 2, h: 2, dx: 8 },              // InRad
  ref("pinheiros", 11, 6, 2, 2, "Enfermagem", 30, "#efe0c8", "#c0b199", "#a75f45", "#7a3b2e", "arco"),
  area("pinheiros", 12, 1, 4, 3, "Atlética FMUSP · AAAOC", "campo"),
];
const RIO = { butanta: [], huRua: [], pinheiros: [] };
const ALTURA = { butanta: 13, huRua: 13, pinheiros: 20 };
const RUA = { butanta: [6, 7], huRua: [6, 7], pinheiros: [16, 17] }; // as duas pistas de cada avenida
// O 701U-10 não fica parado: o aluno vai até a placa (EMBARQUE), ele chega pela
// "pista", leva até o outro lado, para (CHEGADA) e vai embora.
// Placas onde se embarca; "para" são os destinos de cada uma.
const EMBARQUE = {
  pinheiros: [{ x: 11, y: 18, pista: 17, esquerda: false, para: ["butanta", "huRua"] }], // do outro lado da Dr. Arnaldo
  butanta: [
    { x: 10, y: 5, pista: 6, esquerda: true, para: ["huRua"] },      // na porta do ICB II
    { x: 10, y: 8, pista: 7, esquerda: false, para: ["pinheiros"] }, // do outro lado da rua
  ],
  huRua: [{ x: 5, y: 8, pista: 7, esquerda: false, para: ["butanta", "pinheiros"] }], // na porta do HU
};
// Onde o ônibus deixa o aluno. No ICB depende de que lado ele vem.
function chegada(origem, destino) {
  if (destino === "pinheiros") return { x: 11, y: 15, pista: 16, esquerda: true }; // na ponta da Medicina
  if (destino === "huRua") return { x: 5, y: 5, pista: 6, esquerda: true };        // do outro lado da rua do HU
  return origem === "huRua" ? EMBARQUE.butanta[1] : EMBARQUE.butanta[0];
}
const SEM_PLACA_DE_EMBARQUE = { pinheiros: [{ x: 11, y: 15 }], butanta: [], huRua: [{ x: 5, y: 5 }] };
const NOME_DESTINO = { butanta: "ICB II", huRua: "HU", pinheiros: "Clínicas" };
// Pontas da avenida que ligam os dois trechos da Cidade Universitária a pé.
const PASSAGENS = { butanta: { letra: "W", x: 0, para: "huRua", chega: 15 }, huRua: { letra: "X", x: 16, para: "butanta", chega: 1 } };

/* A Dr. Arnaldo não se atravessa pela rua: entra-se no metrô de um lado e sai-se
   do outro, sem pegar trem. */
const METRO = [{ x: 13, y: 15 }, { x: 13, y: 18 }];
const outraEntrada = p => METRO.find(m => m.y !== p.y);

// A porta fica na última linha do prédio; com "cima", na primeira.
function linhaDaPorta(p) { return p.cima ? p.y : p.y + p.h - 1; }

function montarRegiao(zona) {
  const g = Array.from({ length: ALTURA[zona] }, (_, y) => Array.from({ length: 17 }, (_, x) =>
    x === 0 || x === 16 || y === 0 || y === ALTURA[zona] - 1 ? "#" : RIO[zona].includes(x) && !RUA[zona].includes(y) ? "~" : "."));
  PREDIOS.filter(p => p.zona === zona).forEach(p => {
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) g[y][x] = "#";
    if (p.porta) g[linhaDaPorta(p)][p.dx] = p.porta;
  });
  const pas = PASSAGENS[zona];
  if (pas) [5, 8].forEach(y => { g[y][pas.x] = pas.letra; });
  EMBARQUE[zona].forEach(p => { g[p.y][p.x] = "O"; });
  if (zona === "pinheiros") METRO.forEach(p => { g[p.y][p.x] = "M"; });
  return g.map(l => l.join(""));
}

const LUGARES = {
  huRua: { nome: "Cidade Universitária · HU", mapa: montarRegiao("huRua"), zona: true },
  butanta: { nome: "Cidade Universitária · ICB", mapa: montarRegiao("butanta"), zona: true },
  pinheiros: { nome: "Clínicas · Av. Dr. Arnaldo", mapa: montarRegiao("pinheiros"), zona: true },
  icb: {
    nome: "ICB II · Cidade Universitária", sigla: "ICB", porta: "I", mapa: LABORATORIO, tipo: "bancada",
    areas: [], // só casos de microbiologia, marcados com "lugar": "icb" no cases/index.json
    fala: "No ICB você aprende quem são os bichos e como o corpo briga com eles. Escolha uma bancada.",
  },
  fmusp: {
    nome: "FMUSP · Faculdade de Medicina", sigla: "FMUSP", porta: "F", mapa: AULA, tipo: "bancada",
    areas: ["Patologia geral"],
    fala: "Aula de patologia. A lâmina não mente, mas só responde a quem sabe o que perguntar.",
  },
  hc: {
    nome: "Instituto Central · HC", sigla: "HC", porta: "H", mapa: ENFERMARIA, tipo: "leito",
    areas: null, // todas as áreas que não têm lugar próprio
    fala: "Pronto-socorro do HC. A cor da ficha diz o tamanho da encrenca.",
  },
  hu: {
    nome: "HU · Hospital Universitário", sigla: "HU", porta: "U", mapa: ENFERMARIA, tipo: "leito",
    areas: ["Gastroenterologia", "Cirurgia geral", "Ginecologia/Obstetrícia"],
    fala: "Enfermaria do HU. Escute o paciente antes de pedir a primeira tomografia.",
  },
  incor: {
    nome: "InCor", sigla: "InCor", porta: "C", mapa: ENFERMARIA, tipo: "leito",
    areas: ["Cardiologia", "Pneumologia"],
    fala: "Coração e pulmão. Aqui o tempo costuma ser curto.",
  },
  icesp: {
    nome: "ICESP · Instituto do Câncer", sigla: "ICESP", porta: "E", mapa: ENFERMARIA, tipo: "leito",
    areas: ["Oncologia"],
    fala: "Instituto do Câncer. Diagnóstico de tumor se fecha com tecido, não com palpite.",
  },
  iot: {
    nome: "IOT · Instituto de Ortopedia e Traumatologia", sigla: "IOT", porta: "T", mapa: ENFERMARIA, tipo: "leito",
    areas: ["Ortopedia"],
    fala: "Ortopedia. Examine o osso, mas não esqueça o paciente em volta dele.",
  },
  ipq: {
    nome: "IPq · Instituto de Psiquiatria", sigla: "IPq", porta: "Q", mapa: ENFERMARIA, tipo: "leito",
    areas: ["Psiquiatria"],
    fala: "Psiquiatria. Aqui a anamnese é o exame mais importante.",
  },
  inrad: {
    nome: "InRad · Instituto de Radiologia", sigla: "InRad", porta: "D", mapa: ENFERMARIA, tipo: "leito",
    areas: [], // recebe os casos dos temas de imagem (TEMAS_DE_IMAGEM)
    fala: "Instituto de Radiologia. Olhe a imagem inteira antes de procurar o que você espera ver.",
  },
  icr: {
    nome: "ICr · Instituto da Criança", sigla: "ICr", porta: "R", mapa: ENFERMARIA, tipo: "leito",
    areas: [], // recebe os pacientes pediátricos, de qualquer área
    fala: "Instituto da Criança. Criança não é adulto pequeno.",
  },
};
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
const burnsImg = new Image();
burnsImg.src = "assets/burns.png";
burnsImg.onload = () => desenharMapa();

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

/* ---------------- Fases ----------------
   Cada fase sorteia 3 casos (sem difícil nas primeiras fases), espalhados pelo mapa.
   Com média >= NOTA_MINIMA_APROVACAO eles saem do sorteio e vem a próxima fase;
   abaixo disso, a fase é sorteada de novo. Zera quem vence todos os casos.
   Vale só a primeira conclusão de cada caso na fase (rejogar não melhora). */
const CAMPANHA_KEY = "uc3-campanha";
const FASES_SEM_DIFICIL = 6;

// Radiografia, ultrassom, tomografia, ressonância, contraste e radioterapia.
const TEMAS_DE_IMAGEM = [2, 4, 5, 12, 56, 84];

function localDoCaso(c) {
  // Casos de microbiologia (bactérias, vírus, fungos) ficam no ICB mesmo se o paciente for criança.
  if (c.lugar && LUGARES[c.lugar]) return c.lugar;
  if (c.pediatrico) return "icr";
  if (TEMAS_DE_IMAGEM.includes(temaDoCaso(c))) return "inrad";
  return Object.keys(LUGARES).find(k => (LUGARES[k].areas || []).includes(c.area)) || "hc";
}

/* A campanha passa por TODOS os casos, 3 por fase, na ordem das provas e dos
   temas: primeiro os da P1, depois P2, P3 e P4. */
function temaDoCaso(c) { const m = /^Tema (\d+)/.exec(c.tema); return m ? +m[1] : null; }
function provaDoTema(n) { return n <= 22 ? 1 : n <= 42 ? 2 : n <= 68 ? 3 : 4; }
function totalFases() { return Math.ceil(casesIndex.length / 3); }

/* Mistura de dificuldade por fase: o começo não tem caso difícil. */
function niveisDaFase(fase) {
  if (fase <= FASES_SEM_DIFICIL) return ["facil", "medio", "medio"];
  return ["facil", "medio", "dificil"];
}

/* Prova em que o aluno está: a primeira que ainda tem caso por vencer. */
function provaAtual(vencidos) {
  const falta = casesIndex.filter(c => temaDoCaso(c) && !vencidos.includes(c.arquivo));
  return falta.length ? Math.min(...falta.map(c => provaDoTema(temaDoCaso(c)))) : 4;
}

function sortearFase(vencidos, fase) {
  const prova = provaAtual(vencidos);
  const escolhidos = [];
  const livre = c => !vencidos.includes(c.arquivo) && !escolhidos.includes(c);
  const daProva = casesIndex.filter(c => temaDoCaso(c) && provaDoTema(temaDoCaso(c)) === prova && livre(c))
    .sort((a, b) => temaDoCaso(a) - temaDoCaso(b));
  const janela = daProva.slice(0, 12); // primeiros temas que ainda faltam
  const extras = casesIndex.filter(c => !temaDoCaso(c)); // sem número de tema: servem em qualquer fase
  const ordem = { facil: 0, medio: 1, dificil: 2 };
  const maisFacil = lista => embaralhar(lista).sort((a, b) => ordem[a.dificuldade] - ordem[b.dificuldade])[0];
  niveisDaFase(fase).forEach(nivel => {
    for (const grupo of [janela, daProva, extras]) {
      const doNivel = grupo.filter(c => c.dificuldade === nivel && livre(c));
      if (doNivel.length) { escolhidos.push(embaralhar(doNivel)[0]); return; }
    }
    const outro = [daProva, extras, casesIndex].map(g => g.filter(livre)).find(g => g.length);
    if (outro) escolhidos.push(maisFacil(outro));
  });
  return escolhidos.map(c => c.arquivo);
}

function lerCampanha() {
  const c = lerJSONLocal(CAMPANHA_KEY, null) || { numero: 1, fase: 1, atual: [], notas: {}, vencidos: [], historico: [] };
  // Caso que saiu do índice numa atualização não pode travar a fase.
  c.atual = c.atual.filter(a => casesIndex.some(x => x.arquivo === a));
  if (!c.atual.length && casesIndex.length) {
    c.atual = sortearFase(c.vencidos, c.fase);
    c.notas = {};
    gravarJSONLocal(CAMPANHA_KEY, c);
  }
  return c;
}

/* Chamado pelo engine.js ao concluir um caso aberto pelo mapa. Devolve o texto
   que a tela de resultado mostra, ou "" se o caso não é desta fase. */
function registrarNotaFase(arquivo, nota) {
  const c = lerCampanha();
  if (!c.atual.includes(arquivo) || arquivo in c.notas) return "";
  c.notas[arquivo] = nota;
  const feitos = c.atual.filter(a => a in c.notas).length;
  if (feitos < c.atual.length) {
    gravarJSONLocal(CAMPANHA_KEY, c);
    return `Fase ${c.fase}: ${feitos} de ${c.atual.length} casos atendidos. Volte ao mapa para o próximo.`;
  }
  const media = c.atual.reduce((t, a) => t + c.notas[a], 0) / c.atual.length;
  const passou = media >= NOTA_MINIMA_APROVACAO;
  c.historico.push({ numero: c.numero, fase: c.fase, media: +media.toFixed(1), passou, data: Date.now() });
  const fase = c.fase;
  if (passou) { c.vencidos.push(...c.atual); c.fase++; }
  c.atual = sortearFase(c.vencidos, c.fase);
  c.notas = {};
  gravarJSONLocal(CAMPANHA_KEY, c);
  if (!passou) return `Fase ${fase}: média ${media.toFixed(1)}. Precisa de ${NOTA_MINIMA_APROVACAO} para avançar. Sorteamos novos casos.`;
  return c.atual.length ? `Fase ${fase} concluída com média ${media.toFixed(1)}! A fase ${c.fase} já está no mapa.`
                        : `Você zerou o jogo! Média da última fase: ${media.toFixed(1)}.`;
}

function recomecarCampanha() {
  const c = lerCampanha();
  gravarJSONLocal(CAMPANHA_KEY, { numero: c.numero + 1, fase: 1, atual: [], notas: {}, vencidos: [], historico: c.historico });
}

function casosPendentes() {
  const c = lerCampanha();
  return c.atual.filter(a => !(a in c.notas)).map(a => casesIndex.find(x => x.arquivo === a));
}

function tituloCarreira() {
  const c = lerCampanha();
  if (!c.atual.length) return "jogo zerado";
  return `P${provaAtual(c.vencidos)} · Fase ${c.fase}/${totalFases()} · ${Object.keys(c.notas).length}/${c.atual.length} atendidos`;
}

function avisoFase() {
  const nomes = [...new Set(casosPendentes().map(x => LUGARES[localDoCaso(x)].sigla))];
  return nomes.length ? `Casos desta fase em: ${nomes.join(", ")}.` : "Todos os casos vencidos. Recomece pela tela de Ranking.";
}

async function carregarLeitos() {
  const id = lugar;
  if (LUGARES[id].zona) return;
  const fila = casosPendentes().filter(c => localDoCaso(c) === id);
  const carregados = await Promise.all(fila.map(async c => {
    const caso = await (await fetch(`cases/${c.arquivo}`)).json();
    return { arquivo: c.arquivo, dificuldade: c.dificuldade, queixa: caso.queixa_principal, sexo: caso.paciente.sexo };
  }));
  if (lugar !== id) return; // saiu do lugar enquanto carregava
  leitos = carregados;
  desenharMapa();
  atualizarPainel();
}

// Onde estão os pacientes que faltam, pra ninguém rodar à toa.
function pacientesPorZona() {
  const zonas = { pinheiros: {}, butanta: {}, huRua: {} };
  casosPendentes().forEach(c => {
    const l = LUGARES[localDoCaso(c)], z = PREDIOS.find(p => p.porta === l.porta).zona;
    zonas[z][l.sigla] = (zonas[z][l.sigla] || 0) + 1;
  });
  return zonas;
}
const totalNaZona = z => Object.values(pacientesPorZona()[z]).reduce((a, b) => a + b, 0);
const ONDE_EMBARCAR = {
  pinheiros: () => "do outro lado da Av. Dr. Arnaldo (atravesse pelo metrô)",
  huRua: () => "na porta do HU",
  butanta: destino => destino === "huRua" ? "na porta do ICB II" : "do outro lado da rua do ICB II",
};

// Vale na rua e dentro dos prédios: sempre diz onde há paciente, aqui e longe.
const NOME_ZONA = { pinheiros: "nas Clínicas", butanta: "na Cidade Universitária, ICB II", huRua: "na Cidade Universitária, HU" };
function zonaAtual() {
  return LUGARES[lugar].zona ? lugar : PREDIOS.find(p => p.porta === LUGARES[lugar].porta).zona;
}
function avisoPacientes() {
  const zonas = pacientesPorZona(), aqui = zonaAtual();
  const lista = z => Object.entries(zonas[z]).map(([sigla, n]) => `${sigla} (${n})`).join(", ");
  const comoIr = z => LUGARES[lugar].zona ? ` · pegue o 701U-10 ${ONDE_EMBARCAR[aqui](z)}` : " · saia e pegue o 701U-10";
  const linhas = Object.keys(zonas).filter(z => lista(z)).sort(z => z === aqui ? -1 : 1)
    .map(z => z === aqui ? `<li><strong>Por aqui:</strong> ${lista(z)}</li>` : `<li><strong>Esperando ${NOME_ZONA[z]}:</strong> ${lista(z)}${comoIr(z)}</li>`);
  return linhas.length ? `<ul class="aviso-pacientes">${linhas.join("")}</ul>` : "";
}

// Seta amarela na placa do ônibus sempre que houver paciente em outro lugar.
function marcarPontoCerto(g) {
  if (onibus || viagem) return;
  EMBARQUE[lugar].forEach(p => {
    const destinos = p.para.filter(z => z !== lugar && totalNaZona(z));
    if (!destinos.length) return;
    const cx = (p.x + .5) * TILE, y = p.y * TILE - 30;
    const rotulo = destinos.map(d => `${NOME_DESTINO[d]} (${totalNaZona(d)})`).join(" · ");
    g.font = "bold 12px sans-serif"; g.textAlign = "center";
    const l = g.measureText(rotulo).width + 14;
    const x = Math.min(Math.max(cx, TILE + l / 2), 16 * TILE - l / 2);
    caixa(g, x - l / 2, y - 26, l, 20, 5, "#ffd84d");
    g.fillStyle = "#3a2d00"; g.fillText(rotulo, x, y - 12);
    g.fillStyle = "#ffd84d"; g.beginPath(); g.moveTo(cx - 9, y - 5); g.lineTo(cx + 9, y - 5); g.lineTo(cx, y + 8); g.fill();
    g.strokeStyle = "#8a6d00"; g.lineWidth = 1.5; g.stroke();
  });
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

/* Voz do próprio navegador (sem arquivo de áudio nem serviço externo). */
const VOZ_KEY = "uc3-plantao-voz";

function vozLigada() {
  return lerJSONLocal(VOZ_KEY, true);
}

function calar() {
  if (window.speechSynthesis) speechSynthesis.cancel();
}

// Nomes das vozes pt-BR do Edge e do Windows, por sexo.
const VOZES_DO_SEXO = { F: /francisca|thalita|maria|leila|google/i, M: /antonio|ant[oô]nio|daniel/i };

/* Prefere as vozes neurais ("Natural", disponíveis no Edge). Sem voz do sexo
   certo no aparelho, muda o tom pra diferenciar. */
function escolherVoz(sexo) {
  const todas = speechSynthesis.getVoices().filter(v => v.lang.replace("_", "-") === "pt-BR");
  const nota = v => (VOZES_DO_SEXO[sexo].test(v.name) ? 2 : 0) + (/natural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 1 : 0);
  return todas.sort((x, y) => nota(y) - nota(x))[0];
}

function falar(texto, sexo, tom) {
  if (!window.speechSynthesis || !vozLigada()) return;
  const fala = new SpeechSynthesisUtterance(texto.replace(/[“”"]/g, ""));
  fala.lang = "pt-BR";
  const voz = escolherVoz(sexo);
  if (voz) fala.voice = voz;
  if (!voz || !VOZES_DO_SEXO[sexo].test(voz.name)) fala.pitch = sexo === "M" ? .8 : 1.15;
  if (tom) fala.pitch = tom; // o Burns fala mais grave que os pacientes
  speechSynthesis.speak(fala);
}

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

/* Ônibus azul 701U-10, desenhado a partir do canto superior esquerdo. */
function desenharOnibus(g, x, y, esquerda) {
  sombra(g, x + 55, y + 48, 58);
  caixa(g, x, y, 112, 42, 8, "#1f5fbf");
  pintar(g, "#fff", x + 2, y + 27, 108, 4);
  for (let i = 0; i < 4; i++) caixa(g, x + (esquerda ? 28 : 8) + i * 20, y + 12, 17, 13, 2, "#bfe3f2");
  caixa(g, x + (esquerda ? 5 : 90), y + 12, 17, 24, 2, "#bfe3f2");
  g.fillStyle = "#fff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText("701U-10", x + (esquerda ? 66 : 46), y + 10);
  [x + 22, x + 88].forEach(rx => { bola(g, "#26292c", rx, y + 42, 9); bola(g, "#aab2b8", rx, y + 42, 4); });
}

function desenharPonto(g) {
  [...EMBARQUE[lugar], ...SEM_PLACA_DE_EMBARQUE[lugar]].forEach(p => {
    const px = p.x * TILE, py = p.y * TILE;
    pintar(g, "#55606a", px + 18, py - 4, 4, 36);
    caixa(g, px + 4, py - 16, 32, 18, 4, "#1f5fbf");
    g.fillStyle = "#fff"; g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText("🚌", px + 20, py - 3);
  });
}

// Posição do ônibus parado num ponto, com a porta da frente na placa.
function onibusNoPonto(zona, p) {
  return { zona, x: p.x * TILE - (p.esquerda ? 2 : 78), y: p.pista * TILE - 8, esquerda: p.esquerda, pista: p.pista };
}

/* Viagem entre as duas regiões. A paisagem é uma faixa comprida (campus, ponte
   sobre o rio, Pinheiros, Clínicas) e a câmera corre por ela. */
/* Paradas do 701U-10 (fonte: lavemoonibus.com.br, consultado em 12/2026). O
   primeiro nome é onde o aluno embarca; o último, onde desce. "rio" é a parada
   depois da qual o ônibus atravessa o Rio Pinheiros; "marcos", o que aparece na janela. */
const VIAGENS = {
  pinheiros: {
    titulo: "indo para as Clínicas", rio: 11,
    marcos: { 7: "butantan", 18: "calixto", 21: "araca", 22: "fmusp" },
    paradas: ["Biomédicas III", "Odontologia", "Biomédicas I e II", "Seade Etec", "Farmácia e Química II",
      "História e Geografia II", "Cultura Japonesa", "Instituto Butantan", "Academia de Polícia",
      "R. Alvarenga, 1676", "Av. Dr. Vital Brasil, 569", "Francisco Morato", "São Manuel", "Antônio Bicudo",
      "R. Teodoro Sampaio, 1881", "R. Teodoro Sampaio, 1633", "R. Teodoro Sampaio, 1459",
      "R. Teodoro Sampaio, 1111", "R. Teodoro Sampaio, 895", "R. Teodoro Sampaio, 637",
      "R. Teodoro Sampaio, 483", "Dr. Arnaldo", "Faculdade de Medicina da USP"],
  },
  butanta: {
    titulo: "indo para a Cidade Universitária", rio: 11,
    marcos: { 1: "araca", 5: "calixto", 24: "hu" },
    paradas: ["Av. Dr. Arnaldo, 188", "Cemitério do Araçá", "R. Card. Arcoverde, 103", "R. Card. Arcoverde, 508",
      "R. Card. Arcoverde, 950", "R. Card. Arcoverde, 1332", "R. Card. Arcoverde, 1674", "R. Card. Arcoverde, 2026",
      "Cristóvão Gonçalves", "Padre Carvalho", "R. Gilberto Sabino, 135", "R. Eugênio de Medeiros, 96",
      "Av. Dr. Vital Brasil, 334", "Pça. Vicente Rodrigues", "Av. Afrânio Peixoto, 401",
      "Av. Afrânio Peixoto, 157", "Educação", "CRUSP II", "História e Geografia I", "Farmácia e Química I",
      "Biblioteca de Farmácia e Química", "Rua do Lago", "Vila Indiana", "Pesquisas Nucleares",
      "Hospital Universitário II"],
  },
};
// Quem desce no ICB II salta antes do fim da linha.
VIAGENS.icb = {
  ...VIAGENS.butanta, marcos: { 1: "araca", 5: "calixto" },
  paradas: [...VIAGENS.butanta.paradas.slice(0, VIAGENS.butanta.paradas.indexOf("Biblioteca de Farmácia e Química") + 1), "Biomédicas · ICB II"],
};
// Dentro da Cidade Universitária, entre o HU e o ICB II.
VIAGENS.huIcb = { titulo: "indo para o ICB II", marcos: {}, paradas: ["Hospital Universitário", "Biomédicas · ICB II"] };
VIAGENS.icbHu = { titulo: "indo para o HU", marcos: {}, paradas: ["Biomédicas · ICB II", "Hospital Universitário"] };
const ENTRE_PARADAS = 220; // distância na paisagem
const MS_POR_PARADA = 550;

/* Ponte Estaiada ao fundo: mastro em X, pista suspensa e cabos amarelos. */
function desenharEstaiada(g, x, chao) {
  const topo = chao - 145, pista = chao - 42;
  g.lineCap = "round";
  g.strokeStyle = "#e0b63a"; g.lineWidth = 1.5;
  for (let i = 1; i <= 8; i++) {
    [-1, 1].forEach(lado => {
      g.beginPath(); g.moveTo(x + lado * 6, topo + i * 7); g.lineTo(x + lado * (30 + i * 24), pista); g.stroke();
    });
  }
  g.strokeStyle = "#8d959c"; g.lineWidth = 11;
  g.beginPath(); g.moveTo(x - 36, chao); g.lineTo(x + 18, topo); g.moveTo(x + 36, chao); g.lineTo(x - 18, topo); g.stroke();
  pintar(g, "#b9c0c5", x - 235, pista, 470, 8);
  g.lineCap = "butt";
}

function marco(g, tipo, x) {
  const legenda = nome => {
    g.font = "bold 13px sans-serif"; g.textAlign = "center";
    const l = g.measureText(nome).width + 16;
    caixa(g, x - l / 2, 124, l, 20, 5, "#24433d");
    g.fillStyle = "#fff"; g.fillText(nome, x, 138);
  };
  if (tipo === "fmusp") return desenharFachada(g, "F", x - 140, 160, 280, 120, 140);
  if (tipo === "hu") return desenharFachada(g, "U", x - 100, 160, 200, 120, 100);
  if (tipo === "butantan") {
    caixa(g, x - 80, 205, 160, 72, 4, "#e9dfc8");
    pintar(g, "#a4553f", x - 88, 195, 176, 14);
    for (let i = 0; i < 5; i++) pintar(g, "#5b86a3", x - 66 + i * 29, 224, 14, 26);
    g.strokeStyle = "#3f8f5a"; g.lineWidth = 7; g.lineCap = "round"; // a cobra do soro
    g.beginPath(); g.moveTo(x - 40, 185); g.bezierCurveTo(x - 15, 150, x + 5, 215, x + 38, 172); g.stroke();
    bola(g, "#3f8f5a", x + 40, 170, 7);
    g.lineCap = "butt";
    return legenda("Instituto Butantan");
  }
  if (tipo === "calixto") {
    ["#e8708a", "#f2c14e", "#4a83d6"].forEach((cor, i) => {
      const bx = x - 78 + i * 55;
      pintar(g, "#8a5a3b", bx + 4, 228, 4, 50); pintar(g, "#8a5a3b", bx + 38, 228, 4, 50);
      pintar(g, "#c98d4d", bx, 252, 46, 8);
      caixa(g, bx - 4, 214, 54, 18, 8, cor);
      pintar(g, "#fff", bx + 9, 214, 9, 18); pintar(g, "#fff", bx + 29, 214, 9, 18);
    });
    return legenda("Pça. Benedito Calixto");
  }
  // Cemitério do Araçá: muro, portão e ciprestes.
  [-70, -35, 40, 75].forEach(dx => { pintar(g, "#6b4a34", x + dx - 2, 250, 4, 20); caixa(g, x + dx - 9, 190, 18, 68, 9, "#3f6f4c"); });
  pintar(g, "#cfc8b8", x - 95, 245, 190, 32);
  caixa(g, x - 22, 222, 44, 55, 18, "#b7ad98");
  pintar(g, "#4a453c", x - 13, 240, 26, 37);
  legenda("Cemitério do Araçá");
}

/* A paisagem é uma faixa comprida, e a câmera corre por ela conforme as paradas. */
function desenharViagem(g, destino, avanco, t) {
  const { paradas, rio, marcos, titulo } = VIAGENS[destino];
  const total = paradas.length - 1;
  const volta = destino !== "pinheiros" && destino !== "huIcb"; // huIcb anda pra direita // pra Cidade Universitária ele anda para a esquerda; pra FM, para a direita
  const xDaParada = i => 340 + (volta ? total - i : i) * ENTRE_PARADAS;
  const fim = total * ENTRE_PARADAS + 680;
  const cam = (volta ? 1 - avanco : avanco) * total * ENTRE_PARADAS;
  const inicioRio = xDaParada(rio) + (volta ? -440 : -40), fimRio = inicioRio + 480;
  const naTela = (x, folga) => x > cam - folga && x < cam + 680 + folga;

  pintar(g, "#bfe3f2", 0, 0, 680, 480);
  g.save();
  g.translate(-cam, 0);
  pintar(g, "#c7e2b4", 0, 270, fim, 210);
  // São Paulo é prédio por todo lado: uma fileira ao fundo, outra na frente e poucas árvores.
  for (let i = 0; i * 46 < fim; i++) { // fundo, mais claro
    const x = i * 46;
    if (!naTela(x, 60) || (x > inicioRio - 40 && x < fimRio + 10)) continue;
    const alt = 80 + (i * 53) % 90;
    pintar(g, i % 2 ? "#a9c9d8" : "#9dbfd0", x, 272 - alt, 40, alt);
    for (let y = 280 - alt; y < 260; y += 18) pintar(g, "#cfe6ef", x + 8, y, 24, 6);
  }
  for (let i = 0; i * 75 < fim; i++) {
    const x = i * 75 + 30;
    if (!naTela(x, 80) || (x > inicioRio - 90 && x < fimRio + 60)) continue;
    if (i % 5 === 2) { arvore(g, x, 262); continue; }
    const alt = 70 + (i * 37) % 120;
    pintar(g, ["#d9a88c", "#e8e2d6", "#e6d3a3", "#c3b6d6", "#b7c4cc"][i % 5], x - 28, 277 - alt, 56, alt);
    pintar(g, "#6f7478", x - 30, 274 - alt, 60, 5);
    for (let y = 287 - alt; y < 258; y += 20) [-19, 7].forEach(dx => pintar(g, "#5b86a3", x + dx, y, 12, 11));
  }
  pintar(g, "#6fb0cf", inicioRio, 270, 480, 210); // o rio
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2;
  for (let x = inicioRio + 20; x < fimRio - 30; x += 70) {
    [290, 440].forEach((y, i) => { g.beginPath(); g.arc(x + i * 30 + (t / 40) % 20, y, 9, 0, Math.PI); g.stroke(); });
  }
  desenharEstaiada(g, inicioRio + 240, 270);
  Object.entries(marcos).forEach(([i, tipo]) => { if (naTela(xDaParada(+i), 240)) marco(g, tipo, xDaParada(+i)); });

  pintar(g, "#6f7478", 0, 330, fim, 80);
  for (let x = 0; x < fim; x += 110) pintar(g, "#f2e7a8", x, 368, 55, 6);
  [322, 408].forEach(y => { // guarda-corpo da ponte
    pintar(g, "#c9ced2", inicioRio - 20, y, 520, 9);
    for (let x = inicioRio - 10; x < fimRio + 20; x += 34) pintar(g, "#8d959c", x, y - 8, 6, 17);
  });
  g.fillStyle = "#14506a"; g.font = "bold 20px sans-serif"; g.textAlign = "center";
  g.fillText("RIO PINHEIROS", inicioRio + 240, 462);
  paradas.forEach((nome, i) => { // placas de ponto na calçada
    const x = xDaParada(i) + 70;
    if (!naTela(x, 20)) return;
    pintar(g, "#55606a", x - 2, 296, 4, 34);
    caixa(g, x - 9, 286, 18, 14, 3, "#1f5fbf");
  });
  g.restore();

  g.save();
  g.translate(340 - 112, 280 + Math.sin(t / 90) * 2);
  g.scale(2, 2);
  desenharOnibus(g, 0, 0, volta);
  g.restore();

  // Painel do ônibus: parada atual e quanto falta.
  const atual = Math.min(total, Math.round(avanco * total));
  caixa(g, 40, 18, 600, 96, 10, "#24433d");
  g.textAlign = "center";
  g.fillStyle = "#cfe3dd"; g.font = "13px sans-serif";
  g.fillText("701U-10 · " + titulo, 340, 40);
  g.fillStyle = "#f2c14e"; g.font = "bold 20px sans-serif";
  g.fillText(paradas[atual], 340, 66);
  g.fillStyle = "#cfe3dd"; g.font = "12px sans-serif";
  g.fillText(atual === 0 ? "embarcando" : atual === total ? "desça aqui" : "parada " + atual + " de " + total, 340, 86);
  pintar(g, "#7fa89c", 70, 99, 540, 3);
  for (let i = 0; i <= total; i++) bola(g, i <= atual ? "#f2c14e" : "#7fa89c", 70 + (volta ? total - i : i) * 540 / total, 100, 4);
}

let pularViagem = null; // encerra a viagem em andamento

/* Espera no ponto, o ônibus encosta, leva até a outra região e vai embora. */
/* Previsão do 701U-10 em cada ponto. O intervalo (20 a 30 min em dia útil) é o da
   linha de verdade; o horário é simulado, e um minuto do jogo dura um segundo.
   Verde: no horário. Laranja: atrasou alguns minutos, mas vem. */
const MINUTO_ONIBUS = 1000, NO_PONTO = 5000;
const previsoes = {};
function previsao(zona, p) {
  const chave = `${zona}:${p.x},${p.y}`, agora = Date.now();
  let v = previsoes[chave];
  if (!v || agora > v.chega + NO_PONTO) {
    const atraso = Math.random() < .3 ? 3 + Math.floor(Math.random() * 6) : 0;
    const min = v ? 20 + Math.floor(Math.random() * 11) : 2 + Math.floor(Math.random() * 20);
    v = previsoes[chave] = { chega: agora + (min + atraso) * MINUTO_ONIBUS, atrasado: atraso > 0, chave };
  }
  const min = Math.max(0, Math.ceil((v.chega - agora) / MINUTO_ONIBUS));
  return { ...v, min, texto: min ? min + " min" : "no ponto", cor: v.atrasado ? "#d9730d" : "#1e8e3e" };
}
const rumo = p => p.para.map(d => NOME_DESTINO[d]).join(" e ");
function horariosHTML() {
  if (!LUGARES[lugar].zona) return "";
  return `<p class="horarios"><strong>701U-10</strong>${EMBARQUE[lugar].map(p => {
    const v = previsao(lugar, p);
    return `<span>para ${rumo(p)} <b style="background:${v.cor}">${v.texto}</b>${v.atrasado && v.min ? " <em>atrasado</em>" : ""}</span>`;
  }).join("")}</p>${Object.keys(EMBARQUE).some(z => z !== lugar && totalNaZona(z)) ? '<p class="como-pegar">Tem paciente esperando longe daqui. Se quiser ir de ônibus, clique no ponto para esperar nele e pegar o ônibus a tempo.</p>' : ""}`;
}
// Placa com os minutos embaixo de cada ponto.
function marcarHorarios(g) {
  if (viagem) return;
  EMBARQUE[lugar].forEach(p => {
    const v = previsao(lugar, p), cx = (p.x + .5) * TILE, y = (p.y + 1) * TILE - 11;
    g.font = "bold 11px sans-serif"; g.textAlign = "center";
    const texto = v.texto;
    const l = g.measureText(texto).width + 12;
    caixa(g, cx - l / 2, y, l, 15, 5, v.cor);
    g.fillStyle = "#fff"; g.fillText(texto, cx, y + 11);
  });
}
// A cada segundo o relógio anda, na tela e nas placas.
let relogioOnibus = 0;
function ligarRelogioOnibus() {
  clearInterval(relogioOnibus);
  relogioOnibus = setInterval(() => {
    const quadro = document.querySelector("[data-horarios]");
    if (state.screen !== "mapa" || !quadro) return clearInterval(relogioOnibus);
    if (viagem) return;
    quadro.innerHTML = horariosHTML();
    desenharMapa();
  }, 1000);
}
// Parado no ponto, espera até o ônibus chegar; saindo da placa, desiste.
let esperaOnibus = 0;
function esperarOnibus(stop, destino) {
  clearInterval(esperaOnibus);
  const painel = document.querySelector("[data-painel]");
  const avisar = () => {
    if (state.screen !== "mapa" || viagem || jogador.x !== stop.x || jogador.y !== stop.y) return clearInterval(esperaOnibus);
    const v = previsao(lugar, stop);
    if (!v.min) { clearInterval(esperaOnibus); return chamarOnibus(destino, true); }
    if (!painel) return;
    painel.dataset.chave = "onibus";
    painel.innerHTML = `<div class="intro-panel"><p class="intro-panel-title">701U-10 para ${NOME_DESTINO[destino]}</p><p>Chega em <b style="color:${v.cor}">${v.min} min</b>${v.atrasado ? " (atrasado)" : ""}. Espere no ponto.</p></div>`;
    painel.hidden = false;
    painel.style.top = "auto"; painel.style.bottom = "8px";
  };
  desenharMapa();
  avisar();
  esperaOnibus = setInterval(avisar, 500);
}

function escolherDestino(stop) {
  const painel = document.querySelector("[data-painel]");
  if (!painel) return;
  painel.dataset.chave = "onibus";
  painel.innerHTML = '<div class="intro-panel"><p class="intro-panel-title">701U-10 · pra onde você vai?</p><div class="actions">' +
    stop.para.map(d => `<button class="btn primary" data-descer="${d}">${NOME_DESTINO[d]}${totalNaZona(d) ? " · " + totalNaZona(d) + (totalNaZona(d) > 1 ? " pacientes" : " paciente") : ""}</button>`).join(" ") + "</div></div>";
  painel.hidden = false;
  painel.style.top = "auto"; painel.style.bottom = "8px";
  painel.querySelectorAll("[data-descer]").forEach(b => b.addEventListener("click", () => chamarOnibus(b.dataset.descer)));
}

function chamarOnibus(escolhido, chegou) {
  if (viagem) return;
  const stop = EMBARQUE[lugar]?.find(p => p.x === jogador.x && p.y === jogador.y);
  if (!stop) return;
  if (!escolhido && stop.para.length > 1) { desenharMapa(); return escolherDestino(stop); }
  const origem = lugar, destino = escolhido || stop.para[0];
  if (!chegou && previsao(lugar, stop).min) return esperarOnibus(stop, destino);
  delete previsoes[previsao(lugar, stop).chave]; // este já passou
  const rota = destino === "pinheiros" ? "pinheiros"
    : origem === "pinheiros" ? (destino === "butanta" ? "icb" : "butanta")
    : destino === "butanta" ? "huIcb" : "icbHu";
  const g = document.querySelector("[data-mapa]").getContext("2d");
  const duracao = (VIAGENS[rota].paradas.length - 1) * MS_POR_PARADA;
  const parado = onibusNoPonto(origem, stop);
  const deFora = parado.esquerda ? 17 * TILE : -112;
  const ESPERA = 1200, ENCOSTA = 1800, SOBE = 600, SAI = 2200;
  // Na Dr. Arnaldo ele segue pra direita e sobe a Teodoro Sampaio; na Cidade
  // Universitária, só segue em frente. Cada ponto é o canto do ônibus.
  const trajeto = origem === "pinheiros"
    ? [[parado.x, parado.y], [13.2 * TILE - 56, parado.y], [14.7 * TILE - 56, 14 * TILE], [15.7 * TILE - 56, 9.5 * TILE]]
    : [[parado.x, parado.y], [parado.esquerda ? -130 : 17 * TILE, parado.y]];
  let inicio = Date.now(), naEstrada = 0;
  caminho = [];
  clearInterval(passoTimer);
  clearInterval(partida);
  onibus = null;
  calar();
  desenharMapa();
  const painel = document.querySelector("[data-painel]");
  if (painel) painel.hidden = true;
  const botao = document.querySelector("[data-onibus]");
  if (botao) botao.hidden = false;
  const chegar = () => {
    clearInterval(viagem);
    viagem = null;
    pularViagem = null;
    onibus = null;
    if (state.screen !== "mapa") return;
    lugar = destino;
    const desce = chegada(origem, destino);
    jogador = { x: desce.x - 1, y: desce.y }; // desce ao lado da placa
    leitos = [];
    onibus = onibusNoPonto(destino, desce);
    render();
    irEmbora();
  };
  pularViagem = chegar;
  viagem = setInterval(() => {
    if (state.screen !== "mapa") return chegar();
    const t = Date.now() - inicio;
    if (t < ESPERA + ENCOSTA + SOBE) {
      if (t >= ESPERA) {
        const falta = 1 - Math.min(1, (t - ESPERA) / ENCOSTA);
        onibus = { ...parado, x: parado.x + (deFora - parado.x) * falta * falta, levando: t > ESPERA + ENCOSTA + 200 };
        desenharMapa();
      }
      return;
    }
    if (t < ESPERA + ENCOSTA + SOBE + SAI) {
      const f = (t - ESPERA - ENCOSTA - SOBE) / SAI * (trajeto.length - 1), i = Math.floor(f), r = f - i;
      const [ax, ay] = trajeto[i], [bx, by] = trajeto[i + 1];
      onibus = { ...parado, x: ax + (bx - ax) * r, y: ay + (by - ay) * r, angulo: parado.esquerda ? 0 : Math.atan2(by - ay, bx - ax), levando: true, pista: by < ay ? 0 : parado.pista };
      desenharMapa();
      return;
    }
    if (!naEstrada) {
      naEstrada = Date.now();
      g.canvas.height = 480 * NITIDEZ; // a paisagem da viagem é mais baixa que os mapas
      falar(destino === "pinheiros" ? "Setecentos e um U, atravessando o Rio Pinheiros para as Clínicas." : "Setecentos e um U, para o " + NOME_DESTINO[destino] + ".", "F");
    }
    const e = Date.now() - naEstrada;
    if (e >= duracao + 700) return chegar(); // 0,7 s parado no destino
    g.setTransform(NITIDEZ, 0, 0, NITIDEZ, 0, 0);
    desenharViagem(g, rota, Math.min(1, e / duracao), e);
  }, 40);
}

function irEmbora() {
  clearInterval(partida);
  const inicio = Date.now(), x0 = onibus.x, sentido = onibus.esquerda ? -1 : 1;
  partida = setInterval(() => {
    const t = Date.now() - inicio - 700; // um instante parado enquanto o aluno desce
    if (state.screen !== "mapa" || !onibus) { clearInterval(partida); onibus = null; return; }
    if (t < 0) return;
    onibus.x = x0 + sentido * 0.00016 * t * t;
    if (onibus.x < -130 || onibus.x > 17 * TILE + 20) { clearInterval(partida); onibus = null; }
    desenharMapa();
  }, 40);
}

/* Parede do fundo (as duas primeiras linhas) e móveis de cada tipo de lugar. */
function enfeitarSala(g) {
  const T = TILE, [a, b] = PISOS[lugar];
  mapaAtual().forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c !== "#") {
      pintar(g, (x + y) % 2 ? a : b, x * T, y * T, T, T);
      pintar(g, "rgba(0,0,0,.05)", x * T, y * T + T - 1, T, 1);
      pintar(g, "rgba(0,0,0,.05)", x * T + T - 1, y * T, 1, T);
    }
  }));
  const parede = { icb: "#cfe0d5", fmusp: "#efe3c8", hc: "#d5e5ee", hu: "#e4e9d6", incor: "#efd9d6" }[lugar] || PISOS[lugar][1];
  pintar(g, degrade(g, 0, 0, 0, 2 * T, ["#fbfbf6", parede]), T, 0, 13 * T, 2 * T);
  pintar(g, "#8a6a52", T, 2 * T - 6, 13 * T, 6); // rodapé
  pintar(g, degrade(g, 0, 2 * T, 0, 2 * T + 14, ["rgba(0,0,0,.2)", "rgba(0,0,0,0)"]), T, 2 * T, 13 * T, 14);

  const janela = x => {
    caixa(g, x * T, 22, 2 * T, 46, 3, "#a9d8ee");
    bola(g, "#6cab6d", x * T + 18, 62, 11); bola(g, "#5f9c63", x * T + 36, 64, 9);
    pintar(g, "#fff", x * T + T - 1, 22, 3, 46); pintar(g, "#fff", x * T, 43, 2 * T, 3);
  };
  if (lugar === "fmusp") {
    // Lousa e tela de projeção com uma lâmina.
    caixa(g, 3.6 * T, 24, 4 * T, 46, 3, "#2f5d4a");
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.4;
    [[34, 70], [44, 52], [54, 90]].forEach(([y, w]) => { g.beginPath(); g.moveTo(3.9 * T, y); g.lineTo(3.9 * T + w, y); g.stroke(); });
    g.beginPath(); g.arc(6.7 * T, 47, 14, 0, Math.PI * 2); g.stroke();
    caixa(g, 8.2 * T, 22, 2.6 * T, 48, 2, "#fff");
    [[18, 40, 11, "#c0508a"], [44, 52, 14, "#d978a8"], [72, 38, 12, "#8e4fa3"], [86, 58, 7, "#c0508a"]].forEach(([dx, y, r, cor]) => bola(g, cor, 8.2 * T + dx, y, r));
    janela(1.3); janela(11.7);
  } else if (lugar === "icb") {
    // Prateleiras com vidraria e cartaz de célula.
    [1.4, 9.2].forEach(x => [40, 66].forEach(y => {
      pintar(g, "#8a6a52", x * T, y, 3.4 * T, 4);
      ["#4fb3a9", "#e8708a", "#f2c14e", "#7c8fd6", "#6cab6d"].forEach((cor, i) => {
        const fx = x * T + 10 + i * 26;
        pintar(g, "#e8f4f6", fx + 4, y - 18, 6, 8); caixa(g, fx, y - 12, 14, 12, 4, cor);
      });
    }));
    caixa(g, 5.8 * T, 24, 2.4 * T, 46, 3, "#fff");
    bola(g, "#bfe3d0", 7 * T, 47, 19); bola(g, "#7c8fd6", 7 * T + 4, 45, 7); bola(g, "#e8708a", 7 * T - 9, 54, 3);
  } else {
    // Enfermaria: janelas, relógio e identificação.
    janela(1.4); janela(11.6);
    bola(g, "#fff", 10 * T, 44, 15); g.strokeStyle = "#2f3f45"; g.lineWidth = 2;
    g.beginPath(); g.arc(10 * T, 44, 15, 0, Math.PI * 2); g.moveTo(10 * T, 34); g.lineTo(10 * T, 44); g.lineTo(10 * T + 8, 47); g.stroke();
    if (lugar === "incor") {
      caixa(g, 4.4 * T, 26, 3.4 * T, 42, 4, "#122a24");
      g.strokeStyle = "#5dffa0"; g.lineWidth = 2; g.beginPath(); g.moveTo(4.5 * T, 50);
      [0, 1, 2].forEach(i => [[12, 50], [18, 34], [24, 62], [30, 50], [42, 50]].forEach(([dx, y]) => g.lineTo(4.5 * T + i * 42 + dx, y)));
      g.stroke();
    } else {
      caixa(g, 4.8 * T, 28, 38, 38, 6, "#fff");
      pintar(g, "#d3453f", 4.8 * T + 15, 34, 8, 26); pintar(g, "#d3453f", 4.8 * T + 6, 43, 26, 8);
      caixa(g, 6.4 * T, 30, 1.8 * T, 34, 4, "#1f6fb2");
      g.fillStyle = "#fff"; g.font = "bold 20px sans-serif"; g.textAlign = "center";
      g.fillText(LUGARES[lugar].sigla, 7.3 * T, 54);
    }
  }

  // Móveis.
  const m = mapaAtual();
  m.forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c !== "m") return;
    const px = x * T, py = y * T;
    if (lugar === "fmusp") { // carteira, cadeira e, em algumas, colega assistindo
      caixa(g, px + 3, py + 4, T - 6, 17, 3, "#b98a5a");
      pintar(g, "#fff", px + 10, py + 8, 14, 9); pintar(g, "#7c8fd6", px + 12, py + 11, 10, 1.5);
      caixa(g, px + 9, py + 25, 22, 12, 4, "#4f6d8a");
      if ((x * 3 + y) % 4 === 0) {
        sprite(g, CABECA, px + 12, py + 16, 2, { h: ["#2a2320", "#8a5a2f", "#c9a04e"][x % 3] });
      }
    } else if (lugar === "icb") { // bancada com pia, frascos e microscópio
      pintar(g, "#6e7f86", px, py + 8, T, 24); pintar(g, "#dfe7e9", px, py + 4, T, 14);
      pintar(g, "rgba(0,0,0,.2)", px, py + 18, T, 2);
      if (x % 3 === 0) { caixa(g, px + 8, py - 4, 12, 14, 4, "#4fb3a9"); caixa(g, px + 24, py + 1, 9, 9, 3, "#e8708a"); }
      else if (x % 3 === 1) { caixa(g, px + 8, py + 7, 24, 9, 4, "#9fb7c0"); pintar(g, "#6e7f86", px + 19, py - 2, 3, 10); }
      else sprite(g, MICROSCOPIO, px + 10, py - 12, 2);
      pintar(g, "rgba(255,255,255,.35)", px + 6, py + 23, T - 12, 3);
    } else if (y === 7) { // posto de enfermagem
      pintar(g, "#7f9aa6", px, py + 10, T, 24); pintar(g, "#f2f5f6", px, py + 5, T, 9);
      if (x === 11) { caixa(g, px + 9, py - 8, 22, 15, 2, "#26363d"); pintar(g, "#7fd6c2", px + 12, py - 5, 16, 9); }
    } else { // leito vazio, suporte de soro e biombo
      sombra(g, px + 20, py + 37, 17);
      caixa(g, px + 5, py, 30, 8, 3, "#8fa3ad");
      caixa(g, px + 6, py + 6, 28, 30, 4, "#fff");
      caixa(g, px + 10, py + 8, 20, 8, 3, "#e8eef1");
      caixa(g, px + 7, py + 20, 26, 15, 3, "#b9d8c9");
      pintar(g, "#8fa3ad", px + 37, py - 8, 2, 38); caixa(g, px + 34, py - 12, 8, 11, 3, "#cfeaf3");
    }
  }));
  if (m[5].includes("m") && m[5].indexOf("m") === 4 && lugar !== "fmusp") {
    [4.95, 6.95, 8.95].forEach(x => { pintar(g, "#8fa3ad", x * T - 1, 5 * T - 10, 3, 44); pintar(g, "rgba(143,195,217,.55)", x * T + 1, 5 * T - 8, 7, 34); });
  }

  // Entrada e saída.
  pintar(g, "#2f7d4f", 6.6 * T, 9.55 * T, 1.8 * T, .4 * T);
  pintar(g, "#a9825a", 7 * T + 6, 10 * T + 4, T - 12, T - 4);
  // Plantas nos cantos.
  [[1, 2], [13, 2], [1, 9], [13, 9]].forEach(([x, y]) => {
    pintar(g, "#b96a47", x * T + 12, y * T + 24, 16, 13);
    bola(g, "#4f9a5b", x * T + 20, y * T + 16, 11); bola(g, "#62b06d", x * T + 13, y * T + 22, 7); bola(g, "#62b06d", x * T + 28, y * T + 21, 7);
  });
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
