/* Leitura e gravação em JSON no localStorage. */
function lerJSONLocal(chave, padrao) {
  try {
    const raw = localStorage.getItem(chave);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* localStorage indisponível */ }
  return padrao;
}

function gravarJSONLocal(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* best-effort */ }
}
