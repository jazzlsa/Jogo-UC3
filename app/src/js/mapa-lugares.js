/* ---------------- Plantão: mapa 2D (protótipo) ----------------
   Outra porta de entrada pros mesmos casos: o jogador anda entre os lugares
   onde o estudante de Medicina da USP tem aula (ICB, FMUSP, HC, InCor) e
   resolve os casos de cada um.
   Usa o estado e as funções do jogo (state, casesIndex, selecionarCaso...). */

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
