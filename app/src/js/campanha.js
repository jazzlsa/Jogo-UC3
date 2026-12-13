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

/* Chamado pela tela do caso ao concluir um caso aberto pelo mapa. Devolve o texto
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
