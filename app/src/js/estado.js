/* ---------------- Jogo Clínico UC3 — constantes, estado e partida ----------------
   Mesmo motor do protótipo original (game/index.html), reorganizado para:
   - carregar casos de arquivos JSON em cases/ (via fetch) em vez de um
     objeto CASO fixo no código;
   - telas de início, seleção (por prova/tema, por área, desafio) e ranking;
   - um desafio de N casos vira uma "nota final" (média 0-10, como na UC3 de
     verdade) que decide aprovação, com direito a recuperação se reprovar.
   Esse arquivo é compartilhado, sem alteração, pelos três empacotamentos do
   jogo (Electron, Android/Capacitor e navegador comum) — por isso usa só
   fetch()/localStorage/DOM padrão, nada específico de plataforma. */

const STAGES = ["intro", "anamnese", "exame", "hipoteses", "exames", "diagnostico", "conduta", "resultado"];
const RANKING_KEY = "uc3-ranking-desafios";
const DESAFIO_TAMANHO = 10;
const RECUPERACAO_TAMANHO = 5;
const RECUPERACAO_MINIMO_ACERTOS = 3;
const NOTA_MINIMA_APROVACAO = 5;
const NOTA_APROVACAO_RECUPERACAO = 5; // nota final trava nesse valor se passar na recuperação, nunca mais que isso
const NOTA_MINIMA_PARA_RECUPERACAO = 3; // abaixo disso, reprovação direta: nem tem direito a fazer a recuperação

// Pontuação de cada caso, em pontos brutos (não na escala 0-10 ainda):
// diagnóstico e conduta certos pesam mais que a investigação em si, porque
// são a decisão final — quem acerta os dois já passa (empatam exatamente em
// NOTA_MINIMA_APROVACAO), mesmo sem listar a hipótese certa nem investigar
// com eficiência. Mas nenhum componente é obrigatório pra passar: a nota é
// sempre a soma direta das 5 partes, sem trava — quem tem uma investigação
// muito boa e lista a hipótese certa, por exemplo, pode passar mesmo errando
// o diagnóstico final, do mesmo jeito que quem acerta diagnóstico e conduta
// passa mesmo sem ter investigado bem. Ver DIVISOR_NOTA logo abaixo para a
// conversão pra escala 0-10.
const PONTOS_HIPOTESE_LISTADA = 20;
const PONTOS_HIPOTESE_PRIMEIRO_LUGAR = 10;
const PONTOS_DIAGNOSTICO_CERTO = 30;
const PONTOS_CONDUTA_CERTA = 30;
const PONTOS_EFICIENCIA_MAXIMO = 30;
const DIVISOR_NOTA = (PONTOS_HIPOTESE_LISTADA + PONTOS_HIPOTESE_PRIMEIRO_LUGAR + PONTOS_DIAGNOSTICO_CERTO + PONTOS_CONDUTA_CERTA + PONTOS_EFICIENCIA_MAXIMO) / 10; // 12

// Progresso salvo no aparelho: casos no meio (pra fechar o app ou sair do caso
// não zerar o PI já gasto), avaliação em andamento e resultado de cada caso.
const ANDAMENTO_KEY = "uc3-casos-andamento";
const AVALIACAO_KEY = "uc3-avaliacao-atual";
const FEITOS_KEY = "uc3-casos-feitos";
// Orçamento de PI como fração do custo de todos os itens do caso: sem folga
// pra pedir tudo, mas sempre cabe todo item relevante mais uma folga pra erro:
// FOLGA_PI fixo + FOLGA_PROPORCIONAL do custo dos relevantes (só com 6 pontos,
// em casos de exames caros o aluno não podia errar nenhuma pergunta).
const FRACAO_PI = 0.65;
const FOLGA_PI = 6;
const FOLGA_PROPORCIONAL = 0.25;

let casesIndex = [];
let state = { screen: "home" };

// Avaliação em andamento (desafio ou recuperação) — fica FORA de `state` de
// propósito: `state` é substituído por inteiro a cada novoJogo()/voltarMenu(),
// mas a avaliação precisa sobreviver a "pausar e voltar ao menu" no meio de
// um caso.
let avaliacaoAtual = null; // { tipo: "desafio"|"recuperacao", arquivos, indice, somaTotais, acertos, salvo, notaOriginal? }

// Filtro do Desafio (por prova e/ou tema) — também fora de `state` pelo mesmo
// motivo do avaliacaoAtual: precisa sobreviver a re-renders da tela de menu.
let desafioFiltro = { prova: null, tema: null };

// Última "etapa" (tela+fase) em que rolamos pro topo — usado só na tela de
// jogo, onde render() é chamado a cada clique (marcar um item de anamnese,
// abrir uma dica, etc.), não só ao trocar de etapa. Sem isso, qualquer clique
// jogava a página inteira lá pro topo de novo, mesmo sem mudar de tela.
let ultimaEtapaRolada = null;

async function boot() {
  try {
    const res = await fetch("cases/index.json");
    casesIndex = await res.json();
  } catch (e) {
    console.error("Falha ao carregar cases/index.json", e);
    casesIndex = [];
  }
  avaliacaoAtual = lerJSONLocal(AVALIACAO_KEY, null);
  if (sessionStorage.getItem("uc3-convidar") && placarURL() && !placarLocal()) state = { screen: "convite", etapa: "pergunta" };
  sessionStorage.removeItem("uc3-convidar");
  render();
  enviarFilaPesquisa();
  contaIniciar();
}
