// Baixa os anexos dos relatos de erro para a pasta anexos-erros/ (fora do git).
// Rodar na raiz do projeto:  node tools/baixar_anexos.js
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const raiz = path.join(__dirname, "..");
const consulta = sql => JSON.parse(execSync(`npx wrangler d1 execute uc3-pesquisa --remote --json --command "${sql}"`,
  { cwd: path.join(raiz, "app"), maxBuffer: 1 << 28 }).toString())[0].results;
const destino = path.join(raiz, "anexos-erros");
fs.mkdirSync(destino, { recursive: true });
const EXT = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };
for (const { id, erro_id, tipo } of consulta("SELECT id, erro_id, tipo FROM erros_anexos")) {
  const arquivo = path.join(destino, `erro${erro_id}-anexo${id}.${EXT[tipo]}`);
  if (fs.existsSync(arquivo)) continue;
  fs.writeFileSync(arquivo, Buffer.from(consulta(`SELECT dados FROM erros_anexos WHERE id = ${Number(id)}`)[0].dados, "base64"));
  console.log("baixado:", arquivo);
}
