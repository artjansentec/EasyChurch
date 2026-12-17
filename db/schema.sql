-- EasyChurch: schema inicial (Fase 1). Idempotente: pode rodar mais de uma vez.

CREATE TABLE IF NOT EXISTS pessoas (
  id          SERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  telefone    TEXT,
  email       TEXT,
  ativo       BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS funcoes (
  id              TEXT PRIMARY KEY,
  nome            TEXT NOT NULL,
  vagas           INT  NOT NULL DEFAULT 1,
  ordem           INT  NOT NULL DEFAULT 0
);

INSERT INTO funcoes (id, nome, vagas, ordem) VALUES
  ('escola_dominical', 'Escola Dominical', 1, 1),
  ('abertura',         'Abertura',         1, 2),
  ('canticos',         'Cânticos',         1, 3),
  ('ceia',             'Ceia',             1, 4),
  ('ajudantes',        'Ajudantes',        2, 5),
  ('leitura',          'Leitura',          1, 6),
  ('mensagem',         'Mensagem',         1, 7)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS preferencias (
  pessoa_id   INT  NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
  funcao_id   TEXT NOT NULL REFERENCES funcoes(id) ON DELETE CASCADE,
  nivel       TEXT NOT NULL CHECK (nivel IN ('gosta', 'pode', 'nunca')),
  PRIMARY KEY (pessoa_id, funcao_id)
);

CREATE TABLE IF NOT EXISTS combinacoes_permitidas (
  funcao_a    TEXT NOT NULL REFERENCES funcoes(id),
  funcao_b    TEXT NOT NULL REFERENCES funcoes(id),
  frequencia  TEXT NOT NULL DEFAULT 'permitida' CHECK (frequencia IN ('comum', 'permitida', 'rara')),
  PRIMARY KEY (funcao_a, funcao_b)
);

INSERT INTO combinacoes_permitidas (funcao_a, funcao_b, frequencia) VALUES
  ('leitura',  'ceia',      'comum'),
  ('abertura', 'ceia',      'permitida'),
  ('abertura', 'ajudantes', 'permitida'),
  ('abertura', 'leitura',   'permitida'),
  ('abertura', 'canticos',  'permitida'),
  ('escola_dominical', 'mensagem', 'rara')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS indisponibilidades (
  pessoa_id   INT  NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
  data        DATE NOT NULL,
  PRIMARY KEY (pessoa_id, data)
);

CREATE TABLE IF NOT EXISTS domingos (
  data        DATE PRIMARY KEY,
  tem_culto   BOOLEAN NOT NULL DEFAULT TRUE,
  observacao  TEXT
);

CREATE TABLE IF NOT EXISTS escalas (
  id          SERIAL PRIMARY KEY,
  data        DATE NOT NULL,
  funcao_id   TEXT NOT NULL REFERENCES funcoes(id),
  pessoa_id   INT REFERENCES pessoas(id),
  backup_id   INT REFERENCES pessoas(id),
  origem      TEXT NOT NULL DEFAULT 'auto' CHECK (origem IN ('auto', 'manual', 'substituicao')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS escalas_data_idx ON escalas (data);

CREATE TABLE IF NOT EXISTS eventos (
  id          SERIAL PRIMARY KEY,
  titulo      TEXT NOT NULL,
  data_hora   TIMESTAMPTZ NOT NULL,
  local       TEXT,
  descricao   TEXT
);

CREATE TABLE IF NOT EXISTS coordenadores (
  pessoa_id   INT PRIMARY KEY REFERENCES pessoas(id) ON DELETE CASCADE,
  telefone_autorizado TEXT,
  permissao   TEXT NOT NULL DEFAULT 'total' CHECK (permissao IN ('total', 'consulta'))
);

CREATE TABLE IF NOT EXISTS lembretes_enviados (
  id          SERIAL PRIMARY KEY,
  tipo        TEXT NOT NULL,
  referencia  TEXT NOT NULL,
  enviado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tipo, referencia)
);
