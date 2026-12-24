-- Central Fiscal. Nada é apagado: o que sai é marcado, e toda mudança fica no histórico.
CREATE TABLE IF NOT EXISTS fiscal_meses (
  mes TEXT PRIMARY KEY,             -- AAAA-MM
  dados TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fiscal_registros (
  obrigacao TEXT NOT NULL,
  competencia TEXT NOT NULL,        -- AAAA-MM, ou AAAA nas anuais
  dados TEXT NOT NULL,
  PRIMARY KEY (obrigacao, competencia)
);
CREATE TABLE IF NOT EXISTS fiscal_regras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dados TEXT NOT NULL,
  ativa INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS fiscal_ajustes (
  pagamento_id TEXT PRIMARY KEY,
  dados TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fiscal_lancamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dados TEXT NOT NULL,
  anulado INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS fiscal_perguntas (
  chave TEXT PRIMARY KEY,
  dados TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fiscal_anexos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alvo TEXT NOT NULL,               -- a que se refere: obrigação:competência, pergunta:chave
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  tamanho INTEGER NOT NULL,
  dados TEXT NOT NULL,              -- base64
  criado TEXT NOT NULL,
  arquivado INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS fiscal_historico (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quando TEXT NOT NULL,
  quem TEXT NOT NULL,
  acao TEXT NOT NULL,
  alvo TEXT NOT NULL,
  detalhe TEXT NOT NULL
);
