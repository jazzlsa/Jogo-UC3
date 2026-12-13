/* Ônibus 701U-10: desenho, pontos, previsão e viagem. */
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
