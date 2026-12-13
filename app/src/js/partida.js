/* Embaralha um array in-place (Fisher-Yates). Usado pra randomizar a ordem
   de exibição de hipoteses/condutas — sem isso, a opção correta tende a
   ficar sempre na mesma posição (achado real: nos 21 casos atuais, tanto a
   hipótese quanto a conduta corretas estavam sempre no índice 0, dava pra
   "ganhar" só clicando na primeira opção sempre). Embaralhando aqui, uma
   vez por carregamento do caso, o problema fica resolvido de vez — pra
   qualquer caso, atual ou futuro, não importa a ordem em que foi escrito. */
function embaralharArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function chaveAndamento(arquivo, modoAvaliacao) {
  return `${modoAvaliacao || "livre"}:${arquivo}`;
}

function orcamentoPI(caso) {
  const itens = [...caso.anamnese, ...caso.exameFisico, ...caso.exames];
  const soma = lista => lista.reduce((t, it) => t + it.custo, 0);
  const total = soma(itens);
  const relevantes = soma(itens.filter(it => it.relevante));
  return Math.min(total, Math.max(Math.round(total * FRACAO_PI), relevantes + FOLGA_PI + Math.round(relevantes * FOLGA_PROPORCIONAL)));
}

/* ---------------- Tempo de consulta ----------------
   No mapa e no desafio, cada caso tem 15 minutos de relógio (o parâmetro de
   agenda do SUS), que correm 3x mais rápido: 5 minutos de verdade. A hora de
   início fica salva, então sair ou recarregar a página não zera o relógio. */
const CONSULTA_SEG = 15 * 60;
const RELOGIO_VELOCIDADE = 3;
const RELOGIOS_KEY = "uc3-relogios";

function ligarRelogio() {
  const chave = chaveAndamento(state.arquivo, state.modoAvaliacao);
  const relogios = lerJSONLocal(RELOGIOS_KEY, {});
  if (!relogios[chave]) { relogios[chave] = Date.now(); gravarJSONLocal(RELOGIOS_KEY, relogios); }
  state.cronometrado = true;
  state.relogioInicio = relogios[chave];
}

// Sem argumento de modo apaga só o caso; com prefixo, apaga a avaliação inteira.
function desligarRelogios(prefixo) {
  const relogios = lerJSONLocal(RELOGIOS_KEY, {});
  Object.keys(relogios).filter(k => k.startsWith(prefixo)).forEach(k => delete relogios[k]);
  gravarJSONLocal(RELOGIOS_KEY, relogios);
}

const segundosRestantes = () => Math.max(0, CONSULTA_SEG - (Date.now() - state.relogioInicio) / 1000 * RELOGIO_VELOCIDADE);
function textoRelogio() {
  const s = Math.ceil(segundosRestantes());
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

setInterval(() => {
  if (state.screen !== "game" || !state.cronometrado || STAGES[state.stageIdx] === "resultado") return;
  if (segundosRestantes() <= 0) {
    state.tempoEsgotado = true;
    state.dicaAberta = false;
    state.stageIdx = STAGES.indexOf("resultado");
    if (typeof calar === "function") calar();
    render();
    return;
  }
  const el = document.querySelector("[data-relogio]");
  if (el) {
    el.textContent = textoRelogio();
    el.parentElement.classList.toggle("acabando", segundosRestantes() <= 180);
  }
}, 200);

function salvarProgresso() {
  if (avaliacaoAtual && !avaliacaoAtual.salvo) gravarJSONLocal(AVALIACAO_KEY, avaliacaoAtual);
  else { try { localStorage.removeItem(AVALIACAO_KEY); } catch (e) { /* best-effort */ } }
  if (state.screen !== "game") return;
  const andamento = lerJSONLocal(ANDAMENTO_KEY, {});
  const chave = chaveAndamento(state.arquivo, state.modoAvaliacao);
  if (STAGES[state.stageIdx] === "resultado") delete andamento[chave];
  // Na apresentação nada foi revelado ainda: não há o que guardar.
  else if (state.stageIdx > 0) andamento[chave] = { ...state, versao: VERSAO_JOGO, decorrido: Date.now() - state.inicio };
  gravarJSONLocal(ANDAMENTO_KEY, andamento);
}

async function selecionarCaso(arquivo, modoAvaliacao) {
  const salvo = lerJSONLocal(ANDAMENTO_KEY, {})[chaveAndamento(arquivo, modoAvaliacao)];
  if (salvo && salvo.versao === VERSAO_JOGO) {
    state = { ...salvo, inicio: Date.now() - salvo.decorrido };
    ultimaEtapaRolada = null;
    ligarRelogio();
    render();
    return;
  }
  try {
    const res = await fetch(`cases/${arquivo}`);
    const caso = await res.json();
    embaralharArray(caso.hipoteses);
    embaralharArray(caso.condutas);
    // Itens de investigação também: nos arquivos os relevantes vêm no topo.
    embaralharArray(caso.anamnese);
    embaralharArray(caso.exameFisico);
    embaralharArray(caso.exames);
    caso.pi_inicial = orcamentoPI(caso);
    novoJogo(caso, modoAvaliacao || null, arquivo);
  } catch (e) {
    console.error(`Falha ao carregar cases/${arquivo}`, e);
  }
}

function novoJogo(caso, modoAvaliacao, arquivo) {
  state = {
    screen: "game",
    arquivo,
    caso,
    stageIdx: 0,
    pi: caso.pi_inicial,
    anamnesePicked: [],
    examePicked: [],
    hipotesesPicked: [],
    hipotesesTravadas: false,
    examesPicked: [],
    diagnostico: null,
    conduta: null,
    dicasReveladas: 0,
    dicaAberta: false,
    modoAvaliacao: modoAvaliacao || null, // null | "desafio" | "recuperacao"
    avaliacaoAplicada: false,
    mostrarRevisao: false,
    inicio: Date.now(),
    registrado: false,
  };
  ligarRelogio();
  render();
}

function voltarMenu() {
  // Quem entrou no caso pelo mapa volta pro hospital, não pra lista de casos.
  if (veioDoMapa) { state = { screen: "mapa" }; render(); return; }
  state = { screen: "menu", menuTab: state.menuTab || "prova" };
  render();
}

function voltarHome() {
  veioDoMapa = false;
  state = { screen: "home" };
  render();
}

/* ---------------- Desafio e Recuperação ----------------
   Um desafio sorteia DESAFIO_TAMANHO casos aleatórios (sem repetir); ao
   final, a nota é a MÉDIA das notas de cada caso (0-10, igual boletim da
   UC3) — precisa >= NOTA_MINIMA_APROVACAO pra passar. Reprovou? Pode fazer
   uma recuperação: RECUPERACAO_TAMANHO casos difíceis, precisa acertar o
   diagnóstico em pelo menos RECUPERACAO_MINIMO_ACERTOS pra passar — e, se
   passar, a nota final trava em NOTA_APROVACAO_RECUPERACAO (nunca mais que
   isso), do jeito que funciona recuperação de verdade. */
function embaralhar(lista) {
  return embaralharArray([...lista]);
}

/* Um caso com prova:"Todas" (tema que cai em qualquer prova da UC3) bate com
   QUALQUER filtro de prova selecionado, em vez de exigir um filtro "Todas"
   à parte — reflete o mesmo tema aparecendo em P1, P2, P3 e P4 ao mesmo
   tempo, não uma quinta categoria isolada. */
function casesFiltrados() {
  return casesIndex.filter(c =>
    (!desafioFiltro.prova || c.prova === desafioFiltro.prova || c.prova === "Todas") &&
    (!desafioFiltro.tema || c.tema === desafioFiltro.tema)
  );
}

function iniciarDesafio(tamanho) {
  desligarRelogios("desafio:");
  const pool = casesFiltrados();
  const escolhidos = embaralhar(pool).slice(0, Math.min(tamanho, pool.length));
  avaliacaoAtual = { tipo: "desafio", arquivos: escolhidos.map(c => c.arquivo), indice: 0, somaTotais: 0, acertos: 0, salvo: false };
  jogarProximaDaAvaliacao();
}

function iniciarRecuperacao(notaOriginal) {
  desligarRelogios("recuperacao:");
  const dificeis = embaralhar(casesIndex.filter(c => c.dificuldade === "dificil"));
  const resto = embaralhar(casesIndex.filter(c => c.dificuldade !== "dificil"));
  const escolhidos = [...dificeis, ...resto].slice(0, Math.min(RECUPERACAO_TAMANHO, casesIndex.length));
  avaliacaoAtual = { tipo: "recuperacao", arquivos: escolhidos.map(c => c.arquivo), indice: 0, somaTotais: 0, acertos: 0, salvo: false, notaOriginal };
  jogarProximaDaAvaliacao();
}

function jogarProximaDaAvaliacao() {
  if (!avaliacaoAtual || avaliacaoAtual.indice >= avaliacaoAtual.arquivos.length) return;
  selecionarCaso(avaliacaoAtual.arquivos[avaliacaoAtual.indice], avaliacaoAtual.tipo);
}

function notaDoTotal(total) {
  return total / DIVISOR_NOTA;
}

function carregarRanking() {
  try {
    const raw = localStorage.getItem(RANKING_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* localStorage indisponível — ranking fica vazio */ }
  return [];
}

function salvarResultadoRanking(entrada) {
  const ranking = carregarRanking();
  ranking.push(entrada);
  ranking.sort((a, b) => b.notaFinal - a.notaFinal);
  try { localStorage.setItem(RANKING_KEY, JSON.stringify(ranking.slice(0, 50))); } catch (e) { /* best-effort */ }
}
