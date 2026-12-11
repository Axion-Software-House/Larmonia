-- Módulo da Direção · D-03 Governança de Acessos (F2): a concessão
-- extraordinária ganha os campos e as versões da tela aprovada (DI-07,
-- APROVADA: objeto próprio com beneficiário identificado, escopo, vigência,
-- situação, versões e histórico).
--
-- - Cada versão é uma linha imutável: a anterior só recebe o encerramento
--   (`encerrada_em`), como já fazia o gatilho de proteção; a nova aponta
--   para ela (`anterior_id`) e para a primeira (`raiz_id`), com `versao`
--   sequencial.
-- - Situação registrada: Ativo, Revogado ou Encerrado (campos da D-03). A
--   versão Revogado ou Encerrado já nasce encerrada, então deixa de
--   autorizar na hora (`possuiConcessaoVigente` não muda).
-- - Pendentes na DI-07 e NÃO implementados aqui: estados de solicitação,
--   aprovação e recusa (pendência 5) e a segregação entre solicitante e
--   aprovador (pendência 2).
ALTER TABLE "concessao_extraordinaria"
  ADD COLUMN "papel" TEXT,
  ADD COLUMN "situacao" TEXT NOT NULL DEFAULT 'Ativo',
  ADD COLUMN "versao" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "raiz_id" UUID,
  ADD COLUMN "anterior_id" UUID;
UPDATE "concessao_extraordinaria" SET "raiz_id" = "id" WHERE "raiz_id" IS NULL;
ALTER TABLE "concessao_extraordinaria" ALTER COLUMN "raiz_id" SET NOT NULL;
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_situacao_check"
  CHECK ("situacao" IN ('Ativo', 'Revogado', 'Encerrado'));
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_versao_check"
  CHECK ("versao" >= 1 AND (("versao" = 1) = ("anterior_id" IS NULL)));
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_raiz_id_fkey"
  FOREIGN KEY ("raiz_id") REFERENCES "concessao_extraordinaria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_anterior_id_fkey"
  FOREIGN KEY ("anterior_id") REFERENCES "concessao_extraordinaria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "concessao_extraordinaria_raiz_versao_key" ON "concessao_extraordinaria"("raiz_id", "versao");
-- Uma única versão seguinte para cada versão (sem ramificar o histórico).
CREATE UNIQUE INDEX "concessao_extraordinaria_anterior_key" ON "concessao_extraordinaria"("anterior_id");

-- A proteção do histórico passa a cobrir os campos novos: só o
-- encerramento continua permitido.
CREATE OR REPLACE FUNCTION "concessao_extraordinaria_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Concessão extraordinária não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."encerrada_em" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."beneficiario_id" <> OLD."beneficiario_id"
     OR NEW."decidido_por" <> OLD."decidido_por" OR NEW."escopo" <> OLD."escopo"
     OR NEW."justificativa" <> OLD."justificativa" OR NEW."inicio" <> OLD."inicio"
     OR NEW."fim" <> OLD."fim" OR NEW."registrado_em" <> OLD."registrado_em"
     OR NEW."papel" IS DISTINCT FROM OLD."papel" OR NEW."situacao" <> OLD."situacao"
     OR NEW."versao" <> OLD."versao" OR NEW."raiz_id" <> OLD."raiz_id"
     OR NEW."anterior_id" IS DISTINCT FROM OLD."anterior_id" THEN
    RAISE EXCEPTION 'Concessão extraordinária é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
