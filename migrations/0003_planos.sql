-- Quadro de planos do painel: colunas, cartões e subtarefas.
CREATE TABLE IF NOT EXISTS planos_colunas (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  ordem INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS planos_cartoes (
  id INTEGER PRIMARY KEY,
  coluna_id INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  detalhes TEXT,
  prazo TEXT,                       -- AAAA-MM-DD
  subtarefas TEXT NOT NULL DEFAULT '[]',  -- [{"texto","feito"}]
  ordem INTEGER NOT NULL
);
INSERT INTO planos_colunas (id, nome, ordem) VALUES (1, 'Futuro', 1), (2, 'A fazer', 2), (3, 'Em andamento', 3), (4, 'Feito', 4);
INSERT INTO planos_cartoes (coluna_id, titulo, detalhes, subtarefas, ordem) VALUES
  (3, 'Pix automático nos sistemas', 'Cobrança recorrente por Pix no Catallogo e no Agenndo.', '[{"texto": "Definir o fluxo de autorização com os sistemas", "feito": false}, {"texto": "Pedir CPF ou CNPJ no pagamento", "feito": false}, {"texto": "Implementar no Catallogo", "feito": false}, {"texto": "Implementar no Agenndo", "feito": false}, {"texto": "Testar uma cobrança e a renovação", "feito": false}]', 1),
  (3, 'Emissão real de NFS-e', 'Notas no CNPJ pelo emissor nacional, a partir de 2027.', '[{"texto": "Confirmar que o município usa o emissor nacional", "feito": false}, {"texto": "Comprar o certificado e-CNPJ A1", "feito": false}, {"texto": "Instalar o certificado na Cloudflare", "feito": false}, {"texto": "Cadastrar município e percentual do Simples", "feito": false}, {"texto": "Emitir uma nota de teste", "feito": false}, {"texto": "Passar para produção", "feito": false}]', 2),
  (2, 'Domínio, e-mails e rotina do painel', NULL, '[{"texto": "Domínio ativo na Cloudflare", "feito": false}, {"texto": "Apontar o site para o domínio", "feito": false}, {"texto": "E-mails ywp@ e suporte@", "feito": false}, {"texto": "Atualizar os endereços no login do Google", "feito": false}, {"texto": "Atualização automática de 6 em 6 horas", "feito": false}]', 1);
