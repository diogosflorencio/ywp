-- Banco do painel interno. Valores sempre em centavos.
CREATE TABLE IF NOT EXISTS pagamentos (
  id TEXT PRIMARY KEY,              -- sistema:id na origem
  sistema TEXT NOT NULL,
  data TEXT NOT NULL,               -- ISO 8601 em UTC
  valor INTEGER NOT NULL,
  estornado INTEGER NOT NULL DEFAULT 0,
  taxa INTEGER,
  metodo TEXT NOT NULL,
  plano TEXT,
  cliente TEXT NOT NULL DEFAULT '{}',
  teste INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pagamentos_data ON pagamentos (data);

CREATE TABLE IF NOT EXISTS notas (
  pagamento_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,             -- processando, emitida, testada, erro, cancelada, dispensada
  ambiente TEXT NOT NULL,
  ref TEXT,                         -- chave de acesso no governo
  numero_dps INTEGER,
  numero TEXT,
  url TEXT,
  erro TEXT,
  atualizado TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  valor INTEGER NOT NULL,
  periodo TEXT NOT NULL CHECK (periodo IN ('mensal', 'anual', 'unico')),
  inicio TEXT NOT NULL,             -- AAAA-MM
  fim TEXT                          -- AAAA-MM, quando deixou de ser pago
);

CREATE TABLE IF NOT EXISTS resumos (
  sistema TEXT NOT NULL,
  dia TEXT NOT NULL,
  dados TEXT NOT NULL,
  PRIMARY KEY (sistema, dia)
);

CREATE TABLE IF NOT EXISTS sincronizacoes (
  sistema TEXT PRIMARY KEY,
  quando TEXT NOT NULL,
  erro TEXT
);

CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
