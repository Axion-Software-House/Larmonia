-- Módulo do professor · incremento 4
--
-- 1. Inconsistência cadastral (EN-29, ESC-18, P-14): o professor sinaliza
--    divergência com o cadastro administrativo de uma Jornada sua (ou um
--    aluno que não aparece, pelo nome informado). Segue para conferência pela
--    Coordenação (C-10, ESC-34); o professor não altera cadastro algum.
-- 2. Orientação pedagógica geral (ESC-37, publicada pela Coordenação ou pela
--    Direção) com destinatários por núcleo, etapa, disciplina ou Jornada, e
--    versões. Leitura pelo professor (EN-31, ESC-13): registra que leu a
--    versão; não é confirmação de recebimento.

-- 1. Inconsistência
CREATE TABLE "inconsistencia" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    -- Nula só em "Aluno não aparece".
    "jornada_id" UUID,
    "tipo" TEXT NOT NULL,
    "nome_informado" TEXT,
    "data_relacionada" DATE,
    "descricao" TEXT NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'Aguardando conferência',
    "autor_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "registrada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inconsistencia_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inconsistencia_tipo_check" CHECK ("tipo" IN ('Horário', 'Modalidade',
      'Professor vinculado', 'Situação da matrícula', 'Aluno não aparece')),
    CONSTRAINT "inconsistencia_alvo_check" CHECK (
      ("tipo" = 'Aluno não aparece' AND "jornada_id" IS NULL AND char_length(btrim(COALESCE("nome_informado", ''))) > 0)
      OR ("tipo" <> 'Aluno não aparece' AND "jornada_id" IS NOT NULL)),
    CONSTRAINT "inconsistencia_descricao_check" CHECK (char_length(btrim("descricao")) > 0)
);
CREATE INDEX "inconsistencia_autor_id_idx" ON "inconsistencia"("autor_id");
ALTER TABLE "inconsistencia" ADD CONSTRAINT "inconsistencia_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inconsistencia" ADD CONSTRAINT "inconsistencia_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION "inconsistencia_protegida"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Inconsistência não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."jornada_id" IS DISTINCT FROM OLD."jornada_id"
     OR NEW."tipo" <> OLD."tipo" OR NEW."nome_informado" IS DISTINCT FROM OLD."nome_informado"
     OR NEW."data_relacionada" IS DISTINCT FROM OLD."data_relacionada"
     OR NEW."descricao" <> OLD."descricao" OR NEW."autor_id" <> OLD."autor_id"
     OR NEW."registrada_em" <> OLD."registrada_em" OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Inconsistência: o relato não muda; só a situação, com nova versão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "inconsistencia_protegida" BEFORE UPDATE OR DELETE ON "inconsistencia"
  FOR EACH ROW EXECUTE FUNCTION "inconsistencia_protegida"();

-- 2. Orientação pedagógica geral e leitura
CREATE TABLE "orientacao_geral" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nucleo_id" TEXT NOT NULL,
    -- Destinatários: nulos valem para todos dentro do núcleo.
    "etapa" TEXT,
    "disciplina_emusys_id" TEXT,
    "jornada_id" UUID,
    "origem" TEXT NOT NULL,
    "criada_por" UUID NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientacao_geral_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "orientacao_geral_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao'))
);
CREATE INDEX "orientacao_geral_nucleo_id_idx" ON "orientacao_geral"("nucleo_id");
ALTER TABLE "orientacao_geral" ADD CONSTRAINT "orientacao_geral_nucleo_id_fkey"
  FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "orientacao_geral" ADD CONSTRAINT "orientacao_geral_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "orientacao_geral" ADD CONSTRAINT "orientacao_geral_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "orientacao_geral_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "orientacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "publicada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientacao_geral_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "orientacao_geral_versao_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
CREATE UNIQUE INDEX "orientacao_geral_versao_key" ON "orientacao_geral_versao"("orientacao_id", "versao");
ALTER TABLE "orientacao_geral_versao" ADD CONSTRAINT "orientacao_geral_versao_orientacao_id_fkey"
  FOREIGN KEY ("orientacao_id") REFERENCES "orientacao_geral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "orientacao_geral_versao" ADD CONSTRAINT "orientacao_geral_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "leitura_orientacao" (
    "orientacao_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "lida_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leitura_orientacao_pkey" PRIMARY KEY ("orientacao_id", "jornada_id", "profissional_id", "versao")
);
ALTER TABLE "leitura_orientacao" ADD CONSTRAINT "leitura_orientacao_orientacao_id_fkey"
  FOREIGN KEY ("orientacao_id") REFERENCES "orientacao_geral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leitura_orientacao" ADD CONSTRAINT "leitura_orientacao_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leitura_orientacao" ADD CONSTRAINT "leitura_orientacao_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "orientacao_geral_so_inclusao" BEFORE UPDATE OR DELETE ON "orientacao_geral"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "orientacao_geral_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "orientacao_geral_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "leitura_orientacao_so_inclusao" BEFORE UPDATE OR DELETE ON "leitura_orientacao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "inconsistencia" TO "larmonia_app";
GRANT SELECT, INSERT ON "orientacao_geral", "orientacao_geral_versao", "leitura_orientacao" TO "larmonia_app";
