/* Prepara um anexo do "Reportar erro". Imagem é reduzida e regravada em JPEG
   (o que também tira os dados de câmera e local); PDF vai como está. */
async function prepararAnexo(arquivo) {
  const LIMITE = 1000000;
  const base64 = blob => new Promise((ok, falha) => {
    const l = new FileReader();
    l.onload = () => ok(l.result.split(",")[1]);
    l.onerror = falha;
    l.readAsDataURL(blob);
  });
  if (arquivo.type === "application/pdf") {
    if (arquivo.size > LIMITE) throw new Error(`${arquivo.name}: o PDF passa de 1 MB.`);
    return { nome: arquivo.name, tipo: arquivo.type, dados: await base64(arquivo) };
  }
  let img;
  try { img = await createImageBitmap(arquivo); } catch (e) { throw new Error(`${arquivo.name}: use uma imagem (JPG ou PNG) ou um PDF.`); }
  for (const [lado, qualidade] of [[2000, .85], [1600, .75], [1100, .65]]) {
    const escala = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", qualidade));
    if (blob.size <= LIMITE) return { nome: arquivo.name, tipo: "image/jpeg", dados: await base64(blob) };
  }
  throw new Error(`${arquivo.name}: a imagem é grande demais.`);
}

/* Botão "Reportar erro": manda o texto, o caso, a tela e os anexos para /api/erro. */
(function botaoReportarErro() {
  const api = PESQUISA_API ? PESQUISA_API.replace(/\/registro$/, "/erro") : "";
  if (!api) return;
  let ultimoItem = "";
  document.addEventListener("click", ev => {
    const el = ev.target.closest && ev.target.closest(".opt-btn");
    if (el) ultimoItem = (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 280);
  }, true);
  const btn = document.createElement("button");
  btn.className = "report-btn";
  btn.type = "button";
  btn.textContent = "Erro ou sugestão";
  document.body.appendChild(btn);
  btn.addEventListener("click", () => {
    if (document.getElementById("report-modal")) return;
    const m = document.createElement("div");
    m.id = "report-modal";
    m.innerHTML = `<div class="report-card">
      <h3>Reportar erro ou dar sugestão</h3>
      <p class="report-sub">Conte o que está errado ou o que você sugere, sobre um caso ou sobre o mapa. A tela em que você está segue junto automaticamente.</p>
      <textarea maxlength="1500" placeholder="Ex.: o resultado do exame entrega a resposta; sugiro usar esta radiografia neste caso..."></textarea>
      <label class="report-anexo">Seu nome (opcional)
        <input type="text" maxlength="80" autocomplete="name" data-nome></label>
      <p class="report-sub">Preencha se quiser se identificar. Um professor ou aluno pode assinar para sabermos que foi dele o PDF, a imagem ou a sugestão.</p>
      <label class="report-anexo">Anexar imagem ou PDF (opcional, até 3)
        <input type="file" accept="image/*,application/pdf" multiple></label>
      <p class="report-sub">Não envie nada que identifique um paciente (nome, rosto, número de registro).</p>
      <p class="report-status"></p>
      <div class="report-actions"><button class="btn ghost" data-cancela>Cancelar</button><button class="btn primary" data-envia>Enviar</button></div>
    </div>`;
    document.body.appendChild(m);
    const ta = m.querySelector("textarea"), st = m.querySelector(".report-status");
    const noMapa = state.screen === "mapa";
    if (noMapa) ta.placeholder = "Ex.: este prédio fica em outro lugar; seria legal colocar tal ponto de referência no mapa...";
    ta.focus();
    m.querySelector("[data-cancela]").addEventListener("click", () => m.remove());
    m.querySelector("[data-envia]").addEventListener("click", async () => {
      if (ta.value.trim().length < 3) { st.textContent = "Escreva uma frase curta."; return; }
      const arquivos = [...m.querySelector("input[type=file]").files];
      if (arquivos.length > 3) { st.textContent = "Escolha no máximo 3 arquivos."; return; }
      const botao = m.querySelector("[data-envia]");
      botao.disabled = true;
      st.textContent = "Enviando…";
      let anexos;
      try { anexos = await Promise.all(arquivos.map(prepararAnexo)); }
      catch (e) { st.textContent = e.message; botao.disabled = false; return; }
      try {
        const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          texto: ta.value, nome: m.querySelector("[data-nome]").value.trim(), anexos, casoId: state.caso ? state.caso.id : null, tela: state.screen || null,
          item: noMapa ? "Mapa: " + LUGARES[lugar].nome : ultimoItem || null, versao: (window.UC3_CONFIG && window.UC3_CONFIG.versao) || null, plataforma: plataforma() }) });
        if (!r.ok) throw new Error(r.status);
        st.textContent = "Enviado, obrigado!";
        setTimeout(() => m.remove(), 1200);
      } catch (e) { st.textContent = "Não consegui enviar agora. Tente de novo em instantes."; botao.disabled = false; }
    });
  });
})();
