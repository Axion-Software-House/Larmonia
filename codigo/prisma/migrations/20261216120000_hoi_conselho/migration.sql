-- Módulo da Direção · parte C: Histórico de Ocorrências Institucionais (CT-14;
-- ESC-73; D-02) e Conselho Pedagógico Singular (CT-20; ESC-79, ESC-80,
-- ESC-81; C-11).
--
-- - Ocorrência: C2, só das diretoras; categoria entre as cinco (finalidade
--   organizacional, não diagnóstico); versões por entrada; sem anexo, sem
--   notificação, fora da P-13 e dos indicadores. Fluxo sensível: ativação
--   depois da validação jurídica (C-01), controlada no serviço.
-- - Conselho: discussão sobre acompanhamento Singular existente, com recorte
--   só de campos compartilháveis (sem C1 nem C2); contribuições só por
--   inclusão (nova versão pelo autor); encerramento só pelo responsável, com
--   síntese; nada altera o Singular, a Jornada ou a titularidade.

-- 1. Histórico de Ocorrências Institucionais
CREATE TABLE "ocorrencia_institucional" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    -- Pedido (situação da D-02) em que foi registrada, quando houver.
    "pedido_id" UUID,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ocorrencia_institucional_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "ocorrencia_institucional" ADD CONSTRAINT "ocorrencia_institucional_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ocorrencia_institucional_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ocorrencia_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "data" DATE NOT NULL,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "providencias" TEXT NOT NULL,
    "responsavel" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ocorrencia_institucional_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ocorrencia_institucional_versao_categoria_check" CHECK ("categoria" IN ('Segurança e integridade',
      'Conduta e convivência', 'Proteção e cuidado', 'Funcionamento institucional', 'Outras ocorrências')),
    CONSTRAINT "ocorrencia_institucional_versao_situacao_check" CHECK ("situacao" IN ('Em acompanhamento', 'Encerrada')),
    CONSTRAINT "ocorrencia_institucional_versao_campos_check" CHECK (char_length(btrim("descricao")) > 0
      AND char_length(btrim("providencias")) > 0 AND char_length(btrim("responsavel")) > 0)
);
CREATE UNIQUE INDEX "ocorrencia_institucional_versao_key" ON "ocorrencia_institucional_versao"("ocorrencia_id", "versao");
ALTER TABLE "ocorrencia_institucional_versao" ADD CONSTRAINT "ocorrencia_institucional_versao_ocorrencia_id_fkey"
  FOREIGN KEY ("ocorrencia_id") REFERENCES "ocorrencia_institucional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ocorrencia_institucional_versao" ADD CONSTRAINT "ocorrencia_institucional_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Conselho Pedagógico Singular
CREATE TABLE "conselho_singular" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    -- Versão do acompanhamento Singular referenciada pelo recorte.
    "singular_versao" INTEGER NOT NULL,
    -- Campos compartilháveis disponibilizados (referências, não cópias).
    "recorte" TEXT[] NOT NULL,
    "finalidade" TEXT NOT NULL,
    "responsavel_id" UUID NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'Em discussão',
    "sintese" TEXT,
    "encaminhamentos" TEXT[] NOT NULL DEFAULT '{}',
    "encerrado_em" TIMESTAMPTZ(3),
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "conselho_singular_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "conselho_singular_recorte_check" CHECK (cardinality("recorte") > 0
      AND "recorte" <@ ARRAY['focus', 'level', 'specialist', 'plan', 'responsible', 'review']::text[]),
    CONSTRAINT "conselho_singular_situacao_check" CHECK ("situacao" IN ('Em discussão', 'Encerrada')),
    CONSTRAINT "conselho_singular_encerramento_check" CHECK (("situacao" = 'Encerrada') =
      ("sintese" IS NOT NULL AND char_length(btrim("sintese")) > 0 AND "encerrado_em" IS NOT NULL)),
    CONSTRAINT "conselho_singular_finalidade_check" CHECK (char_length(btrim("finalidade")) > 0)
);
CREATE INDEX "conselho_singular_jornada_id_idx" ON "conselho_singular"("jornada_id");
ALTER TABLE "conselho_singular" ADD CONSTRAINT "conselho_singular_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conselho_singular" ADD CONSTRAINT "conselho_singular_responsavel_id_fkey"
  FOREIGN KEY ("responsavel_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "conselho_contribuicao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conselho_id" UUID NOT NULL,
    -- Mesma contribuição em versões (o autor altera por nova versão).
    "contribuicao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "conselho_contribuicao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "conselho_contribuicao_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
CREATE UNIQUE INDEX "conselho_contribuicao_key" ON "conselho_contribuicao"("contribuicao_id", "versao");
CREATE INDEX "conselho_contribuicao_conselho_id_idx" ON "conselho_contribuicao"("conselho_id");
ALTER TABLE "conselho_contribuicao" ADD CONSTRAINT "conselho_contribuicao_conselho_id_fkey"
  FOREIGN KEY ("conselho_id") REFERENCES "conselho_singular"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conselho_contribuicao" ADD CONSTRAINT "conselho_contribuicao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "ocorrencia_institucional_versionada" BEFORE UPDATE OR DELETE ON "ocorrencia_institucional"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "ocorrencia_institucional_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "ocorrencia_institucional_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "conselho_singular_versionado" BEFORE UPDATE OR DELETE ON "conselho_singular"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "conselho_contribuicao_so_inclusao" BEFORE UPDATE OR DELETE ON "conselho_contribuicao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "ocorrencia_institucional", "conselho_singular" TO "larmonia_app";
GRANT SELECT, INSERT ON "ocorrencia_institucional_versao", "conselho_contribuicao" TO "larmonia_app";
