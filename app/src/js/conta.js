/* Conta opcional (login do Google) para continuar de onde parou em outro
   aparelho. Não tem relação com a pesquisa: o código de participante e os
   registros do estudo nunca entram aqui. */
const CONTA_KEY = "uc3-conta";
const CONTA_CHAVES = ["uc3-casos-feitos", "uc3-casos-andamento", "uc3-avaliacao-atual", "uc3-ranking-desafios",
  "uc3-relogios", "uc3-placar", "uc3-plantao-filas-3", "uc3-campanha", "uc3-avatar", "uc3-primeiras", "uc3-convite-ranking"];
const CONTA_API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? "/api/conta" : (window.UC3_CONFIG && window.UC3_CONFIG.contaApi) || "";

const LOGO_GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
let contaApagando = false;
let contaMsg = "";
let contaOcupada = false;

const contaAtual = () => lerJSONLocal(CONTA_KEY, null);

function fotoProgresso() {
  const dados = {};
  CONTA_CHAVES.forEach(k => { const v = localStorage.getItem(k); if (v !== null) dados[k] = v; });
  return dados;
}
const textoDados = d => JSON.stringify(CONTA_CHAVES.filter(k => k in d).map(k => [k, d[k]]));
function aplicarProgresso(dados) {
  CONTA_CHAVES.forEach(k => {
    if (typeof dados[k] === "string") localStorage.setItem(k, dados[k]);
    else localStorage.removeItem(k);
  });
}

// Junta o progresso de dois aparelhos sem perder caso feito nem fase vencida.
function juntarProgresso(aqui, la) {
  const ler = t => { try { return JSON.parse(t); } catch (e) { return null; } };
  const r = { ...la, ...aqui };
  const juntar = (k, f) => { if (k in aqui && k in la) r[k] = JSON.stringify(f(ler(aqui[k]) || {}, ler(la[k]) || {})); };
  juntar("uc3-casos-feitos", (a, b) => {
    const s = { ...b };
    for (const [c, v] of Object.entries(a)) if (!s[c] || (v.tentativas || 1) >= (s[c].tentativas || 1)) s[c] = v;
    return s;
  });
  // vale a tentativa mais antiga de cada caso
  juntar("uc3-primeiras", (a, b) => {
    const s = { ...b };
    for (const [c, v] of Object.entries(a)) if (!s[c] || v.quando <= s[c].quando) s[c] = v;
    return s;
  });
  juntar("uc3-relogios", (a, b) => {
    const s = { ...b };
    for (const [c, v] of Object.entries(a)) s[c] = s[c] ? Math.min(s[c], v) : v;
    return s;
  });
  juntar("uc3-casos-andamento", (a, b) => ({ ...b, ...a }));
  juntar("uc3-campanha", (a, b) => {
    const peso = c => (c.numero || 1) * 1e6 + (c.fase || 1) * 1e3 + (c.vencidos || []).length;
    const [maior, menor] = peso(a) >= peso(b) ? [a, b] : [b, a];
    if (maior.numero === menor.numero) maior.vencidos = [...new Set([...(maior.vencidos || []), ...(menor.vencidos || [])])];
    return maior;
  });
  if (aqui["uc3-ranking-desafios"] && la["uc3-ranking-desafios"]) {
    const todos = [...(ler(aqui["uc3-ranking-desafios"]) || []), ...(ler(la["uc3-ranking-desafios"]) || [])];
    r["uc3-ranking-desafios"] = JSON.stringify([...new Map(todos.map(x => [JSON.stringify(x), x])).values()]);
  }
  return r;
}

async function chamarConta(corpo) {
  try {
    const res = await fetch(CONTA_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  } catch (e) {
    return { status: 0, erro: "Sem conexão. Tente de novo." };
  }
}

function encerrarSessaoLocal(msg) {
  localStorage.removeItem(CONTA_KEY);
  contaMsg = msg || "";
}

// Envia o que mudou. Devolve true se o servidor ficou com o progresso atual.
async function salvarConta() {
  let conta = contaAtual();
  if (!conta || contaOcupada) return false;
  let dados = fotoProgresso();
  if (textoDados(dados) === conta.ultimo) return true;
  contaOcupada = true;
  try {
    let r = await chamarConta({ acao: "salvar", token: conta.token, rev: conta.rev, dados });
    if (r.status === 409) {
      dados = juntarProgresso(dados, r.dados);
      aplicarProgresso(dados);
      r = await chamarConta({ acao: "salvar", token: conta.token, rev: r.rev, dados });
    }
    if (r.status === 401) encerrarSessaoLocal(r.erro);
    if (r.status !== 200) return false;
    localStorage.setItem(CONTA_KEY, JSON.stringify({ ...conta, rev: r.rev, ultimo: textoDados(dados) }));
    return true;
  } finally {
    contaOcupada = false;
  }
}

// Ao abrir o jogo: traz o que foi feito em outro aparelho.
async function contaIniciar() {
  setInterval(salvarConta, 5000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) salvarConta(); });
  const conta = contaAtual();
  if (!conta) return;
  const r = await chamarConta({ acao: "ler", token: conta.token });
  if (r.status === 401) return encerrarSessaoLocal(r.erro);
  if (r.status !== 200 || r.rev === conta.rev) return salvarConta();
  const aqui = fotoProgresso();
  const novo = textoDados(aqui) === conta.ultimo ? r.dados : juntarProgresso(aqui, r.dados);
  const mudou = textoDados(novo) !== textoDados(aqui);
  aplicarProgresso(novo);
  localStorage.setItem(CONTA_KEY, JSON.stringify({ ...conta, rev: r.rev, ultimo: textoDados(r.dados) }));
  if (mudou) location.reload();
}

function contaLinkHTML() {
  if (!CONTA_API) return "";
  const c = contaAtual();
  return `<button class="home-conta google" data-ir-conta>${LOGO_GOOGLE}<span>${c
    ? "Progresso salvo na sua <strong>conta Google</strong>"
    : "<strong>Entrar com Google</strong> para salvar meu progresso"}</span></button>`;
}

function contaHTML() {
  const msg = contaMsg ? `<p class="conta-msg">${escaparHTML(contaMsg)}</p>` : "";
  const aviso = `<p class="stage-hint">Guardamos só um número que identifica sua conta Google e o seu progresso, sem nome nem e-mail. <a href="privacidade.html">Privacidade</a></p>`;
  if (!contaAtual()) return `
    <h1 class="stage-title">Entrar</h1>
    <p class="stage-hint">É opcional. O progresso deste aparelho é somado ao da sua conta.</p>
    <div data-google class="conta-google"></div>
    ${msg}${aviso}`;
  if (contaApagando) return `
    <h1 class="stage-title">Apagar minha conta</h1>
    <p class="stage-hint">Apaga a conta e o progresso guardado nela. O que está neste aparelho continua aqui.</p>
    ${msg}
    <div class="actions"><button class="btn primary" data-conta-apagar>Apagar mesmo</button><button class="btn ghost" data-conta-cancelar>Cancelar</button></div>`;
  return `
    <h1 class="stage-title">Você está conectado</h1>
    <p class="stage-hint">Seu progresso é salvo sozinho. Em outro aparelho, é só entrar com a mesma conta Google.</p>
    ${msg}
    <div class="actions">
      <button class="btn primary" data-conta-sair>Sair deste aparelho</button>
      <button class="btn ghost" data-conta-pedir-apagar>Apagar minha conta</button>
    </div>${aviso}`;
}

async function entrarComGoogle(resposta) {
  const r = await chamarConta({ acao: "google", credential: resposta.credential });
  if (r.status !== 200) { contaMsg = r.erro || "Não deu certo. Tente de novo."; return render(); }
  aplicarProgresso(juntarProgresso(fotoProgresso(), r.dados));
  localStorage.setItem(CONTA_KEY, JSON.stringify({ token: r.token, rev: r.rev, ultimo: textoDados(r.dados) }));
  contaMsg = "";
  await salvarConta();
  // quem ainda não respondeu sobre o ranking é perguntado depois de recarregar
  if (!localStorage.getItem("uc3-placar") && !localStorage.getItem("uc3-convite-ranking")) sessionStorage.setItem("uc3-convidar", "1");
  location.reload(); // o mapa relê o progresso do zero
}

// O script do Google só é carregado quando a pessoa abre a tela da conta.
function mostrarBotaoGoogle(alvo) {
  const desenharBotao = () => {
    if (!alvo.isConnected) return;
    google.accounts.id.initialize({ client_id: window.UC3_CONFIG.googleClientId, callback: entrarComGoogle });
    google.accounts.id.renderButton(alvo, { theme: "filled_blue", size: "large", text: "signin_with", locale: "pt-BR" });
  };
  if (window.google && window.google.accounts) return desenharBotao();
  const sc = document.createElement("script");
  sc.src = "https://accounts.google.com/gsi/client";
  sc.onload = desenharBotao;
  sc.onerror = () => { alvo.textContent = "Não consegui carregar o login do Google. Verifique a internet."; };
  document.head.appendChild(sc);
}

function wireConta() {
  const alvo = document.querySelector("[data-google]");
  if (alvo) mostrarBotaoGoogle(alvo);
  const clique = (sel, fn) => { const b = document.querySelector(sel); if (b) b.addEventListener("click", () => fn(b)); };
  clique("[data-conta-pedir-apagar]", () => { contaApagando = true; contaMsg = ""; render(); });
  clique("[data-conta-cancelar]", () => { contaApagando = false; contaMsg = ""; render(); });
  clique("[data-conta-apagar]", async b => {
    b.disabled = true;
    const c = contaAtual();
    const r = await chamarConta({ acao: "apagar", token: c && c.token });
    if (r.status !== 200) { contaMsg = r.erro || "Não deu certo. Tente de novo."; return render(); }
    contaApagando = false;
    encerrarSessaoLocal("Conta apagada.");
    render();
  });
  clique("[data-conta-sair]", async b => {
    b.disabled = true;
    // Só limpa o aparelho depois de ter certeza de que está tudo guardado.
    if (!(await salvarConta()) && contaAtual()) { contaMsg = "Não consegui salvar agora. Tente sair de novo com internet."; return render(); }
    const c = contaAtual();
    if (c) await chamarConta({ acao: "sair", token: c.token });
    localStorage.removeItem(CONTA_KEY);
    aplicarProgresso({});
    location.reload();
  });
}
