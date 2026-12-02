-- INT-01 · Ajuste ao formato real da API do Emusys (documentação 1.8.3,
-- conferida em 02/12/2026).
--
-- 1. Os webhooks trazem só `matricula.matricula_id`, sem o id da pessoa, e
--    uma pessoa pode ter mais de uma matrícula. `matricula_emusys` passa a ter
--    uma linha por matrícula do Emusys; o vínculo com a pessoa (EN-34) vem da
--    releitura e pode faltar enquanto ela não acontece.
-- 2. Os eventos de matrícula documentados são nove, não três.
--
-- A migração 20261202200000 já foi aplicada e não é editada. As tabelas
-- estavam vazias quando esta foi escrita; linhas antigas, se houver, recebem
-- um identificador provisório e ficam para releitura.

-- 1. Matrícula: uma linha por matrícula do Emusys
ALTER TABLE "matricula_emusys" ADD COLUMN "id_matricula_emusys" TEXT;
ALTER TABLE "matricula_emusys" ADD COLUMN "status" TEXT;
UPDATE "matricula_emusys"
   SET "id_matricula_emusys" = 'provisorio:' || "vinculo_id"::text, "releitura_pendente" = true
 WHERE "id_matricula_emusys" IS NULL;
ALTER TABLE "matricula_emusys" ALTER COLUMN "id_matricula_emusys" SET NOT NULL;
ALTER TABLE "matricula_emusys" DROP CONSTRAINT "matricula_emusys_pkey";
ALTER TABLE "matricula_emusys" ADD CONSTRAINT "matricula_emusys_pkey" PRIMARY KEY ("id_matricula_emusys");
ALTER TABLE "matricula_emusys" ALTER COLUMN "vinculo_id" DROP NOT NULL;
CREATE INDEX "matricula_emusys_vinculo_id_idx" ON "matricula_emusys"("vinculo_id");
ALTER TABLE "matricula_emusys" ADD CONSTRAINT "matricula_emusys_status_check"
  CHECK ("status" IS NULL OR "status" IN ('ativa', 'inativa', 'trancada'));
ALTER TABLE "matricula_emusys" ADD CONSTRAINT "matricula_emusys_id_check"
  CHECK (char_length(btrim("id_matricula_emusys")) > 0);

-- 2. Eventos de matrícula documentados
ALTER TABLE "evento_integracao" DROP CONSTRAINT "evento_integracao_tipo_check";
ALTER TABLE "evento_integracao" ADD CONSTRAINT "evento_integracao_tipo_check" CHECK ("tipo" IN (
  'matricula_nova', 'matricula_alterada', 'matricula_finalizacao', 'matricula_renovacao',
  'matricula_trancamento', 'matricula_excluida', 'matricula_aviso_previo_adicionado',
  'matricula_aviso_previo_editado', 'matricula_aviso_previo_removido'));
