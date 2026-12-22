-- Detalhes do custo e a confirmação de cada cobrança que se repete.
ALTER TABLE custos ADD COLUMN detalhes TEXT;
CREATE TABLE IF NOT EXISTS custos_meses (
  custo_id INTEGER NOT NULL,
  mes TEXT NOT NULL,                -- AAAA-MM da cobrança
  valor INTEGER NOT NULL,           -- o que foi pago de fato, em centavos
  PRIMARY KEY (custo_id, mes)
);
