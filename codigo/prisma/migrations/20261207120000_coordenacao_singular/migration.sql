-- Módulo da Coordenação · etapa 1, incremento 2: acompanhamento Singular
-- (EN-21, ESC-35, C-11; CT-09 e CT-10; MIL Parte 2, cap. 10).
--
-- 1. Plano do Singular, versionado por Jornada (só inclusão). Os campos
--    compartilhados com o professor (foco, nível, especialista, estratégias,
--    responsável e próxima revisão) ficam separados dos restritos à
--    Coordenação (C1: barreira observada, síntese da decisão, decisão
--    conjunta e comunicação à família), como no modelo lógico (EN-21).
-- 2. Pedido de apoio vinculado "Acompanhamento Singular": nasce da
--    Coordenação, sem estratégias do professor. A origem do pedido passa a
--    ser registrada e não muda.

-- 1. Pedido de apoio: origem
ALTER TABLE "pedido_apoio"
  ADD COLUMN "origem" TEXT NOT NULL DEFAULT 'professor',
  ADD CONSTRAINT "pedido_apoio_origem_check" CHECK ("origem" IN ('professor', 'singular'));
ALTER TABLE "pedido_apoio" DROP CONSTRAINT "pedido_apoio_campos_check";
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_campos_check" CHECK (
  char_length(btrim("assunto")) > 0 AND char_length(btrim("contexto")) > 0
  AND ("origem" = 'singular' OR cardinality("estrategias") > 0));

CREATE OR REPLACE FUNCTION "pedido_apoio_sem_exclusao"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Pedido de apoio não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id"
     OR NEW."criado_por" <> OLD."criado_por" OR NEW."criado_em" <> OLD."criado_em"
     OR NEW."assunto" <> OLD."assunto" OR NEW."contexto" <> OLD."contexto"
     OR NEW."estrategias" <> OLD."estrategias" OR NEW."prioridade_professor" <> OLD."prioridade_professor"
     OR NEW."origem" <> OLD."origem"
     OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Pedido de apoio: o pedido original não muda; só a condução, com nova versão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;

-- 2. Plano do Singular
CREATE TABLE "singular_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL,
    -- Decisão da C-11 que gerou a versão.
    "decisao" TEXT NOT NULL,
    -- Nível de suporte (MIL 10.3 a 10.6): 1, 2 ou 3.
    "nivel" INTEGER,
    "especialista" TEXT,
    "foco" TEXT NOT NULL DEFAULT '',
    "estrategias" TEXT[] NOT NULL DEFAULT '{}',
    "responsavel" TEXT NOT NULL DEFAULT '',
    "revisao" DATE,
    -- Pedido vinculado "Acompanhamento Singular" (orientações e retornos, P-06).
    "pedido_id" UUID,
    "origem" TEXT NOT NULL,
    "situacao_antes" TEXT NOT NULL,
    "situacao_depois" TEXT NOT NULL,
    -- Início do acompanhamento (primeira ativação), preservado nas versões.
    "desde" DATE NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "singular_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "singular_versao_decisao_check" CHECK ("decisao" IN ('Ativar acompanhamento',
      'Manter acompanhamento', 'Ajustar plano', 'Encerrar acompanhamento', 'Reabrir acompanhamento')),
    CONSTRAINT "singular_versao_nivel_check" CHECK ("nivel" IS NULL OR "nivel" IN (1, 2, 3)),
    CONSTRAINT "singular_versao_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao')),
    CONSTRAINT "singular_versao_situacao_check" CHECK ("situacao_antes" IN
      ('Sem acompanhamento', 'Em acompanhamento', 'Encerrado') AND "situacao_depois" IN ('Em acompanhamento', 'Encerrado')),
    -- Ativo: nível, especialista, foco, estratégias, responsável e revisão.
    CONSTRAINT "singular_versao_ativo_check" CHECK (NOT "ativo" OR (
      "nivel" IS NOT NULL AND char_length(btrim(COALESCE("especialista", ''))) > 0
      AND char_length(btrim("foco")) > 0 AND cardinality("estrategias") > 0
      AND char_length(btrim("responsavel")) > 0 AND "revisao" IS NOT NULL))
);
CREATE UNIQUE INDEX "singular_versao_key" ON "singular_versao"("jornada_id", "versao");
ALTER TABLE "singular_versao" ADD CONSTRAINT "singular_versao_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "singular_versao" ADD CONSTRAINT "singular_versao_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "singular_versao" ADD CONSTRAINT "singular_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Campos restritos à Coordenação (C1), um por versão.
CREATE TABLE "singular_versao_restrita" (
    "versao_id" UUID NOT NULL,
    "barreira" TEXT,
    "sintese" TEXT NOT NULL,
    "decisao_conjunta" TEXT,
    "comunicacao_familia" TEXT,
    CONSTRAINT "singular_versao_restrita_pkey" PRIMARY KEY ("versao_id"),
    CONSTRAINT "singular_versao_restrita_sintese_check" CHECK (char_length(btrim("sintese")) > 0)
);
ALTER TABLE "singular_versao_restrita" ADD CONSTRAINT "singular_versao_restrita_versao_id_fkey"
  FOREIGN KEY ("versao_id") REFERENCES "singular_versao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "singular_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "singular_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "singular_versao_restrita_so_inclusao" BEFORE UPDATE OR DELETE ON "singular_versao_restrita"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT ON "singular_versao", "singular_versao_restrita" TO "larmonia_app";
