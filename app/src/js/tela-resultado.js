/* Fim do caso: nota, revisão detalhada e resultado de desafio/recuperação. */
/* Eficiência da investigação: NÃO é mais "quanta nota sobrou" (isso premiava
   quem não perguntava nada e não examinava nada, mesmo acertando tudo no
   chute — ganhava o bônus cheio do mesmo jeito). Agora é baseada em quantos
   dos itens REALMENTE relevantes do caso foram investigados, descontando
   itens irrelevantes escolhidos — precisa investigar direito pra pontuar
   aqui, não só evitar gastar. */
function calcularEficiencia(caso) {
  const todos = [
    ...caso.anamnese.map((it, i) => ({ it, escolhido: state.anamnesePicked.includes(i) })),
    ...caso.exameFisico.map((it, i) => ({ it, escolhido: state.examePicked.includes(i) })),
    ...caso.exames.map((it, i) => ({ it, escolhido: state.examesPicked.includes(i) })),
  ];
  const relevantes = todos.filter(x => x.it.relevante);
  const relevantesEscolhidos = relevantes.filter(x => x.escolhido).length;
  const irrelevantesEscolhidos = todos.filter(x => !x.it.relevante && x.escolhido).length;

  const cobertura = relevantes.length > 0 ? relevantesEscolhidos / relevantes.length : 1;
  const bruto = cobertura * PONTOS_EFICIENCIA_MAXIMO - irrelevantesEscolhidos * (PONTOS_EFICIENCIA_MAXIMO * 0.1);
  return Math.max(0, Math.round(bruto));
}

function renderResultado() {
  const caso = state.caso;
  const diagCorretoIdx = caso.hipoteses.findIndex(h => h.correta);
  const hipListaCerta = state.hipotesesPicked.includes(diagCorretoIdx);
  const hipPrimeiraCerta = state.hipotesesPicked[0] === diagCorretoIdx;
  const diagCerto = state.diagnostico === diagCorretoIdx;
  const condutaCerta = caso.condutas[state.conduta]?.correta;

  const pts = {
    hip: hipListaCerta ? PONTOS_HIPOTESE_LISTADA : 0,
    hip1: hipPrimeiraCerta ? PONTOS_HIPOTESE_PRIMEIRO_LUGAR : 0,
    diag: diagCerto ? PONTOS_DIAGNOSTICO_CERTO : 0,
    cond: condutaCerta ? PONTOS_CONDUTA_CERTA : 0,
    efic: calcularEficiencia(caso),
  };
  const total = pts.hip + pts.hip1 + pts.diag + pts.cond + pts.efic;

  // Numa avaliação (desafio/recuperação), o progresso é aplicado uma única
  // vez (avaliacaoAplicada evita contar de novo se a tela re-renderizar,
  // ex.: ao abrir a revisão).
  if (state.modoAvaliacao && !state.avaliacaoAplicada && avaliacaoAtual) {
    avaliacaoAtual.somaTotais += total;
    if (diagCerto) avaliacaoAtual.acertos++;
    avaliacaoAtual.indice++;
    state.avaliacaoAplicada = true;
  }

  // Mesmo cuidado do avaliacaoAplicada: registra uma vez só por caso.
  if (!state.registrado) {
    const feitos = lerJSONLocal(FEITOS_KEY, {});
    // Quantas vezes este caso já foi concluído neste aparelho (contando agora):
    // da 2ª em diante o jogador já viu as respostas.
    const anterior = feitos[state.arquivo];
    const tentativa = anterior ? (anterior.tentativas || 1) + 1 : 1;
    feitos[state.arquivo] = { acertou: diagCerto && !!condutaCerta, nota: +notaDoTotal(total).toFixed(1), tentativas: tentativa, segundos: Math.round((Date.now() - state.inicio) / 1000), quando: Date.now() };
    state.segundos = feitos[state.arquivo].segundos;
    gravarJSONLocal(FEITOS_KEY, feitos);
    state.registrado = true;
    desligarRelogios(chaveAndamento(state.arquivo, state.modoAvaliacao));
    if (tentativa === 1) guardarPrimeira(state.arquivo, caso);
    enviarPrimeiras();
    if (veioDoMapa && !state.modoAvaliacao) state.avisoFase = registrarNotaFase(state.arquivo, +notaDoTotal(total).toFixed(1));
    registrarPesquisa({
      tipo: "caso",
      tentativa,
      casoId: caso.id,
      tema: caso.tema,
      area: caso.area,
      prova: caso.prova,
      dificuldade: caso.dificuldade,
      modo: state.modoAvaliacao || (veioDoMapa ? "mapa" : "livre"),
      duracaoSeg: Math.round((Date.now() - state.inicio) / 1000),
      anamnese: resumoEtapa(caso.anamnese, state.anamnesePicked),
      exameFisico: resumoEtapa(caso.exameFisico, state.examePicked),
      exames: resumoEtapa(caso.exames, state.examesPicked),
      nHipoteses: state.hipotesesPicked.length,
      hipCertaListada: hipListaCerta,
      hipCertaPrimeiro: hipPrimeiraCerta,
      diagCerto,
      diagnosticoEscolhido: caso.hipoteses[state.diagnostico]?.texto ?? null,
      condutaCerta: !!condutaCerta,
      eficiencia: pts.efic,
      nota: +notaDoTotal(total).toFixed(2),
      dicasUsadas: state.dicasReveladas,
      piRestante: state.pi,
      tempoEsgotado: !!state.tempoEsgotado,
    });
  }

  return `
    <p class="stage-kicker">Resultado</p>
    <h1 class="stage-title">${diagCerto ? "Diagnóstico correto" : "Não foi dessa vez"}</h1>
    ${state.tempoEsgotado ? `<p class="stage-hint"><strong>O tempo de consulta acabou.</strong> A nota considera o que você fez até ali.</p>` : ""}
    <p class="stage-hint">Você levou <strong>${Math.floor(state.segundos / 60)} min ${state.segundos % 60} s</strong> neste caso.</p>
    <p class="stage-hint">O diagnóstico era <strong>${caso.hipoteses[diagCorretoIdx].texto}</strong>.</p>
    <p style="font-family:'IBM Plex Sans',sans-serif;font-size:14.5px;color:var(--ink-muted)">${caso.explicacao}</p>
    ${caso.materia_relacionada ? `<div class="materia-panel"><p class="materia-panel-title">Relação com a matéria</p><p>${caso.materia_relacionada.replace(/\s*Aula:.*$/s, "")}</p>${aulaHTML(caso.tema, caso.materia_relacionada)}</div>` : ""}
    ${caso.correlacao ? `<div class="materia-panel"><p class="materia-panel-title">Correlação com a lâmina</p>${imagemHTML({ imagem: caso.correlacao })}</div>` : ""}
    <table class="result-table">
      <tr><td>Hipótese correta listada</td><td>${hipListaCerta ? `+${PONTOS_HIPOTESE_LISTADA}` : "0"}</td></tr>
      <tr><td>Hipótese correta em 1º lugar</td><td>${hipPrimeiraCerta ? `+${PONTOS_HIPOTESE_PRIMEIRO_LUGAR}` : "0"}</td></tr>
      <tr><td>Diagnóstico final correto</td><td>${diagCerto ? `+${PONTOS_DIAGNOSTICO_CERTO}` : "0"}</td></tr>
      <tr><td>Conduta correta</td><td>${condutaCerta ? `+${PONTOS_CONDUTA_CERTA}` : "0"}</td></tr>
      <tr><td>Eficiência (achados relevantes investigados, sem desperdício)</td><td>+${pts.efic}</td></tr>
      <tr class="total"><td>Nota do caso</td><td>${notaDoTotal(total).toFixed(1)} / 10</td></tr>
    </table>
    ${state.avisoFase ? `<div class="materia-panel"><p class="materia-panel-title">Mapa</p><p>${state.avisoFase}</p></div>` : ""}
    <button class="hint-btn" data-toggle-revisao>${state.mostrarRevisao ? "Esconder revisão detalhada" : "Ver revisão detalhada do caso"}</button>
    ${state.mostrarRevisao ? revisaoDetalhadaHTML(diagCorretoIdx, diagCerto, condutaCerta) : ""}
    ${state.modoAvaliacao ? avaliacaoResultActionsHTML() : `
    <div class="actions">
      ${veioDoMapa && jogoZerado() ? `<button class="btn primary" data-formatura>Receber meu diploma</button>` : ""}
      <button class="btn ${veioDoMapa && jogoZerado() ? "ghost" : "primary"}" data-again>Jogar de novo</button>
      <button class="btn ghost" data-menu>${veioDoMapa ? "Voltar ao mapa" : "Escolher outro caso"}</button>
    </div>`}
  `;
}

/* Revisão item a item: o que foi escolhido, se era relevante, e o que foi
   deixado de fora que fazia diferença — pra reforçar aprendizado, não só
   pontuação. */
function secaoRevisaoHTML(titulo, itens, escolhidos) {
  return `
    <div class="revisao-secao">
      <p class="revisao-titulo">${titulo}</p>
      <ul class="revisao-list">${itens.map((it, i) => {
        const escolhido = escolhidos.includes(i);
        const cls = escolhido ? (it.relevante ? "certo" : "gasto") : (it.relevante ? "perdido" : "neutro");
        const marca = escolhido ? (it.relevante ? "✓" : "!") : (it.relevante ? "○" : "–");
        const detalhe = escolhido
          ? it.resposta
          : (it.relevante ? `Você não pediu isso, era relevante: ${it.resposta}` : "Distrator: bom não ter gastado pontos de investigação aqui.");
        return `<li class="revisao-item ${cls}"><span class="revisao-marca">${marca}</span><span class="revisao-corpo"><span class="revisao-texto">${it.texto}</span><span class="revisao-resposta">${detalhe}${imagemHTML(it)}</span></span></li>`;
      }).join("")}</ul>
    </div>`;
}

function revisaoDetalhadaHTML(diagCorretoIdx, diagCerto, condutaCerta) {
  const caso = state.caso;
  return `
    <div class="revisao-wrap">
      ${secaoRevisaoHTML("Anamnese", caso.anamnese, state.anamnesePicked)}
      ${secaoRevisaoHTML("Exame físico", caso.exameFisico, state.examePicked)}
      ${secaoRevisaoHTML("Exames complementares", caso.exames, state.examesPicked)}
      <div class="revisao-secao">
        <p class="revisao-titulo">Hipóteses que você listou (em ordem)</p>
        <ol class="revisao-list-simples">
          ${state.hipotesesPicked.length === 0 ? "<li>Nenhuma hipótese listada.</li>" : state.hipotesesPicked.map(i => `<li>${caso.hipoteses[i].texto}${caso.hipoteses[i].correta ? " (<strong>correta</strong>)" : ""}</li>`).join("")}
        </ol>
      </div>
      <div class="revisao-secao">
        <p class="revisao-titulo">Diagnóstico final</p>
        <p>Você escolheu: <strong>${caso.hipoteses[state.diagnostico]?.texto ?? "(nenhum)"}</strong> ${diagCerto ? "✓" : `✗ (o correto era ${caso.hipoteses[diagCorretoIdx].texto})`}</p>
      </div>
      <div class="revisao-secao">
        <p class="revisao-titulo">Conduta</p>
        <p>Você escolheu: <strong>${caso.condutas[state.conduta]?.texto ?? "(nenhuma)"}</strong> ${condutaCerta ? "✓" : "✗"}</p>
      </div>
    </div>`;
}

/* Ações da tela de resultado quando o caso foi jogado dentro de uma
   avaliação (desafio ou recuperação): ou segue pro próximo caso, ou — se
   esse era o último — fecha a avaliação (nota final, aprovação, ranking). */
function avaliacaoResultActionsHTML() {
  if (!avaliacaoAtual) return `<div class="actions"><button class="btn ghost" data-menu>Voltar ao menu</button></div>`;

  if (avaliacaoAtual.indice < avaliacaoAtual.arquivos.length) {
    return `
      <div class="actions">
        <button class="btn primary" data-avaliacao-next>Próximo caso (${avaliacaoAtual.indice + 1}/${avaliacaoAtual.arquivos.length})</button>
        <button class="btn ghost" data-menu>Pausar e voltar ao menu</button>
      </div>`;
  }

  if (avaliacaoAtual.tipo === "recuperacao") {
    const passouRecuperacao = avaliacaoAtual.acertos >= RECUPERACAO_MINIMO_ACERTOS;
    const notaFinal = passouRecuperacao ? NOTA_APROVACAO_RECUPERACAO : avaliacaoAtual.notaOriginal;
    if (!avaliacaoAtual.salvo) {
      salvarResultadoRanking({
        notaFinal, passou: passouRecuperacao, nCasos: avaliacaoAtual.arquivos.length,
        acertos: avaliacaoAtual.acertos, viaRecuperacao: true, data: Date.now(),
      });
      registrarPesquisa({
        tipo: "recuperacao", notaFinal, passou: passouRecuperacao,
        nCasos: avaliacaoAtual.arquivos.length, acertos: avaliacaoAtual.acertos, casos: avaliacaoAtual.arquivos,
      });
      avaliacaoAtual.salvo = true;
    }
    return passouRecuperacao ? `
      <div class="campanha-vitoria">
        <img class="burns-sprite" src="assets/burns.png" alt="Burns">
        <div class="bubble"><p class="who">Burns · recuperação</p><p>“Passou na recuperação! ${avaliacaoAtual.acertos} de ${avaliacaoAtual.arquivos.length} diagnósticos certos, dá pra fechar com nota ${NOTA_APROVACAO_RECUPERACAO.toFixed(1)}. Continue estudando, viu?”</p></div>
      </div>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Aprovado.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Jogar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>` : `
      <p class="stage-kicker">Recuperação</p>
      <h1 class="stage-title">Não foi dessa vez</h1>
      <p class="stage-hint">Você acertou ${avaliacaoAtual.acertos} de ${avaliacaoAtual.arquivos.length}, precisava de pelo menos ${RECUPERACAO_MINIMO_ACERTOS}. Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Tentar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  // Desafio concluído: nota final = média das notas de cada caso.
  const notaFinal = notaDoTotal(avaliacaoAtual.somaTotais / avaliacaoAtual.arquivos.length);
  const passou = notaFinal >= NOTA_MINIMA_APROVACAO;
  if (!avaliacaoAtual.salvo) {
    salvarResultadoRanking({
      notaFinal, passou, nCasos: avaliacaoAtual.arquivos.length,
      acertos: avaliacaoAtual.acertos, viaRecuperacao: false, data: Date.now(),
    });
    registrarPesquisa({
      tipo: "desafio", notaFinal: +notaFinal.toFixed(2), passou,
      nCasos: avaliacaoAtual.arquivos.length, acertos: avaliacaoAtual.acertos, casos: avaliacaoAtual.arquivos,
    });
    avaliacaoAtual.salvo = true;
  }

  if (passou) {
    return `
      <div class="campanha-vitoria">
        <img class="burns-sprite" src="assets/burns.png" alt="Burns">
        <div class="bubble"><p class="who">Burns · fim de jogo</p><p>“Você conseguiu! Finalmente passou na UC3. Reconhecimento de padrão, raciocínio clínico, uso consciente dos recursos disponíveis... você tem tudo isso agora. Parabéns, doutor(a).”</p></div>
      </div>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Aprovado. ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Jogar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  if (notaFinal < NOTA_MINIMA_PARA_RECUPERACAO) {
    return `
      <p class="stage-kicker">Resultado do desafio</p>
      <h1 class="stage-title">Reprovado direto</h1>
      <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado (precisa de ${NOTA_MINIMA_APROVACAO}). ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos. Nota abaixo de ${NOTA_MINIMA_PARA_RECUPERACAO}: sem direito a prova de recuperação, igual na UC3 de verdade.</p>
      <div class="actions">
        <button class="btn primary" data-novo-desafio>Tentar outro desafio</button>
        <button class="btn ghost" data-ir-ranking-pos-jogo>Ver ranking</button>
      </div>`;
  }

  return `
    <p class="stage-kicker">Resultado do desafio</p>
    <h1 class="stage-title">Não foi dessa vez</h1>
    <p class="stage-hint">Nota final: <strong>${notaFinal.toFixed(1)}</strong>. Reprovado (precisa de ${NOTA_MINIMA_APROVACAO}). ${avaliacaoAtual.acertos}/${avaliacaoAtual.arquivos.length} diagnósticos certos.</p>
    <div class="actions">
      <button class="btn primary" data-ir-recuperacao data-nota-original="${notaFinal}">Fazer prova de recuperação (${RECUPERACAO_TAMANHO} casos difíceis)</button>
      <button class="btn ghost" data-novo-desafio>Tentar outro desafio</button>
    </div>`;
}
