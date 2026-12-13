/* ---------------- Ranking entre alunos (opcional) ---------------- */
// Separado da pesquisa: sem código de participante. Só entra quem escolhe um
// apelido e marca que entendeu que ele e a pontuação ficam visíveis a todos.
const PLACAR_KEY = "uc3-placar";
let placarCache = null; // {total, top, erro} do último GET
let placarBuscando = false;
let placarMsg = "";

function placarURL() { return PESQUISA_API ? PESQUISA_API.replace(/\/registro$/, "/placar") : ""; }
function placarLocal() { return lerJSONLocal(PLACAR_KEY, null); }

function novoSegredo() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function enviarPlacar(apelidoNovo) {
  const url = placarURL();
  const eu = placarLocal();
  if (!url || (!eu && !apelidoNovo)) return { ok: false, erro: "Ranking indisponível neste aparelho." };
  const segredo = eu ? eu.segredo : novoSegredo();
  const apelido = apelidoNovo || eu.apelido;
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo, apelido, avatar: textoAvatar(lerAvatar()) }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, erro: d.erro || "Não consegui entrar no ranking." };
    gravarJSONLocal(PLACAR_KEY, { segredo, apelido });
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: "Sem conexão. Tente de novo mais tarde." };
  }
}

/* Para o ranking vale a primeira vez que a pessoa fez cada caso, no mapa, por
   tema ou no desafio, mesmo que ainda não tivesse entrado no ranking. O jogo
   guarda o que foi escolhido nessa primeira vez (textos, nunca a nota: o
   servidor corrige com o gabarito) e envia quando a pessoa está no ranking. */
const PRIMEIRAS_KEY = "uc3-primeiras";
let enviandoPrimeiras = false;

function guardarPrimeira(arquivo, caso) {
  const primeiras = lerJSONLocal(PRIMEIRAS_KEY, {});
  if (primeiras[arquivo]) return;
  const txt = (lista, idx) => idx.map(i => lista[i].texto);
  primeiras[arquivo] = { quando: Date.now(), escolhas: {
    anamnese: txt(caso.anamnese, state.anamnesePicked),
    exameFisico: txt(caso.exameFisico, state.examePicked),
    exames: txt(caso.exames, state.examesPicked),
    hipoteses: txt(caso.hipoteses, state.hipotesesPicked),
    // podem faltar quando o tempo acaba
    diagnostico: caso.hipoteses[state.diagnostico]?.texto ?? null,
    conduta: caso.condutas[state.conduta]?.texto ?? null,
  } };
  gravarJSONLocal(PRIMEIRAS_KEY, primeiras);
}

async function enviarPrimeiras() {
  const eu = placarLocal();
  if (!eu || !placarURL() || enviandoPrimeiras) return;
  enviandoPrimeiras = true;
  for (const [arquivo, p] of Object.entries(lerJSONLocal(PRIMEIRAS_KEY, {}))) {
    if (p.enviado) continue;
    try {
      const res = await fetch(placarURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo: eu.segredo, caso: arquivo, ...p.escolhas }) });
      if (!res.ok && res.status !== 400) break;
      const atual = lerJSONLocal(PRIMEIRAS_KEY, {});
      atual[arquivo].enviado = true;
      gravarJSONLocal(PRIMEIRAS_KEY, atual);
      placarCache = null;
    } catch (e) { break; /* sem internet: tenta de novo depois */ }
  }
  enviandoPrimeiras = false;
}

async function sairDoPlacar() {
  const eu = placarLocal();
  if (!eu) return;
  try {
    const res = await fetch(placarURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ segredo: eu.segredo, apagar: true }) });
    if (!res.ok) throw new Error("falhou");
    try { localStorage.removeItem(PLACAR_KEY); } catch (e) { /* best-effort */ }
    const primeiras = lerJSONLocal(PRIMEIRAS_KEY, {});
    Object.values(primeiras).forEach(p => delete p.enviado);
    gravarJSONLocal(PRIMEIRAS_KEY, primeiras);
    placarMsg = "Pronto: seu apelido e sua pontuação foram apagados do ranking.";
  } catch (e) {
    placarMsg = "Sem conexão: não consegui apagar agora. Tente de novo.";
  }
}

async function carregarPlacar() {
  if (placarBuscando || !placarURL()) return;
  placarBuscando = true;
  try {
    const res = await fetch(placarURL());
    placarCache = res.ok ? await res.json() : { erro: true };
  } catch (e) {
    placarCache = { erro: true };
  }
  placarBuscando = false;
  if (state.screen === "ranking") render();
}

function placarHTML() {
  if (!placarURL()) return "";
  if (!placarCache && !placarBuscando) enviarPrimeiras().then(carregarPlacar);
  const eu = placarLocal();
  const msg = placarMsg ? `<p class="stage-hint">${placarMsg}</p>` : "";
  const lista = !placarCache ? `<p class="stage-hint">Carregando o ranking…</p>`
    : placarCache.erro ? `<p class="stage-hint">Não consegui carregar o ranking agora (sem conexão?).</p>`
    : !placarCache.top.length ? `<p class="stage-hint">Ninguém entrou ainda. Seja a primeira pessoa!</p>`
    : `<ol class="ranking-list">${placarCache.top.map((r, i) => `<li class="ranking-item${eu && r.apelido.toLowerCase() === eu.apelido.toLowerCase() ? " ranking-eu" : ""}"><span class="ranking-pos">${i + 1}º</span><img class="ranking-avatar" src="${retratoAvatar(r.avatar)}" alt=""><span class="ranking-pontos">${r.vencidos}</span><span class="ranking-meta">${escaparHTML(r.apelido)} · casos vencidos (nota 5 ou mais) de ${r.casos} · média ${r.media.toFixed(1)}</span></li>`).join("")}</ol>`;
  const entrada = eu ? `
      <p class="stage-hint">Você está no ranking como <strong>${escaparHTML(eu.apelido)}</strong>. Vale a primeira vez que você fez cada caso; refazer melhora a sua nota, mas não muda o ranking.</p>
      <div class="avatar-mini"><img src="${retratoAvatar(textoAvatar(lerAvatar()))}" alt="Seu boneco"><button class="btn ghost" data-ir-avatar>Personalizar meu boneco</button></div>
      <div class="actions"><button class="btn ghost" data-placar-sair>Sair do ranking e apagar meus dados</button></div>` : `
      <div class="intro-panel">
        <p class="intro-panel-title">Quer entrar no ranking?</p>
        <p>É opcional e <strong>não tem relação com a pesquisa</strong>. Vale só a brincadeira entre colegas. Cada apelido só pode ser de uma pessoa. Guardamos apenas o apelido que você escolher, o seu boneco e a nota de cada caso (a nota é calculada pelo servidor e vale só a primeira vez que você fez cada caso, no mapa ou por tema, mesmo antes de entrar). Nada de nome, e-mail ou matrícula. Esses dados aparecem para todos que abrirem o ranking, e você pode sair e apagar tudo quando quiser. Não escolha um apelido que identifique você, se não quiser ser reconhecido.</p>
        <div class="avatar-mini"><img src="${retratoAvatar(textoAvatar(lerAvatar()))}" alt="Seu boneco"><button class="btn ghost" data-ir-avatar>Personalizar meu boneco</button></div>
        <input type="text" data-placar-apelido maxlength="20" placeholder="apelido (3 a 20 caracteres)" autocomplete="off">
        <label class="placar-aviso"><input type="checkbox" data-placar-aceite> Entendi que meu apelido e minha pontuação ficarão visíveis para todos.</label>
        <div class="actions"><button class="btn primary" data-placar-entrar>Entrar no ranking</button></div>
      </div>`;
  return `<p class="stage-kicker">Entre os alunos</p><h2>Ranking geral</h2>${msg}${lista}${entrada}`;
}

// Nomes dos slides de cada aula; o que faltar vem do texto do próprio caso.
const BURNS_NOME = "Prof. Dr. Luiz Fernando Ferraz da Silva (Burns)";
const PROFESSORES = {
  2: "Profa. Dra. Claudia Leite", 3: BURNS_NOME, 14: BURNS_NOME, 21: "Dra. Sharon Nina Admoni", 23: BURNS_NOME,
  26: "Profa. Elisabete Vicente", 27: "Profa. Elisabete Vicente", 38: BURNS_NOME, 47: BURNS_NOME,
  48: "Prof. Benedito Corrêa", 50: "Prof. Benedito Corrêa", 52: "Prof. Dr. Alexandre Bruni", 61: BURNS_NOME,
  63: "Profa. Vera Calich", 68: "Dr. Amaro Nunes Duarte Neto", 69: BURNS_NOME, 70: BURNS_NOME, 75: BURNS_NOME, 79: BURNS_NOME,
  4: "Raphael Oliveira", 5: "Mauricio Ricardo Moreira da Silva Filho", 7: "Prof. Barbuto", 8: "Prof. Barbuto", 17: "Prof. Barbuto", 20: "Prof. Barbuto", 22: "Prof. Barbuto", 24: "Profa. Thaís Mauad", 30: "Ana Marcia de Sá Guimarães", 31: "Prof. Barbuto", 32: "Nilton Lincopan", 34: "Profa. Elisabete Vicente", 39: "Profa. Elisabete Vicente", 40: "Profa. Elisabete Vicente", 41: "Profa. Elisabete Vicente", 42: "Dra. Princila Oliveira", 45: "Prof. Niels Olsen", 49: "Prof. Barbuto", 56: "André Bordini", 57: "Prof. Enrique Boccardo", 59: "Prof. Paolo Zanotto", 60: "Prof. Paolo Zanotto", 62: "Profa. Thaís Mauad", 64: "Prof. Barbuto", 65: "Prof. Dr. Luiz Fernando Ferraz da Silva", 66: "Prof. Barbuto", 67: "Prof. Barbuto", 72: "Prof. Barbuto", 73: "Dr. Vitor Ribeiro Paes", 77: "Prof. Dr. Luiz Fernando Ferraz da Silva", 78: "Prof. Enrique Boccardo", 81: "Prof. Barbuto", 83: "Profa. Deborah Schechtman",
};

function aulaHTML(tema, materia) {
  const m = /^Tema (\d+)/.exec(tema || "");
  if (!m) return "";
  const prof = PROFESSORES[+m[1]] || (/Aula:\s*(.+?)\.?\s*$/s.exec(materia || "") || [])[1];
  return `<p class="materia-aula"><strong>Aula:</strong> ${tema}${prof ? `<br><strong>Professor(a):</strong> ${prof}` : ""}</p>`;
}

function escaparHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function wirePlacar() {
  const boneco = document.querySelector("[data-ir-avatar]");
  if (boneco) boneco.addEventListener("click", () => { state = { screen: "avatar", volta: "ranking" }; render(); });
  const entrar = document.querySelector("[data-placar-entrar]");
  if (entrar) entrar.addEventListener("click", async () => {
    const apelido = document.querySelector("[data-placar-apelido]").value.trim();
    if (!document.querySelector("[data-placar-aceite]").checked) { placarMsg = "Marque a caixa para confirmar que entendeu."; render(); return; }
    entrar.disabled = true;
    const r = await enviarPlacar(apelido);
    placarMsg = r.ok ? "Você entrou no ranking!" : r.erro;
    if (r.ok) await enviarPrimeiras();
    placarCache = null;
    render();
  });
  const sair = document.querySelector("[data-placar-sair]");
  if (sair) sair.addEventListener("click", async () => {
    if (!confirm("Apagar seu apelido e sua pontuação do ranking geral?")) return;
    await sairDoPlacar();
    placarCache = null;
    render();
  });
}

/* Depois do primeiro login com o Google: pergunta se quer entrar no ranking. */
function conviteHTML() {
  if (state.etapa === "apelido") return `
    <h1 class="stage-title">Escolha seu apelido</h1>
    <p class="stage-hint">É o nome que aparece no ranking, ao lado do seu boneco, para todos que abrirem o jogo. Se não quiser ser reconhecido, escolha um que não identifique você.</p>
    ${placarMsg ? `<p class="conta-msg">${escaparHTML(placarMsg)}</p>` : ""}
    <input type="text" data-placar-apelido maxlength="20" placeholder="apelido (3 a 20 caracteres)" autocomplete="off">
    <label class="placar-aviso"><input type="checkbox" data-placar-aceite> Entendi que meu apelido e minha pontuação ficarão visíveis para todos.</label>
    <div class="actions"><button class="btn primary" data-convite-entrar>Entrar no ranking</button><button class="btn ghost" data-convite="depois">Agora não</button></div>`;
  if (state.etapa === "depois") return `
    <h1 class="stage-title">Tudo bem</h1>
    <p class="stage-hint">Se quiser participar mais tarde, é só tocar em <strong>Ranking</strong> na tela inicial. Lá você também pode sair quando quiser.</p>
    <div class="actions"><button class="btn primary" data-convite="fim">OK</button></div>`;
  if (state.etapa === "pronto") return `
    <h1 class="stage-title">Você está no ranking</h1>
    <p class="stage-hint">Vale a primeira vez que você fez cada caso. Para sair, é só tocar em <strong>Ranking</strong> na tela inicial.</p>
    <div class="actions"><button class="btn primary" data-convite="fim">OK</button></div>`;
  return `
    <h1 class="stage-title">Você quer participar do ranking?</h1>
    <p class="stage-hint">É opcional e não tem relação com a pesquisa: é só a brincadeira entre colegas.</p>
    <div class="actions"><button class="btn primary" data-convite="apelido">Sim, quero</button><button class="btn ghost" data-convite="depois">Agora não</button></div>`;
}

function wireConvite() {
  document.querySelectorAll("[data-convite]").forEach(b => b.addEventListener("click", () => {
    const etapa = b.dataset.convite;
    placarMsg = "";
    if (etapa === "fim") return voltarHome();
    if (etapa === "depois") localStorage.setItem("uc3-convite-ranking", "nao");
    state.etapa = etapa;
    render();
  }));
  const entrar = document.querySelector("[data-convite-entrar]");
  if (entrar) entrar.addEventListener("click", async () => {
    const apelido = document.querySelector("[data-placar-apelido]").value.trim();
    const aceite = document.querySelector("[data-placar-aceite]").checked;
    let erro = aceite ? "" : "Marque a caixa para confirmar que entendeu.";
    if (!erro) {
      entrar.disabled = true;
      const r = await enviarPlacar(apelido);
      if (r.ok) {
        localStorage.setItem("uc3-convite-ranking", "sim");
        state.etapa = "pronto";
        placarMsg = "";
        placarCache = null;
        enviarPrimeiras();
        return render();
      }
      erro = r.erro;
    }
    // mostra o erro sem apagar o que foi digitado
    placarMsg = erro;
    render();
    document.querySelector("[data-placar-apelido]").value = apelido;
    document.querySelector("[data-placar-aceite]").checked = aceite;
  });
}
