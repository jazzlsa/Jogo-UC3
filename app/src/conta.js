/* Conta opcional (apelido + senha) para continuar de onde parou em outro
   aparelho. Não tem relação com a pesquisa: o código de participante e os
   registros do estudo nunca entram aqui. */
const CONTA_KEY = "uc3-conta";
const CONTA_CHAVES = ["uc3-casos-feitos", "uc3-casos-andamento", "uc3-avaliacao-atual", "uc3-ranking-desafios",
  "uc3-relogios", "uc3-placar", "uc3-plantao-filas-3", "uc3-campanha"];
const CONTA_API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? "/api/conta" : (window.UC3_CONFIG && window.UC3_CONFIG.contaApi) || "";

let contaModo = "entrar"; // entrar | criar | recuperar | apagar
let contaMsg = "";
let contaCodigo = ""; // mostrado uma única vez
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
  return `<button class="home-conta" data-ir-conta>${c
    ? `Progresso salvo na conta <strong>${escaparHTML(c.apelido)}</strong>`
    : "<strong>Entrar ou criar conta</strong> para continuar em outro aparelho"}</button>`;
}

function contaHTML() {
  const c = contaAtual();
  const msg = contaMsg ? `<p class="conta-msg">${escaparHTML(contaMsg)}</p>` : "";
  const campo = (nome, rotulo, tipo, auto) =>
    `<label>${rotulo}<input name="${nome}" type="${tipo}" autocomplete="${auto}" required maxlength="100"></label>`;
  if (contaCodigo) return `
    <h1 class="stage-title">Anote seu código de recuperação</h1>
    <p class="stage-hint">É o único jeito de trocar a senha se você esquecer. Ele não aparece de novo.</p>
    <p class="conta-codigo">${contaCodigo}</p>
    <div class="actions"><button class="btn primary" data-anotei>Já anotei</button></div>`;
  if (c && contaModo !== "apagar") return `
    <h1 class="stage-title">Olá, ${escaparHTML(c.apelido)}</h1>
    <p class="stage-hint">Seu progresso é salvo sozinho. Em outro aparelho, é só entrar com o mesmo apelido e senha.</p>
    ${msg}
    <div class="actions">
      <button class="btn primary" data-conta-sair>Sair deste aparelho</button>
      <button class="btn ghost" data-modo="apagar">Apagar minha conta</button>
    </div>`;
  const titulos = { entrar: "Entrar", criar: "Criar conta", recuperar: "Trocar a senha", apagar: "Apagar minha conta" };
  return `
    <h1 class="stage-title">${titulos[contaModo]}</h1>
    <p class="stage-hint">${contaModo === "criar"
      ? "Só apelido e senha, sem e-mail. Não use seu nome completo nem uma senha de outro site."
      : contaModo === "apagar" ? "Apaga a conta e o progresso guardado nela. O que está neste aparelho continua aqui."
      : "O progresso deste aparelho é somado ao da conta."}</p>
    <form class="conta-form" data-conta-form>
      ${contaModo === "apagar" ? "" : campo("apelido", "Apelido", "text", "username")}
      ${contaModo === "recuperar" ? campo("codigo", "Código de recuperação", "text", "off") : ""}
      ${campo("senha", contaModo === "recuperar" ? "Senha nova" : "Senha", "password", contaModo === "entrar" || contaModo === "apagar" ? "current-password" : "new-password")}
      ${msg}
      <button class="btn primary" type="submit">${contaModo === "recuperar" ? "Trocar e entrar" : titulos[contaModo]}</button>
    </form>
    <div class="actions">
      ${contaModo === "apagar" ? `<button class="btn ghost" data-modo="entrar">Cancelar</button>` : `
      ${contaModo !== "entrar" ? `<button class="btn ghost" data-modo="entrar">Já tenho conta</button>` : ""}
      ${contaModo !== "criar" ? `<button class="btn ghost" data-modo="criar">Criar conta</button>` : ""}
      ${contaModo === "entrar" ? `<button class="btn ghost" data-modo="recuperar">Esqueci a senha</button>` : ""}`}
    </div>`;
}

function wireConta() {
  document.querySelectorAll("[data-modo]").forEach(b => b.addEventListener("click", () => {
    contaModo = b.dataset.modo; contaMsg = ""; render();
  }));
  const anotei = document.querySelector("[data-anotei]");
  if (anotei) anotei.addEventListener("click", () => { contaCodigo = ""; location.reload(); });
  const sair = document.querySelector("[data-conta-sair]");
  if (sair) sair.addEventListener("click", async () => {
    sair.disabled = true;
    // Só limpa o aparelho depois de ter certeza de que está tudo guardado.
    if (!(await salvarConta()) && contaAtual()) { contaMsg = "Não consegui salvar agora. Tente sair de novo com internet."; return render(); }
    const c = contaAtual();
    if (c) await chamarConta({ acao: "sair", token: c.token });
    localStorage.removeItem(CONTA_KEY);
    aplicarProgresso({});
    location.reload();
  });
  const form = document.querySelector("[data-conta-form]");
  if (form) form.addEventListener("submit", async ev => {
    ev.preventDefault();
    const campos = Object.fromEntries(new FormData(form));
    form.querySelector("[type=submit]").disabled = true;
    const c = contaAtual();
    const r = await chamarConta({ acao: contaModo, ...campos, token: c && c.token });
    if (r.status !== 200) { contaMsg = r.erro || "Não deu certo. Tente de novo."; return render(); }
    if (contaModo === "apagar") {
      encerrarSessaoLocal("Conta apagada.");
      contaModo = "entrar";
      return render();
    }
    const junto = juntarProgresso(fotoProgresso(), r.dados);
    aplicarProgresso(junto);
    localStorage.setItem(CONTA_KEY, JSON.stringify({ apelido: r.apelido, token: r.token, rev: r.rev, ultimo: textoDados(r.dados) }));
    contaMsg = "";
    contaModo = "entrar";
    await salvarConta();
    if (r.codigo) { contaCodigo = r.codigo; return render(); }
    location.reload(); // o mapa relê o progresso do zero
  });
}
