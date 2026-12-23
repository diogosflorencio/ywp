-- Contagens diárias do funil de cada sistema. Só somas, sem nada sobre pessoas.
CREATE TABLE funil (
  sistema TEXT NOT NULL,
  dia TEXT NOT NULL,
  etapa TEXT NOT NULL,
  origem TEXT NOT NULL,
  motivo TEXT NOT NULL DEFAULT '',
  quantidade INTEGER NOT NULL,
  PRIMARY KEY (sistema, dia, etapa, origem, motivo)
);
