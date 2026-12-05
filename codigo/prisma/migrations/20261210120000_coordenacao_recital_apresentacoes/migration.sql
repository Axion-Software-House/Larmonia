-- Módulo da Coordenação · etapa 2, incremento 3: apresentações do Recital
-- (EN-26; ESC-16, ESC-17; CT-11; C-12, P-07).
--
-- - Toda apresentação pertence a uma edição (CT-11). Participantes só com
--   confirmação na mesma edição; duração de 1 a 180 segundos.
-- - Cada gravação é uma versão (só inclusão): mudança de participantes ou de
--   repertório fica registrada, nunca apagada em silêncio (CT-11, item 11).
-- - Realização única por apresentação, com presença por participante.

CREATE TABLE "apresentacao_recital" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "edicao_id" UUID NOT NULL,
    "musica" TEXT NOT NULL,
    "autoria" TEXT NOT NULL,
    "arranjo" TEXT,
    "duracao" INTEGER NOT NULL,
    "formacao" TEXT NOT NULL,
    -- Nula: "A definir".
    "data_apresentacao" DATE,
    "preparacao" TEXT NOT NULL,
    "acompanhamento" TEXT,
    "cuidados" TEXT,
    -- Jornadas participantes e função de cada uma (versão vigente).
    "participantes" UUID[] NOT NULL,
    "funcoes" JSONB NOT NULL DEFAULT '{}',
    "criada_por" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "apresentacao_recital_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "apresentacao_recital_duracao_check" CHECK ("duracao" BETWEEN 1 AND 180),
    CONSTRAINT "apresentacao_recital_formacao_check" CHECK ("formacao" IN ('Solo', 'Dupla', 'Trio', 'Grupo', 'Banda')),
    CONSTRAINT "apresentacao_recital_preparacao_check" CHECK ("preparacao" IN ('Em preparação', 'Repertório definido',
      'Em ensaio', 'Pronto para apresentação', 'Realizada')),
    CONSTRAINT "apresentacao_recital_participantes_check" CHECK (cardinality("participantes") > 0),
    CONSTRAINT "apresentacao_recital_campos_check" CHECK (char_length(btrim("musica")) > 0 AND char_length(btrim("autoria")) > 0)
);
CREATE INDEX "apresentacao_recital_edicao_id_idx" ON "apresentacao_recital"("edicao_id");
ALTER TABLE "apresentacao_recital" ADD CONSTRAINT "apresentacao_recital_edicao_id_fkey"
  FOREIGN KEY ("edicao_id") REFERENCES "recital_edicao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "apresentacao_recital" ADD CONSTRAINT "apresentacao_recital_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Versões (cada gravação, com o motivo da alteração e a autoria).
CREATE TABLE "apresentacao_recital_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "apresentacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "dados" JSONB NOT NULL,
    "motivo" TEXT,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "apresentacao_recital_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "apresentacao_recital_versao_origem_check" CHECK ("origem" IN ('professor', 'coordenacao')),
    CONSTRAINT "apresentacao_recital_versao_motivo_check" CHECK ("versao" = 1 OR char_length(btrim(COALESCE("motivo", ''))) > 0)
);
CREATE UNIQUE INDEX "apresentacao_recital_versao_key" ON "apresentacao_recital_versao"("apresentacao_id", "versao");
ALTER TABLE "apresentacao_recital_versao" ADD CONSTRAINT "apresentacao_recital_versao_apresentacao_id_fkey"
  FOREIGN KEY ("apresentacao_id") REFERENCES "apresentacao_recital"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "apresentacao_recital_versao" ADD CONSTRAINT "apresentacao_recital_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Realização (uma por apresentação) e presença por participante.
CREATE TABLE "apresentacao_realizacao" (
    "apresentacao_id" UUID NOT NULL,
    "texto" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "data" DATE NOT NULL DEFAULT CURRENT_DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "apresentacao_realizacao_pkey" PRIMARY KEY ("apresentacao_id"),
    CONSTRAINT "apresentacao_realizacao_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
ALTER TABLE "apresentacao_realizacao" ADD CONSTRAINT "apresentacao_realizacao_apresentacao_id_fkey"
  FOREIGN KEY ("apresentacao_id") REFERENCES "apresentacao_recital"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "apresentacao_realizacao" ADD CONSTRAINT "apresentacao_realizacao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "apresentacao_realizacao_participante" (
    "apresentacao_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    "presenca" TEXT NOT NULL,
    "observacao" TEXT,
    CONSTRAINT "apresentacao_realizacao_participante_pkey" PRIMARY KEY ("apresentacao_id", "jornada_id"),
    CONSTRAINT "apresentacao_realizacao_participante_presenca_check" CHECK ("presenca" IN ('Presente', 'Ausente'))
);
ALTER TABLE "apresentacao_realizacao_participante" ADD CONSTRAINT "apresentacao_realizacao_participante_apresentacao_id_fkey"
  FOREIGN KEY ("apresentacao_id") REFERENCES "apresentacao_realizacao"("apresentacao_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "apresentacao_realizacao_participante" ADD CONSTRAINT "apresentacao_realizacao_participante_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "apresentacao_recital_versionada" BEFORE UPDATE OR DELETE ON "apresentacao_recital"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "apresentacao_recital_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "apresentacao_recital_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "apresentacao_realizacao_so_inclusao" BEFORE UPDATE OR DELETE ON "apresentacao_realizacao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "apresentacao_realizacao_participante_so_inclusao" BEFORE UPDATE OR DELETE ON "apresentacao_realizacao_participante"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "apresentacao_recital" TO "larmonia_app";
GRANT SELECT, INSERT ON "apresentacao_recital_versao", "apresentacao_realizacao", "apresentacao_realizacao_participante" TO "larmonia_app";
