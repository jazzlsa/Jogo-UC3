/* ---------------- Ranking ---------------- */
function numeros(itens) {
  return `<div class="numeros">${itens.map(([valor, rotulo]) => `<div><strong>${valor}</strong><span>${rotulo}</span></div>`).join("")}</div>`;
}

function jornadaHTML() {
  const c = lerCampanha();
  const h = c.historico;
  const melhor = h.length ? Math.max(...h.map(r => r.media)).toFixed(1) : "–";
  const geral = h.length ? (h.reduce((t, r) => t + r.media, 0) / h.length).toFixed(1) : "–";
  return `
    <section class="cartao">
      <p class="stage-kicker">Sua jornada no mapa</p>
      <h2>${c.atual.length ? `Fase ${c.fase} de ${totalFases()} · P${provaAtual(c.vencidos)}` : "Jogo zerado"}</h2>
      <div class="progresso"><i style="width:${(100 * c.vencidos.length / casesIndex.length).toFixed(1)}%"></i></div>
      ${numeros([[`${c.vencidos.length}/${casesIndex.length}`, "casos vencidos"], [geral, "média geral"], [melhor, "melhor fase"]])}
      ${h.length ? `<ol class="ranking-list">${h.slice().reverse().slice(0, 10).map((r, i, l) => {
        const antes = l[i + 1];
        const dif = antes ? r.media - antes.media : 0;
        return `<li class="ranking-item"><span class="ranking-pos">Fase ${r.fase}</span><span class="ranking-pontos ${r.passou ? "" : "reprovado"}">${r.media.toFixed(1)}</span><span class="ranking-meta">${dif > 0 ? "▲ " + dif.toFixed(1) + " · " : dif < 0 ? "▼ " + (-dif).toFixed(1) + " · " : ""}${new Date(r.data).toLocaleDateString("pt-BR")}</span></li>`;
      }).join("")}</ol>` : ""}
      ${c.atual.length ? "" : `<div class="actions"><button class="btn primary" data-ver-formatura>Ver minha formatura</button> <button class="btn ghost" data-recomecar>Recomeçar o mapa</button></div>`}
    </section>`;
}

function renderRanking() {
  const ranking = carregarRanking();
  const placar = placarHTML();
  return `
    ${jornadaHTML()}
    <section class="cartao">
      <p class="stage-kicker">Seus desafios</p>
      <h2>Notas</h2>
      <p class="stage-hint">Cada desafio sorteia ${DESAFIO_TAMANHO} casos e vira uma nota. Passa com ${NOTA_MINIMA_APROVACAO}.</p>
      ${ranking.length === 0 ? `<p class="vazio">Nenhum desafio concluído ainda. Comece em Jogar por casos, aba Desafio.</p>` : `
      <ol class="ranking-list">${ranking.map((r, i) => `
        <li class="ranking-item">
          <span class="ranking-pos">${i + 1}º</span>
          <span class="ranking-pontos ${r.passou ? "" : "reprovado"}">${r.notaFinal.toFixed(1)}${r.viaRecuperacao ? " (rec.)" : ""}</span>
          <span class="ranking-meta">${r.passou ? "Aprovado" : "Reprovado"} · ${r.acertos}/${r.nCasos} diagnósticos certos · ${new Date(r.data).toLocaleDateString("pt-BR")}</span>
        </li>`).join("")}</ol>`}
    </section>
    ${placar ? `<section class="cartao">${placar}</section>` : ""}`;
}

function wireRanking() {
  wirePlacar();
  const formatura = document.querySelector("[data-ver-formatura]");
  if (formatura) formatura.addEventListener("click", () => { state = { screen: "formatura" }; render(); });
  const recomecar = document.querySelector("[data-recomecar]");
  if (recomecar) recomecar.addEventListener("click", () => { recomecarCampanha(); render(); });
  const voltar = document.querySelector("[data-voltar-home]");
  if (voltar) voltar.addEventListener("click", voltarHome);
}

function comoJogarHTML() {
  const total = PONTOS_HIPOTESE_LISTADA + PONTOS_HIPOTESE_PRIMEIRO_LUGAR + PONTOS_DIAGNOSTICO_CERTO + PONTOS_CONDUTA_CERTA + PONTOS_EFICIENCIA_MAXIMO;
  const secao = (titulo, corpo) => `<section class="como-secao"><h2>${titulo}</h2>${corpo}</section>`;
  return `
    <p class="stage-kicker">Guia</p>
    <h1 class="stage-title">Como jogar</h1>
    <p class="stage-hint">Você é o médico(a). Cada caso é um paciente que chega com uma queixa.</p>
    ${secao("O atendimento", `<ol class="como-etapas"><li>Anamnese</li><li>Exame físico</li><li>Hipóteses</li><li>Exames complementares</li><li>Diagnóstico</li><li>Conduta</li></ol>
      <p>Dá para voltar e reler o que já descobriu. As hipóteses travam quando você avança para os exames. A barra de pontos de investigação é um orçamento: cada pergunta, manobra ou exame consome uma parte, e ela <strong>não vira nota</strong>.</p>
      <p>Quando travar, peça uma dica ao professor Burns. Dá para ligar e desligar o som.</p>`)}
    ${secao("O relógio", `<p>Cada caso, no mapa, por tema ou no desafio, tem <strong>15 minutos de consulta</strong>, o tempo que o SUS usa para marcar a agenda. O relógio corre 3 vezes mais rápido, então são 5 minutos de verdade, e continua contando se você sair.</p>`)}
    ${secao("A nota", `<table class="result-table">
        <tr><td>Hipótese certa entre as três escolhidas</td><td>+${PONTOS_HIPOTESE_LISTADA}</td></tr>
        <tr><td>Hipótese certa em 1º lugar</td><td>+${PONTOS_HIPOTESE_PRIMEIRO_LUGAR}</td></tr>
        <tr><td>Diagnóstico final certo</td><td>+${PONTOS_DIAGNOSTICO_CERTO}</td></tr>
        <tr><td>Conduta certa</td><td>+${PONTOS_CONDUTA_CERTA}</td></tr>
        <tr><td>Eficiência da investigação</td><td>até +${PONTOS_EFICIENCIA_MAXIMO}</td></tr>
        <tr class="total"><td>Total (equivale à nota 10)</td><td>${total}</td></tr>
      </table>
      <p>Eficiência é buscar os achados que importam e evitar os que só distraem.</p>`)}
    ${secao("Jogar no mapa", `<p>São ${totalFases()} fases de até 3 casos, na ordem das provas. Para avançar é preciso média ${NOTA_MINIMA_APROVACAO}; se não alcançar, a fase é sorteada de novo.</p>
      <p>Ande com as setas, WASD ou tocando no mapa, e entre nos prédios para atender. Para ir das Clínicas à Cidade Universitária, ou do HU ao ICB, vá até a placa do ônibus 701U-10. O mapa mostra onde estão os pacientes que faltam.</p>`)}
    ${secao("Jogar por casos", `<p>Escolha um caso por prova, tema ou área, e refaça os que errou.</p>
      <p>No <strong>Desafio</strong> são ${DESAFIO_TAMANHO} casos sorteados, e a média é a sua nota. Passa com ${NOTA_MINIMA_APROVACAO}. Com nota entre ${NOTA_MINIMA_PARA_RECUPERACAO} e ${NOTA_MINIMA_APROVACAO} há recuperação: ${RECUPERACAO_TAMANHO} casos difíceis, acertando ao menos ${RECUPERACAO_MINIMO_ACERTOS} diagnósticos.</p>`)}
    ${secao("Ranking", `<p>O <strong>ranking</strong> mostra sua evolução no mapa e nos desafios. Aparecer no ranking entre alunos é uma escolha sua: você entra com um apelido (cada um só pode ser de uma pessoa) e o seu boneco, e pode sair quando quiser, em <strong>Sair do ranking e apagar meus dados</strong>. Para o ranking vale a <strong>primeira vez</strong> que você fez cada caso, no mapa, por tema ou no desafio, mesmo que tenha sido antes de entrar. Você pode refazer e melhorar a sua nota, mas isso não muda o ranking.</p>`)}
    ${secao("Meu boneco e modo noturno", `<p>Em <strong>Meu boneco</strong> você escolhe pele, tipo e tamanho do cabelo, jaleco ou scrub, calçado, estetoscópio, crachá e outros adereços. O botão com a lua, no alto da tela, liga o modo noturno.</p>`)}
    ${secao("Conta", `<p>A conta é opcional e usa o login do Google, sem senha no jogo. Ela guarda seu lugar no ranking e o seu progresso, para você continuar em outro aparelho. Dá para jogar sem conta, e você pode apagar a sua a qualquer momento, na própria tela da conta.</p>`)}
    ${secao("Pesquisa", `<p>A conta e o ranking <strong>não têm nada a ver com a pesquisa</strong>. A participação na pesquisa será pelo ambiente da faculdade, só para quem assinar o TCLE e receber um código de participante. O login daqui não é usado nela, e você pode sair da pesquisa a qualquer momento.</p>`)}
    ${secao("Erro ou sugestão", `<p>Pelo botão laranja <strong>Erro ou sugestão</strong>, no rodapé da tela, você avisa um erro ou sugere uma melhoria, sobre um caso ou sobre o mapa, e pode anexar imagem ou PDF. Se quiser, assine com seu nome.</p>`)}`;
}

function renderMenu() {
  if (casesIndex.length === 0) {
    return `
      <p class="stage-kicker">Casos</p>
      <h1 class="stage-title">Nenhum caso disponível</h1>
      <p class="stage-hint">Não encontrei cases/index.json ou ele está vazio. Gere um caso com tools/generate_case.py ou confira o arquivo.</p>
      <div class="actions"><button class="btn ghost" data-voltar-home>Voltar</button></div>`;
  }
  const tab = state.menuTab || "prova";
  return `
    <div class="menu-tabs">
      <button class="menu-tab ${tab === "prova" ? "active" : ""}" data-tab="prova">Por prova/tema</button>
      <button class="menu-tab ${tab === "area" ? "active" : ""}" data-tab="area">Por área médica</button>
      <button class="menu-tab ${tab === "desafio" ? "active" : ""}" data-tab="desafio">Desafio</button>
    </div>
    ${tab === "desafio" ? renderDesafioMenu() : renderListaAgrupada(tab)}`;
}

/* Casos com prova:"Todas" (tema que cai em qualquer prova da UC3) entram em
   TODOS os grupos de prova existentes, em vez de formarem um grupo "Todas"
   isolado — assim quem filtra por P1, por exemplo, não perde esses temas. */
const faixaNota = n => n >= 10 ? "ouro" : n >= 8 ? "verde" : n >= 5 ? "amarelo" : "vermelho";

function renderListaAgrupada(tab) {
  const feitos = lerJSONLocal(FEITOS_KEY, {});
  const nErrados = casesIndex.filter(c => feitos[c.arquivo] && !feitos[c.arquivo].acertou).length;
  const soErrados = state.soErrados && nErrados > 0;
  const lista = soErrados ? casesIndex.filter(c => feitos[c.arquivo] && !feitos[c.arquivo].acertou) : casesIndex;
  const chave = tab === "area" ? "area" : "prova";
  const grupos = {};
  if (chave === "prova") {
    const provasReais = [...new Set(lista.map(c => c.prova).filter(p => p && p !== "Todas"))];
    // Só sobraram casos "Todas" no filtro: mostra num grupo próprio em vez de sumir.
    if (provasReais.length === 0) provasReais.push("Todas as provas");
    provasReais.forEach(p => { grupos[p] = []; });
    lista.forEach(c => {
      if (c.prova === "Todas") {
        provasReais.forEach(p => grupos[p].push(c));
      } else {
        const k = c.prova || "Sem categoria";
        (grupos[k] = grupos[k] || []).push(c);
      }
    });
  } else {
    lista.forEach(c => {
      const k = c[chave] || "Sem categoria";
      (grupos[k] = grupos[k] || []).push(c);
    });
  }
  const numeroDoTema = c => +(/^Tema (\d+)/.exec(c.tema) || [0, 999])[1];
  const ordem = { facil: 0, medio: 1, dificil: 2 };
  Object.values(grupos).forEach(g => g.sort((a, b) => numeroDoTema(a) - numeroDoTema(b) || ordem[a.dificuldade] - ordem[b.dificuldade]));
  const comCaso = new Set(casesIndex.map(numeroDoTema));
  const semCaso = Array.from({ length: Math.max(...comCaso) }, (_, i) => i + 1).filter(n => !comCaso.has(n));
  const cobertura = chave === "prova" ? `<p class="stage-hint">Temas com caso: ${comCaso.size} de ${Math.max(...comCaso)}${semCaso.length ? ` (ainda sem caso: ${semCaso.join(", ")})` : ""}.</p>` : "";
  const chaves = Object.keys(grupos).sort();
  return `
    <p class="stage-kicker">Escolha um caso</p>
    <h1 class="stage-title">Casos clínicos disponíveis</h1>
    <p class="stage-hint">Cada caso é independente, com seu próprio orçamento de pontos de investigação.</p>
    ${cobertura}
    <p class="stage-hint">Você já fez <strong>${casesIndex.filter(c => feitos[c.arquivo]).length} de ${casesIndex.length}</strong> casos. Ouro: nota 10. Verde: de 8 a 9,9. Amarelo: de 5 a 7,9. Vermelho: abaixo de 5. Todos podem ser refeitos.</p>
    ${nErrados > 0 ? `<div class="actions"><button class="btn ghost" data-so-errados>${soErrados ? "Ver todos os casos" : `Refazer os que errei (${nErrados})`}</button></div>` : ""}
    ${chaves.map(k => `
      <p class="group-title">${k}</p>
      <ul class="case-list">${grupos[k].map(c => `
        <li><button class="case-card ${feitos[c.arquivo] ? "feito " + faixaNota(feitos[c.arquivo].nota) : ""}" data-caso="${c.arquivo}">
          <span class="tema">${c.tema.startsWith("Caso extra") ? "Caso extra · " + c.area : c.tema}</span>
          <span class="meta">Dificuldade: ${c.dificuldade}${feitos[c.arquivo] ? ` · já feito · ${feitos[c.arquivo].acertou ? "acertou" : "revisar"}` : ""}</span>
          ${feitos[c.arquivo] ? `<span class="case-nota" title="Sua nota na última vez">${feitos[c.arquivo].nota.toFixed(1).replace(".", ",")}</span>` : ""}
        </button></li>
      `).join("")}</ul>
    `).join("")}
    <div class="actions"><button class="btn ghost" data-voltar-home>Voltar</button></div>`;
}

function renderDesafioMenu() {
  if (avaliacaoAtual && avaliacaoAtual.indice < avaliacaoAtual.arquivos.length) {
    const rotulo = avaliacaoAtual.tipo === "recuperacao" ? "Recuperação em andamento" : "Desafio em andamento";
    return `
      <p class="stage-kicker">${rotulo}</p>
      <h1 class="stage-title">Caso ${avaliacaoAtual.indice + 1} de ${avaliacaoAtual.arquivos.length}</h1>
      <div class="actions">
        <button class="btn primary" data-avaliacao-continuar>Continuar</button>
        <button class="btn ghost" data-avaliacao-abandonar>Abandonar</button>
      </div>`;
  }
  // "Todas" não vira uma opção própria no filtro — um caso com prova:"Todas"
  // já bate com qualquer prova específica escolhida (ver casesFiltrados()),
  // então só as provas "reais" (P1, P2, P3, P4...) aparecem na lista.
  const provas = [...new Set(casesIndex.map(c => c.prova).filter(p => p && p !== "Todas"))].sort();
  const temasDisponiveis = [...new Set(
    casesIndex.filter(c => !desafioFiltro.prova || c.prova === desafioFiltro.prova || c.prova === "Todas").map(c => c.tema)
  )].sort();
  const nCasos = casesFiltrados().length;

  return `
    <p class="stage-kicker">Desafio</p>
    <h1 class="stage-title">Teste seus conhecimentos</h1>
    <p class="stage-hint">Sorteia até ${DESAFIO_TAMANHO} casos aleatórios do banco filtrado abaixo (sem repetir). A média vira sua nota final, precisa de ${NOTA_MINIMA_APROVACAO} pra passar, igual UC3 de verdade.</p>
    <div class="desafio-filtros">
      <label class="desafio-filtro-label">Prova
        <select data-desafio-filtro-prova>
          <option value="">Todos os temas (qualquer prova)</option>
          ${provas.map(p => `<option value="${p}" ${desafioFiltro.prova === p ? "selected" : ""}>${p}</option>`).join("")}
        </select>
      </label>
      <label class="desafio-filtro-label">Tema
        <select data-desafio-filtro-tema>
          <option value="">Todos os temas</option>
          ${temasDisponiveis.map(t => `<option value="${t}" ${desafioFiltro.tema === t ? "selected" : ""}>${t}</option>`).join("")}
        </select>
      </label>
    </div>
    <p class="stage-hint">${nCasos} caso(s) disponível(is) com esse filtro.</p>
    <div class="actions">
      <button class="btn primary" data-desafio-iniciar ${nCasos === 0 ? "disabled" : ""}>Sortear novo desafio</button>
      <button class="btn ghost" data-voltar-home>Voltar</button>
    </div>`;
}
