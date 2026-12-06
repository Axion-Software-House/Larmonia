-- Módulo da Direção · parte B: decisão institucional sobre o pedido (EN-20;
-- ESC-41; D-02) e encaminhamento Direção → Coordenação (EN-18, EN-19;
-- ESC-39, ESC-40; DI-02, DEC-03).
--
-- - Decisão: versões só por inclusão; a fundamentação é C2 (só a Direção);
--   o que é compartilhável (orientação ao professor) vai ao histórico do
--   pedido, com a assinatura escolhida (GOV-06).
-- - Encaminhamento: a situação é calculada pelos eventos (nunca gravada);
--   os eventos só são acrescentados; só a providência compartilhável é
--   guardada, nunca a fundamentação.

-- 1. Assinatura da resposta da Direção na entrada do pedido (GOV-06).
ALTER TABLE "pedido_apoio_entrada"
  ADD COLUMN "identificar_diretora" TEXT,
  ADD COLUMN "assinatura" TEXT,
  ADD CONSTRAINT "pedido_apoio_entrada_identificar_check" CHECK ("identificar_diretora" IS NULL
    OR "identificar_diretora" IN ('Sim', 'Não'));

-- 2. Decisão institucional
CREATE TABLE "decisao_institucional" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pedido_id" UUID NOT NULL,
    "situacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    -- Fundamentação (C2): só a Direção lê.
    "fundamentacao" TEXT NOT NULL,
    "responsavel" TEXT NOT NULL,
    "proxima_revisao" DATE NOT NULL,
    "providencia" TEXT,
    "compartilhamento" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "decisao_institucional_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "decisao_institucional_compartilhamento_check" CHECK ("compartilhamento" IN
      ('Somente equipe autorizada', 'Orientação específica ao professor')),
    CONSTRAINT "decisao_institucional_campos_check" CHECK (char_length(btrim("fundamentacao")) > 0
      AND char_length(btrim("responsavel")) > 0)
);
CREATE UNIQUE INDEX "decisao_institucional_key" ON "decisao_institucional"("pedido_id", "versao");
ALTER TABLE "decisao_institucional" ADD CONSTRAINT "decisao_institucional_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "decisao_institucional" ADD CONSTRAINT "decisao_institucional_situacao_id_fkey"
  FOREIGN KEY ("situacao_id") REFERENCES "situacao_institucional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "decisao_institucional" ADD CONSTRAINT "decisao_institucional_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Encaminhamento e eventos
CREATE TABLE "encaminhamento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pedido_id" UUID NOT NULL,
    "decisao_versao" INTEGER NOT NULL,
    "providencia" TEXT NOT NULL,
    "responsavel" TEXT NOT NULL,
    "prazo" DATE,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "encaminhamento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "encaminhamento_providencia_check" CHECK (char_length(btrim("providencia")) > 0)
);
CREATE INDEX "encaminhamento_pedido_id_idx" ON "encaminhamento"("pedido_id");
ALTER TABLE "encaminhamento" ADD CONSTRAINT "encaminhamento_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "encaminhamento_evento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "encaminhamento_id" UUID NOT NULL,
    "ordem" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "texto" TEXT,
    "origem" TEXT NOT NULL,
    "decisao_versao" INTEGER,
    "providencia" TEXT,
    "responsavel" TEXT,
    "prazo" DATE,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "encaminhamento_evento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "encaminhamento_evento_tipo_check" CHECK ("tipo" IN ('envio', 'atualizacao', 'ajuste', 'recebimento',
      'providencia', 'conclusao', 'devolucao', 'reenvio')),
    CONSTRAINT "encaminhamento_evento_origem_check" CHECK ("origem" IN ('direcao', 'coordenacao'))
);
CREATE UNIQUE INDEX "encaminhamento_evento_key" ON "encaminhamento_evento"("encaminhamento_id", "ordem");
ALTER TABLE "encaminhamento_evento" ADD CONSTRAINT "encaminhamento_evento_encaminhamento_id_fkey"
  FOREIGN KEY ("encaminhamento_id") REFERENCES "encaminhamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "encaminhamento_evento" ADD CONSTRAINT "encaminhamento_evento_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "decisao_institucional_so_inclusao" BEFORE UPDATE OR DELETE ON "decisao_institucional"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "encaminhamento_so_inclusao" BEFORE UPDATE OR DELETE ON "encaminhamento"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "encaminhamento_evento_so_inclusao" BEFORE UPDATE OR DELETE ON "encaminhamento_evento"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT ON "decisao_institucional", "encaminhamento", "encaminhamento_evento" TO "larmonia_app";
