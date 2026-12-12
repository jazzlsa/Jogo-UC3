-- Banco D1 do modo pesquisa. Criar uma vez:
--   npx wrangler d1 create uc3-pesquisa
--   npx wrangler d1 execute uc3-pesquisa --remote --file=schema.sql
-- Uma linha por evento (caso concluído, desafio ou recuperação). As colunas
-- soltas são as que entram direto na análise; "dados" guarda o registro
-- inteiro em JSON, pra não perder nada que o jogo passe a mandar no futuro.
CREATE TABLE IF NOT EXISTS registros (
  id TEXT PRIMARY KEY,
  recebido_em TEXT NOT NULL,
  ts TEXT NOT NULL,
  codigo TEXT NOT NULL,
  tipo TEXT NOT NULL,
  versao TEXT,
  plataforma TEXT,
  caso_id TEXT,
  prova TEXT,
  dificuldade TEXT,
  modo TEXT,
  duracao_seg INTEGER,
  diag_certo INTEGER,
  conduta_certa INTEGER,
  eficiencia INTEGER,
  nota REAL,
  dicas_usadas INTEGER,
  dados TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_registros_codigo ON registros (codigo);

-- Lista de códigos de participante válidos (gerada por tools/gerar_codigos.py).
-- Só o código: quem é quem fica na planilha-chave, com o pesquisador.
CREATE TABLE IF NOT EXISTS codigos (
  codigo TEXT PRIMARY KEY,
  fase TEXT,
  criado_em TEXT NOT NULL
);

-- Ranking opcional entre alunos (v0.6.0). Separado da pesquisa: sem código de
-- participante, só um apelido escolhido pelo aluno. "chave" é o SHA-256 de um
-- segredo que fica só no aparelho, pra ninguém mexer no apelido dos outros.
-- A nota de cada caso é calculada pelo servidor a partir das escolhas do aluno
-- (functions/api/placar.js); só a primeira conclusão de cada caso conta.
CREATE TABLE IF NOT EXISTS placar (
  chave TEXT PRIMARY KEY,
  apelido TEXT NOT NULL,
  apelido_min TEXT NOT NULL UNIQUE,
  atualizado_em TEXT NOT NULL,
  avatar TEXT -- boneco escolhido, ex.: 0-1-2-0-0-0-0-0-0
);
CREATE TABLE IF NOT EXISTS placar_casos (
  chave TEXT NOT NULL,
  arquivo TEXT NOT NULL,
  nota REAL NOT NULL,
  ts TEXT NOT NULL,
  PRIMARY KEY (chave, arquivo)
);

-- Relatos de erro enviados pelo botão "Reportar erro" (functions/api/erro.js).
CREATE TABLE IF NOT EXISTS erros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recebido_em TEXT NOT NULL,
  caso_id TEXT,
  tela TEXT,
  item TEXT,
  versao TEXT,
  plataforma TEXT,
  texto TEXT NOT NULL,
  resolvido INTEGER NOT NULL DEFAULT 0,
  nome TEXT -- opcional, para quem quiser assinar
);

-- Imagens e PDFs anexados a um relato (base64). Baixar com tools/baixar_anexos.js.
CREATE TABLE IF NOT EXISTS erros_anexos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  erro_id INTEGER NOT NULL,
  nome TEXT,
  tipo TEXT NOT NULL,
  dados TEXT NOT NULL
);

-- Conta opcional (functions/api/conta.js): login do Google, só o hash do identificador.
CREATE TABLE IF NOT EXISTS contas (chave TEXT PRIMARY KEY, apelido TEXT NOT NULL, sal TEXT NOT NULL, hash TEXT NOT NULL, rec_hash TEXT NOT NULL, dados TEXT NOT NULL, rev INTEGER NOT NULL, falhas INTEGER NOT NULL, bloqueada_ate INTEGER NOT NULL, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes (token TEXT PRIMARY KEY, chave TEXT NOT NULL, criado TEXT NOT NULL);
