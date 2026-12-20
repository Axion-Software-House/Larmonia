-- Observação MISA (EN-14; ESC-08; CT-13; P-16) e marco consolidado de
-- evolução musical (CT-12; efeito da ESC-28; P-13).
--
-- - Observação MISA: Iniciação Musical (IM1 a IM3); descrição obrigatória;
--   dimensões só entre Movimento, Interação, Som e Acolhimento, de zero a
--   quatro, sem nível nem nota; cada edição do autor é uma versão nova.
-- - Marco: derivado e imutável; um por versão validada do mapa (a repetição
--   da validação não duplica); só quando algum conteúdo mudou; sem nível
--   geral do aluno.

CREATE TABLE "observacao_misa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "observacao_misa_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "observacao_misa_jornada_id_idx" ON "observacao_misa"("jornada_id");
ALTER TABLE "observacao_misa" ADD CONSTRAINT "observacao_misa_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "observacao_misa" ADD CONSTRAINT "observacao_misa_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "observacao_misa_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "observacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "data" DATE NOT NULL,
    "etapa" TEXT NOT NULL,
    "referencia" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "mediacao" TEXT,
    "dimensoes" TEXT[] NOT NULL DEFAULT '{}',
    "proximo_convite" TEXT,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "observacao_misa_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "observacao_misa_versao_etapa_check" CHECK ("etapa" IN ('IM1', 'IM2', 'IM3')),
    CONSTRAINT "observacao_misa_versao_dimensoes_check" CHECK (cardinality("dimensoes") <= 4
      AND "dimensoes" <@ ARRAY['Movimento', 'Interação', 'Som', 'Acolhimento']::text[]),
    CONSTRAINT "observacao_misa_versao_campos_check" CHECK (char_length(btrim("descricao")) > 0
      AND char_length(btrim("referencia")) > 0)
);
CREATE UNIQUE INDEX "observacao_misa_versao_key" ON "observacao_misa_versao"("observacao_id", "versao");
ALTER TABLE "observacao_misa_versao" ADD CONSTRAINT "observacao_misa_versao_observacao_id_fkey"
  FOREIGN KEY ("observacao_id") REFERENCES "observacao_misa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "observacao_misa_versao" ADD CONSTRAINT "observacao_misa_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "marco_evolucao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    -- Versão validada do mapa (um marco por versão).
    "versao_mapa" INTEGER NOT NULL,
    "instrumento" TEXT NOT NULL,
    -- [{ "dimensao", "nivel", "conteudo", "antes", "depois" }]
    "mudancas" JSONB NOT NULL,
    -- Vínculo com o registro oficial da validação (ESC-28).
    "analise_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "marco_evolucao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "marco_evolucao_mudancas_check" CHECK (jsonb_typeof("mudancas") = 'array' AND jsonb_array_length("mudancas") > 0)
);
CREATE UNIQUE INDEX "marco_evolucao_key" ON "marco_evolucao"("jornada_id", "versao_mapa");
ALTER TABLE "marco_evolucao" ADD CONSTRAINT "marco_evolucao_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "marco_evolucao" ADD CONSTRAINT "marco_evolucao_analise_id_fkey"
  FOREIGN KEY ("analise_id") REFERENCES "ciclo_tarefa_analise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "marco_evolucao" ADD CONSTRAINT "marco_evolucao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "observacao_misa_versionada" BEFORE UPDATE OR DELETE ON "observacao_misa"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "observacao_misa_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "observacao_misa_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "marco_evolucao_so_inclusao" BEFORE UPDATE OR DELETE ON "marco_evolucao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "observacao_misa" TO "larmonia_app";
GRANT SELECT, INSERT ON "observacao_misa_versao", "marco_evolucao" TO "larmonia_app";
