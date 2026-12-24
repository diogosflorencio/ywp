-- O que os sistemas passaram a informar por pagamento. Tabela à parte: a de pagamentos não muda.
CREATE TABLE IF NOT EXISTS pagamentos_gateway (
  id TEXT PRIMARY KEY,              -- o mesmo de pagamentos
  gateway TEXT NOT NULL,            -- stripe, abacatepay, manual
  recorrente INTEGER,
  transacao TEXT
);
