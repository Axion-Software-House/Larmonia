-- INT-01 · Conector Emusys: persistência (E7A v1.6, §2; adendo técnico v1.6).
-- Somente dados fictícios em desenvolvimento. Nada aqui conecta ao Emusys.
--
-- - vinculo_integracao (EN-34): id do Emusys ligado a Pessoa ou Profissional.
--   Nunca é id de matrícula, contrato ou Jornada; sem lead_id.
-- - mapeamento_disciplina (EN-37, PDV-06): disciplina_id (e tipo) → núcleo e
--   etapa, versionado, decidido pela Direção. Nunca por idade ou nome.
-- - matricula_emusys (EN-03): só o contrato vigente, minimizado. Data efetiva
--   de encerramento só pelo webhook; a do contrato é PREVISTA. Sem CPF,
--   endereço, financeiro, contatos ou nome do responsável (C-02 pendente).
-- - evento_integracao: chave de idempotência, situação e efeito minimizado,
--   sem payload completo e sem credencial.
-- - divergencia_integracao: indícios para conferência humana na C-10.
-- - execucao_conector: execuções do conector, sem conteúdo pessoal (EN-32).

-- 1. Vínculo de integração (EN-34)
CREATE TABLE "vinculo_integracao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" TEXT NOT NULL,
    "id_externo" TEXT NOT NULL,
    "pessoa_id" UUID,
    "profissional_id" UUID,
    "situacao" TEXT NOT NULL DEFAULT 'ativo',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "vinculo_integracao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "vinculo_integracao_tipo_check" CHECK ("tipo" IN ('pessoa', 'profissional')),
    CONSTRAINT "vinculo_integracao_situacao_check" CHECK ("situacao" IN ('ativo', 'sem_correspondente')),
    CONSTRAINT "vinculo_integracao_alvo_check" CHECK (
      ("tipo" = 'pessoa' AND "pessoa_id" IS NOT NULL AND "profissional_id" IS NULL) OR
      ("tipo" = 'profissional' AND "profissional_id" IS NOT NULL AND "pessoa_id" IS NULL)),
    CONSTRAINT "vinculo_integracao_id_externo_check" CHECK (char_length(btrim("id_externo")) > 0)
);
CREATE UNIQUE INDEX "vinculo_integracao_tipo_id_externo_key" ON "vinculo_integracao"("tipo", "id_externo");
CREATE UNIQUE INDEX "vinculo_integracao_pessoa_id_key" ON "vinculo_integracao"("pessoa_id");
CREATE UNIQUE INDEX "vinculo_integracao_profissional_id_key" ON "vinculo_integracao"("profissional_id");
ALTER TABLE "vinculo_integracao" ADD CONSTRAINT "vinculo_integracao_pessoa_id_fkey"
  FOREIGN KEY ("pessoa_id") REFERENCES "pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vinculo_integracao" ADD CONSTRAINT "vinculo_integracao_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Jornada ligada à disciplina do Emusys (para comparar o indício de
--    professor com o titular do Portal). Nula: Jornada sem correspondência.
ALTER TABLE "jornada" ADD COLUMN "disciplina_emusys_id" TEXT;

-- 3. Mapeamento institucional disciplina → núcleo e etapa (EN-37, PDV-06)
CREATE TABLE "mapeamento_disciplina" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "disciplina_id" TEXT NOT NULL,
    "tipo" TEXT,
    "nucleo_id" TEXT NOT NULL,
    "etapa" TEXT,
    "decidido_por" UUID NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mapeamento_disciplina_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mapeamento_disciplina_vigencia_check" CHECK ("fim" IS NULL OR "fim" >= "inicio" - 1)
);
CREATE UNIQUE INDEX "mapeamento_disciplina_aberto_key"
  ON "mapeamento_disciplina"("disciplina_id", COALESCE("tipo", '')) WHERE "fim" IS NULL;
CREATE INDEX "mapeamento_disciplina_disciplina_id_idx" ON "mapeamento_disciplina"("disciplina_id");
ALTER TABLE "mapeamento_disciplina" ADD CONSTRAINT "mapeamento_disciplina_nucleo_id_fkey"
  FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mapeamento_disciplina" ADD CONSTRAINT "mapeamento_disciplina_decidido_por_fkey"
  FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. Matrícula minimizada (EN-03): uma por vínculo de pessoa
CREATE TABLE "matricula_emusys" (
    "vinculo_id" UUID NOT NULL,
    "disciplinas" JSONB NOT NULL DEFAULT '[]',
    "qtd_contratos" INTEGER,
    "motivo_inativa" TEXT,
    "data_prevista_ultima_aula" DATE,
    "data_efetiva_encerramento" DATE,
    "releitura_pendente" BOOLEAN NOT NULL DEFAULT false,
    "lida_em" TIMESTAMPTZ(3),
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "matricula_emusys_pkey" PRIMARY KEY ("vinculo_id"),
    CONSTRAINT "matricula_emusys_motivo_check" CHECK ("motivo_inativa" IS NULL OR "motivo_inativa" IN ('interrompida', 'concluida')),
    CONSTRAINT "matricula_emusys_qtd_check" CHECK ("qtd_contratos" IS NULL OR "qtd_contratos" >= 0)
);
ALTER TABLE "matricula_emusys" ADD CONSTRAINT "matricula_emusys_vinculo_id_fkey"
  FOREIGN KEY ("vinculo_id") REFERENCES "vinculo_integracao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 5. Eventos de integração (técnico, sem payload)
CREATE TABLE "evento_integracao" (
    "chave" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "recebido_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "efeito" JSONB,
    "codigo_falha" TEXT,
    CONSTRAINT "evento_integracao_pkey" PRIMARY KEY ("chave"),
    CONSTRAINT "evento_integracao_tipo_check" CHECK ("tipo" IN ('matricula_alterada', 'matricula_finalizacao', 'matricula_renovacao')),
    CONSTRAINT "evento_integracao_situacao_check" CHECK ("situacao" IN ('recebido', 'processado', 'falha_reprocessavel'))
);
CREATE INDEX "evento_integracao_situacao_idx" ON "evento_integracao"("situacao");

-- 6. Divergências para a C-10 (referências por identificador, sem conteúdo)
CREATE TABLE "divergencia_integracao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chave" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "referencias" JSONB NOT NULL DEFAULT '{}',
    "situacao" TEXT NOT NULL DEFAULT 'aberta',
    "detectada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultima_deteccao_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "divergencia_integracao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "divergencia_integracao_tipo_check" CHECK ("tipo" IN (
      'professor_disciplina_diverge_do_titular',
      'professor_da_aula_diverge_da_disciplina',
      'disciplina_sem_mapeamento_institucional',
      'vinculo_sem_correspondente',
      'evento_sem_vinculo')),
    CONSTRAINT "divergencia_integracao_situacao_check" CHECK ("situacao" IN ('aberta', 'conferida'))
);
CREATE UNIQUE INDEX "divergencia_integracao_chave_key" ON "divergencia_integracao"("chave");

-- 7. Execuções do conector (EN-32, sem conteúdo pessoal)
CREATE TABLE "execucao_conector" (
    "id" BIGSERIAL NOT NULL,
    "tipo" TEXT NOT NULL,
    "iniciada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "concluida_em" TIMESTAMPTZ(3),
    "situacao" TEXT NOT NULL DEFAULT 'em_reconciliacao',
    "matriculas_lidas" INTEGER,
    "divergencias" INTEGER,
    CONSTRAINT "execucao_conector_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "execucao_conector_tipo_check" CHECK ("tipo" IN ('reconciliacao')),
    CONSTRAINT "execucao_conector_situacao_check" CHECK ("situacao" IN ('em_reconciliacao', 'em_dia', 'limitada_429', 'falha'))
);

-- 8. Histórico protegido
CREATE FUNCTION "mapeamento_disciplina_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Mapeamento de disciplina não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."disciplina_id" <> OLD."disciplina_id"
     OR NEW."tipo" IS DISTINCT FROM OLD."tipo" OR NEW."nucleo_id" <> OLD."nucleo_id"
     OR NEW."etapa" IS DISTINCT FROM OLD."etapa" OR NEW."decidido_por" <> OLD."decidido_por"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Mapeamento é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "mapeamento_disciplina_protegido" BEFORE UPDATE OR DELETE ON "mapeamento_disciplina"
  FOR EACH ROW EXECUTE FUNCTION "mapeamento_disciplina_historico"();

CREATE FUNCTION "vinculo_integracao_protegido"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Vínculo de integração não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."tipo" <> OLD."tipo" OR NEW."id_externo" <> OLD."id_externo"
     OR NEW."pessoa_id" IS DISTINCT FROM OLD."pessoa_id"
     OR NEW."profissional_id" IS DISTINCT FROM OLD."profissional_id" THEN
    RAISE EXCEPTION 'Vínculo de integração não muda de alvo: só a situação.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "vinculo_integracao_sem_troca" BEFORE UPDATE OR DELETE ON "vinculo_integracao"
  FOR EACH ROW EXECUTE FUNCTION "vinculo_integracao_protegido"();

-- 9. Permissões da aplicação: sem DELETE.
GRANT SELECT, INSERT, UPDATE ON "vinculo_integracao", "mapeamento_disciplina",
  "matricula_emusys", "evento_integracao", "divergencia_integracao", "execucao_conector"
  TO "larmonia_app";
GRANT USAGE ON SEQUENCE "execucao_conector_id_seq" TO "larmonia_app";
