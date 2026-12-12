-- F2 · Formação MIL (F-01 a F-11), trazida para a V1.0 com autorização da
-- Direção informada pelo responsável em 11/12/2026 (o E3 v1.2 a classificava
-- como "C (posterior)"; PDV-04; EN-36 "a levantar quando autorizado").
-- Modelo proposto pela AXION a partir dos registros do protótipo
-- (`offer:`, `interest:`, `reflection:`, `application:`, `external:`,
-- `external-review:`, `referral:`, `development:`), agora por professor:
--
-- 1. `formacao_oferta`: identidade da oferta do catálogo (F-04, F-11). Os
--    campos de cada versão ficam em `formacao_registro` (tipo `oferta`).
-- 2. `formacao_registro`: registro versionado, só inclusão, de um tipo, numa
--    oferta e/ou de um professor. Reflexão, aplicação e síntese são
--    categoria D (DI-08): a política de leitura fica no servidor.
--    Anexos não entram (política de anexos VJ-15; ESC-49 continua POS-V1):
--    a evidência é só uma referência em texto.

CREATE TABLE "formacao_oferta" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "criada_por" UUID NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "formacao_oferta_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "formacao_oferta" ADD CONSTRAINT "formacao_oferta_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "formacao_oferta_so_inclusao" BEFORE UPDATE OR DELETE ON "formacao_oferta"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

CREATE TABLE "formacao_registro" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" TEXT NOT NULL,
    "oferta_id" UUID,
    "professor_id" UUID,
    "versao" INTEGER NOT NULL,
    "campos" JSONB NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "anterior_id" UUID,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "formacao_registro_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "formacao_registro_tipo_check" CHECK ("tipo" IN (
      'oferta', 'interesse', 'reflexao', 'aplicacao', 'formacao_externa',
      'validacao_externa', 'encaminhamento', 'sintese')),
    CONSTRAINT "formacao_registro_origem_check" CHECK ("origem" IN ('professor', 'coordenacao', 'direcao')),
    CONSTRAINT "formacao_registro_versao_check" CHECK ("versao" >= 1),
    CONSTRAINT "formacao_registro_campos_check" CHECK (jsonb_typeof("campos") = 'object'),
    CONSTRAINT "formacao_registro_anterior_check" CHECK (("versao" = 1) = ("anterior_id" IS NULL)),
    -- Alvo de cada tipo: oferta; oferta e professor; ou só professor.
    CONSTRAINT "formacao_registro_alvo_check" CHECK (
      ("tipo" = 'oferta' AND "oferta_id" IS NOT NULL AND "professor_id" IS NULL)
      OR ("tipo" IN ('interesse', 'reflexao', 'aplicacao', 'encaminhamento')
          AND "oferta_id" IS NOT NULL AND "professor_id" IS NOT NULL)
      OR ("tipo" IN ('formacao_externa', 'validacao_externa', 'sintese')
          AND "oferta_id" IS NULL AND "professor_id" IS NOT NULL))
);
CREATE UNIQUE INDEX "formacao_registro_versao_key" ON "formacao_registro" (
  "tipo",
  COALESCE("oferta_id", '00000000-0000-0000-0000-000000000000'::uuid),
  COALESCE("professor_id", '00000000-0000-0000-0000-000000000000'::uuid),
  "versao");
CREATE INDEX "formacao_registro_professor_id_idx" ON "formacao_registro"("professor_id");
CREATE INDEX "formacao_registro_oferta_id_idx" ON "formacao_registro"("oferta_id");
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "formacao_oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_professor_id_fkey"
  FOREIGN KEY ("professor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_anterior_id_fkey"
  FOREIGN KEY ("anterior_id") REFERENCES "formacao_registro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "formacao_registro_so_inclusao" BEFORE UPDATE OR DELETE ON "formacao_registro"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT ON "formacao_oferta", "formacao_registro" TO "larmonia_app";
