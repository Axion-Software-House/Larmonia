-- F1.3 · Identidade e sessões (AU-1, D2, D5, LF-01B). Somente dados fictícios.
-- Parte 1 gerada pelo Prisma (migrate diff); parte 2 escrita à mão:
-- restrições, histórico protegido e permissões, que o schema não expressa.

-- CreateTable
CREATE TABLE "conta" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "profissional_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verificado" BOOLEAN NOT NULL DEFAULT false,
    "imagem" TEXT,
    "segundo_fator_ativo" BOOLEAN NOT NULL DEFAULT false,
    "situacao" TEXT NOT NULL DEFAULT 'ativa',
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conta_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "endereco_ip" TEXT,
    "agente_usuario" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credencial" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conta_id" UUID NOT NULL,
    "id_externo" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "senha_hash" TEXT,
    "token_acesso" TEXT,
    "token_renovacao" TEXT,
    "token_identidade" TEXT,
    "token_acesso_expira_em" TIMESTAMPTZ(3),
    "token_renovacao_expira_em" TIMESTAMPTZ(3),
    "escopo" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credencial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verificacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "identificador" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verificacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "segundo_fator" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conta_id" UUID NOT NULL,
    "segredo" TEXT NOT NULL,
    "codigos_reserva" TEXT NOT NULL,
    "verificado" BOOLEAN NOT NULL DEFAULT true,
    "falhas_verificacao" INTEGER NOT NULL DEFAULT 0,
    "bloqueado_ate" TIMESTAMPTZ(3),

    CONSTRAINT "segundo_fator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "limite_tentativa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chave" TEXT NOT NULL,
    "contagem" INTEGER NOT NULL,
    "ultima_requisicao" BIGINT NOT NULL,

    CONSTRAINT "limite_tentativa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competencia_conta" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conta_id" UUID NOT NULL,
    "competencia" TEXT NOT NULL,
    "decidido_por" UUID NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competencia_conta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "conta_profissional_id_key" ON "conta"("profissional_id");

-- CreateIndex
CREATE UNIQUE INDEX "conta_email_key" ON "conta"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessao_token_key" ON "sessao"("token");

-- CreateIndex
CREATE INDEX "sessao_conta_id_idx" ON "sessao"("conta_id");

-- CreateIndex
CREATE INDEX "credencial_conta_id_idx" ON "credencial"("conta_id");

-- CreateIndex
CREATE INDEX "verificacao_identificador_idx" ON "verificacao"("identificador");

-- CreateIndex
CREATE INDEX "segundo_fator_conta_id_idx" ON "segundo_fator"("conta_id");

-- CreateIndex
CREATE INDEX "segundo_fator_segredo_idx" ON "segundo_fator"("segredo");

-- CreateIndex
CREATE UNIQUE INDEX "limite_tentativa_chave_key" ON "limite_tentativa"("chave");

-- CreateIndex
CREATE INDEX "competencia_conta_conta_id_idx" ON "competencia_conta"("conta_id");

-- AddForeignKey
ALTER TABLE "conta" ADD CONSTRAINT "conta_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessao" ADD CONSTRAINT "sessao_conta_id_fkey" FOREIGN KEY ("conta_id") REFERENCES "conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credencial" ADD CONSTRAINT "credencial_conta_id_fkey" FOREIGN KEY ("conta_id") REFERENCES "conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "segundo_fator" ADD CONSTRAINT "segundo_fator_conta_id_fkey" FOREIGN KEY ("conta_id") REFERENCES "conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competencia_conta" ADD CONSTRAINT "competencia_conta_conta_id_fkey" FOREIGN KEY ("conta_id") REFERENCES "conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competencia_conta" ADD CONSTRAINT "competencia_conta_decidido_por_fkey" FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ===========================================================================
-- Parte 2 · Restrições, histórico e permissões
-- ===========================================================================

-- 1. Valores permitidos e coerência de vigência. Na competência, o fim é o
--    último dia de vigência; o encerramento grava ontem, para valer na hora.
--    fim = inicio - 1 é a competência anulada no mesmo dia da concessão.
ALTER TABLE "conta" ADD CONSTRAINT "conta_situacao_check"
  CHECK ("situacao" IN ('ativa', 'bloqueada', 'encerrada'));
ALTER TABLE "conta" ADD CONSTRAINT "conta_versao_check" CHECK ("versao" >= 1);
ALTER TABLE "conta" ADD CONSTRAINT "conta_email_minusculo_check"
  CHECK ("email" = lower("email"));
ALTER TABLE "competencia_conta" ADD CONSTRAINT "competencia_conta_competencia_check"
  CHECK ("competencia" IN ('direcao', 'coordenacao', 'professor'));
ALTER TABLE "competencia_conta" ADD CONSTRAINT "competencia_conta_vigencia_check"
  CHECK ("fim" IS NULL OR "fim" >= "inicio" - 1);

-- 2. Uma só competência em aberto do mesmo tipo por conta.
CREATE UNIQUE INDEX "competencia_conta_aberta_key"
  ON "competencia_conta"("conta_id", "competencia") WHERE "fim" IS NULL;

-- 3. Competência é histórico (mesma regra da atribuição de núcleo): não é
--    apagada; encerrada não muda; em aberto só recebe a data de fim.
CREATE FUNCTION "competencia_conta_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Competência não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."conta_id" <> OLD."conta_id"
     OR NEW."competencia" <> OLD."competencia" OR NEW."decidido_por" <> OLD."decidido_por"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Competência é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "competencia_conta_protegida" BEFORE UPDATE OR DELETE ON "competencia_conta"
  FOR EACH ROW EXECUTE FUNCTION "competencia_conta_historico"();

-- 4. Conta não é apagada (encerramento é situação, não exclusão), e o vínculo
--    com o profissional não muda.
CREATE FUNCTION "conta_protegida"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Conta não é apagada: use o encerramento (LF-01B).' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."profissional_id" <> OLD."profissional_id" THEN
    RAISE EXCEPTION 'O vínculo da conta com o profissional não muda.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."situacao" = 'encerrada' AND NEW."situacao" <> 'encerrada' THEN
    RAISE EXCEPTION 'Conta encerrada não é reativada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "conta_sem_exclusao" BEFORE UPDATE OR DELETE ON "conta"
  FOR EACH ROW EXECUTE FUNCTION "conta_protegida"();

-- 5. Permissões da aplicação. Dados institucionais continuam sem DELETE.
--    Exceção restrita a artefatos técnicos de autenticação, sem valor
--    histórico, que a biblioteca remove por natureza: sessão (saída e
--    revogação imediata), verificação (valor consumido) e segundo fator
--    (reconfiguração). Registro: docs/fase1/f13/F1.3_REGISTRO_IDENTIDADE.md.
GRANT SELECT, INSERT, UPDATE ON "conta", "credencial", "sessao", "verificacao",
  "segundo_fator", "limite_tentativa", "competencia_conta" TO "larmonia_app";
GRANT DELETE ON "sessao", "verificacao", "segundo_fator" TO "larmonia_app";
