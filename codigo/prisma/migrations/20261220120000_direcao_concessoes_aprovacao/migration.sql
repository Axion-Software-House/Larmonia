-- Módulo da Direção · D-03 Governança de Acessos (DI-06; DI-07, pendências 2 e 5):
-- - Estados de solicitação, aprovação e recusa: Solicitada, Ativo, Recusada, Revogado, Encerrado.
-- - Segregação entre solicitante e aprovador (solicitante_id <> aprovado_por) e
--   vedação a autossolicitação e autoaprovação garantidas também no banco.
-- - Histórico imutável preservado (só encerrada_em pode ser preenchido uma única vez).

ALTER TABLE "concessao_extraordinaria"
  ADD COLUMN "solicitante_id" UUID,
  ADD COLUMN "aprovado_por" UUID;

-- Desativa temporariamente o gatilho só para preencher aprovado_por nas
-- concessões já existentes (anteriores à etapa de solicitação).
DROP TRIGGER "concessao_extraordinaria_protegida" ON "concessao_extraordinaria";
UPDATE "concessao_extraordinaria"
   SET "aprovado_por" = "decidido_por"
 WHERE "aprovado_por" IS NULL AND "situacao" <> 'Solicitada';

ALTER TABLE "concessao_extraordinaria"
  DROP CONSTRAINT "concessao_extraordinaria_situacao_check";
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_situacao_check"
    CHECK ("situacao" IN ('Solicitada', 'Ativo', 'Recusada', 'Revogado', 'Encerrado'));
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_segregacao_check"
    CHECK ("solicitante_id" IS NULL OR "aprovado_por" IS NULL OR "solicitante_id" <> "aprovado_por");
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_sem_autossolicitacao_check"
    CHECK ("solicitante_id" IS NULL OR "solicitante_id" <> "beneficiario_id");
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_sem_autoaprovacao_check"
    CHECK ("aprovado_por" IS NULL OR "aprovado_por" <> "beneficiario_id");
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_solicitada_check"
    CHECK (("situacao" = 'Solicitada' AND "aprovado_por" IS NULL AND "solicitante_id" IS NOT NULL)
        OR ("situacao" <> 'Solicitada' AND "aprovado_por" IS NOT NULL));

ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_solicitante_id_fkey"
    FOREIGN KEY ("solicitante_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "concessao_extraordinaria"
  ADD CONSTRAINT "concessao_extraordinaria_aprovado_por_fkey"
    FOREIGN KEY ("aprovado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
     OR NEW."anterior_id" IS DISTINCT FROM OLD."anterior_id"
     OR NEW."solicitante_id" IS DISTINCT FROM OLD."solicitante_id"
     OR NEW."aprovado_por" IS DISTINCT FROM OLD."aprovado_por" THEN
    RAISE EXCEPTION 'Concessão extraordinária é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "concessao_extraordinaria_protegida"
  BEFORE UPDATE OR DELETE ON "concessao_extraordinaria"
  FOR EACH ROW EXECUTE FUNCTION "concessao_extraordinaria_historico"();
