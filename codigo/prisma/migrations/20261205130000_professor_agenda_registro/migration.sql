-- Módulo do professor · incremento 2
--
-- 1. Ocorrência de aula (EN-10, agenda P-18): vem do Emusys (`GET /aulas`,
--    minimizada; o professor da aula é só indício, nunca titularidade) ou do
--    Portal. Dado administrativo: a releitura atualiza data, hora e
--    cancelamento. Participantes são Jornadas.
-- 2. Registro de aula (EN-11, ESC-01 e ESC-02, P-04 e P-10): um por
--    ocorrência (sem duplicar a aula), versionado. Só o autor edita; a
--    correção exige motivo. Participação pedagógica por Jornada (Presente ou
--    Ausente), separada da frequência administrativa (PDV-10).
-- 3. Planejamento privado (EN-24, ESC-09, P-19): categoria E, só o autor lê
--    e grava. Versionado.
-- 4. Rodízio da leitura de aulas do Emusys por pessoa.

-- 1. Ocorrência de aula
CREATE TABLE "ocorrencia_aula" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "origem" TEXT NOT NULL,
    -- Id da aula no Emusys (origem emusys).
    "id_externo" TEXT,
    "data" DATE NOT NULL,
    "hora_inicio" TIME(0) NOT NULL,
    "hora_fim" TIME(0),
    -- individual | dupla | turma | ensaio
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "cancelada" BOOLEAN NOT NULL DEFAULT false,
    -- Professor da aula no Emusys: indício (C-10), nunca titularidade.
    "id_professor_indicio" TEXT,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ocorrencia_aula_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ocorrencia_aula_origem_check" CHECK ("origem" IN ('emusys', 'portal')),
    CONSTRAINT "ocorrencia_aula_externo_check" CHECK ("origem" <> 'emusys' OR "id_externo" IS NOT NULL),
    CONSTRAINT "ocorrencia_aula_tipo_check" CHECK ("tipo" IN ('individual', 'dupla', 'turma', 'ensaio'))
);
CREATE UNIQUE INDEX "ocorrencia_aula_id_externo_key" ON "ocorrencia_aula"("id_externo") WHERE "id_externo" IS NOT NULL;
CREATE INDEX "ocorrencia_aula_data_idx" ON "ocorrencia_aula"("data");

CREATE TABLE "ocorrencia_participante" (
    "ocorrencia_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    CONSTRAINT "ocorrencia_participante_pkey" PRIMARY KEY ("ocorrencia_id", "jornada_id")
);
CREATE INDEX "ocorrencia_participante_jornada_id_idx" ON "ocorrencia_participante"("jornada_id");
ALTER TABLE "ocorrencia_participante" ADD CONSTRAINT "ocorrencia_participante_ocorrencia_id_fkey"
  FOREIGN KEY ("ocorrencia_id") REFERENCES "ocorrencia_aula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ocorrencia_participante" ADD CONSTRAINT "ocorrencia_participante_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Registro de aula
CREATE TABLE "registro_aula" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ocorrencia_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    -- ESC-02: registrado pelo substituto (não transfere titularidade).
    "substituicao" BOOLEAN NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "registro_aula_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "registro_aula_versao_check" CHECK ("versao" >= 1)
);
CREATE UNIQUE INDEX "registro_aula_ocorrencia_id_key" ON "registro_aula"("ocorrencia_id");
ALTER TABLE "registro_aula" ADD CONSTRAINT "registro_aula_ocorrencia_id_fkey"
  FOREIGN KEY ("ocorrencia_id") REFERENCES "ocorrencia_aula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "registro_aula" ADD CONSTRAINT "registro_aula_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "registro_aula_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registro_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "foco" TEXT NOT NULL,
    "trabalho" TEXT NOT NULL,
    "apoios" TEXT NOT NULL DEFAULT '',
    "retomar" TEXT NOT NULL DEFAULT '',
    "motivo_correcao" TEXT,
    -- Retrato das orientações vigentes no primeiro registro (ESC-01).
    "retrato_orientacoes" JSONB NOT NULL DEFAULT '[]',
    "data_referencia" DATE NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "registro_aula_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "registro_aula_versao_campos_check"
      CHECK (char_length(btrim("foco")) > 0 AND char_length(btrim("trabalho")) > 0),
    CONSTRAINT "registro_aula_versao_correcao_check"
      CHECK ("versao" = 1 OR char_length(btrim(COALESCE("motivo_correcao", ''))) > 0)
);
CREATE UNIQUE INDEX "registro_aula_versao_key" ON "registro_aula_versao"("registro_id", "versao");
ALTER TABLE "registro_aula_versao" ADD CONSTRAINT "registro_aula_versao_registro_id_fkey"
  FOREIGN KEY ("registro_id") REFERENCES "registro_aula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "registro_aula_participacao" (
    "versao_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    "presenca" TEXT NOT NULL,
    "observacao" TEXT NOT NULL DEFAULT '',
    -- CT-09: "atendimento_singular" com o nível de suporte quando há
    -- acompanhamento Singular ativo (lido no servidor, não escolhido).
    "natureza" TEXT NOT NULL DEFAULT 'aula',
    "nivel_suporte" INTEGER,
    CONSTRAINT "registro_aula_participacao_pkey" PRIMARY KEY ("versao_id", "jornada_id"),
    CONSTRAINT "registro_aula_participacao_presenca_check" CHECK ("presenca" IN ('presente', 'ausente')),
    CONSTRAINT "registro_aula_participacao_natureza_check" CHECK ("natureza" IN ('aula', 'atendimento_singular')),
    CONSTRAINT "registro_aula_participacao_nivel_check" CHECK ("nivel_suporte" IS NULL OR "nivel_suporte" IN (1, 2, 3))
);
ALTER TABLE "registro_aula_participacao" ADD CONSTRAINT "registro_aula_participacao_versao_id_fkey"
  FOREIGN KEY ("versao_id") REFERENCES "registro_aula_versao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "registro_aula_participacao" ADD CONSTRAINT "registro_aula_participacao_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Planejamento privado
CREATE TABLE "plano_aula" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ocorrencia_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "objetivo" TEXT NOT NULL,
    "atividades" TEXT NOT NULL,
    "repertorio" TEXT NOT NULL DEFAULT '',
    "observacoes" TEXT NOT NULL DEFAULT '',
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "plano_aula_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "plano_aula_campos_check"
      CHECK (char_length(btrim("objetivo")) > 0 AND char_length(btrim("atividades")) > 0)
);
CREATE UNIQUE INDEX "plano_aula_versao_key" ON "plano_aula"("ocorrencia_id", "versao");
ALTER TABLE "plano_aula" ADD CONSTRAINT "plano_aula_ocorrencia_id_fkey"
  FOREIGN KEY ("ocorrencia_id") REFERENCES "ocorrencia_aula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "plano_aula" ADD CONSTRAINT "plano_aula_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. Proteções
-- Registro de aula: só a versão corrente e a data de atualização mudam.
CREATE FUNCTION "registro_aula_protegido"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Registro de aula não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."ocorrencia_id" <> OLD."ocorrencia_id"
     OR NEW."autor_id" <> OLD."autor_id" OR NEW."substituicao" <> OLD."substituicao"
     OR NEW."criado_em" <> OLD."criado_em" OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Registro de aula: só uma nova versão do mesmo autor.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "registro_aula_protegido" BEFORE UPDATE OR DELETE ON "registro_aula"
  FOR EACH ROW EXECUTE FUNCTION "registro_aula_protegido"();
CREATE TRIGGER "registro_aula_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "registro_aula_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "registro_aula_participacao_so_inclusao" BEFORE UPDATE OR DELETE ON "registro_aula_participacao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "plano_aula_so_inclusao" BEFORE UPDATE OR DELETE ON "plano_aula"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
-- Ocorrência: dado administrativo atualizável pela releitura, nunca apagado.
CREATE FUNCTION "ocorrencia_aula_sem_exclusao"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Ocorrência de aula não é apagada.' USING ERRCODE = 'insufficient_privilege';
END $$;
CREATE TRIGGER "ocorrencia_aula_sem_exclusao" BEFORE DELETE ON "ocorrencia_aula"
  FOR EACH ROW EXECUTE FUNCTION "ocorrencia_aula_sem_exclusao"();

-- 5. Rodízio da leitura de aulas no Emusys (limite de chamadas por
--    execução): quando a agenda da pessoa foi lida pela última vez.
ALTER TABLE "vinculo_integracao" ADD COLUMN "agenda_lida_em" TIMESTAMPTZ(3);

-- 6. Permissões da aplicação: sem DELETE.
GRANT SELECT, INSERT, UPDATE ON "ocorrencia_aula", "registro_aula" TO "larmonia_app";
GRANT SELECT, INSERT ON "ocorrencia_participante", "registro_aula_versao",
  "registro_aula_participacao", "plano_aula" TO "larmonia_app";
