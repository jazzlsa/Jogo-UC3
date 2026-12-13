/* Voz do próprio navegador (sem arquivo de áudio nem serviço externo). */
const VOZ_KEY = "uc3-plantao-voz";

function vozLigada() {
  return lerJSONLocal(VOZ_KEY, true);
}

function calar() {
  if (window.speechSynthesis) speechSynthesis.cancel();
}

// Nomes das vozes pt-BR do Edge e do Windows, por sexo.
const VOZES_DO_SEXO = { F: /francisca|thalita|maria|leila|google/i, M: /antonio|ant[oô]nio|daniel/i };

/* Prefere as vozes neurais ("Natural", disponíveis no Edge). Sem voz do sexo
   certo no aparelho, muda o tom pra diferenciar. */
function escolherVoz(sexo) {
  const todas = speechSynthesis.getVoices().filter(v => v.lang.replace("_", "-") === "pt-BR");
  const nota = v => (VOZES_DO_SEXO[sexo].test(v.name) ? 2 : 0) + (/natural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 1 : 0);
  return todas.sort((x, y) => nota(y) - nota(x))[0];
}

function falar(texto, sexo, tom) {
  if (!window.speechSynthesis || !vozLigada()) return;
  const fala = new SpeechSynthesisUtterance(texto.replace(/[“”"]/g, ""));
  fala.lang = "pt-BR";
  const voz = escolherVoz(sexo);
  if (voz) fala.voice = voz;
  if (!voz || !VOZES_DO_SEXO[sexo].test(voz.name)) fala.pitch = sexo === "M" ? .8 : 1.15;
  if (tom) fala.pitch = tom; // o Burns fala mais grave que os pacientes
  speechSynthesis.speak(fala);
}
