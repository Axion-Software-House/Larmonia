-- Módulo da Coordenação · etapa 1, incremento 1.
--
-- 1. Fila compartilhada (CT-06, CT-07, CT-18; ESC-64, ESC-65, ESC-66):
--    responsável principal pela demanda (vínculo à conta, nunca texto livre)
--    e pendência de atribuição institucional, visível à Direção. Distinto de
--    "responsavel" (responsável pelo próximo passo, decisão da C-03).
-- 2. Histórico do pedido: campos da condução (ESC-23: alterações registradas)
--    e da fila (ato, responsável anterior e novo, justificativa). Continua só
--    inclusão.
-- 3. Pedido visto pela Coordenação (ESC-24): marca técnica por pessoa, para a
--    novidade ("Novo pedido", "Novo retorno"). Não é confirmação de
--    recebimento nem ato auditado.
-- 4. Inconsistência (ESC-34, C-10): ações da Coordenação (só inclusão),
--    destino, devolutiva ao professor, conferência no Portal e situação
--    informada pelo Atendimento. Nenhuma operação da V1.0 grava a situação do
--    Atendimento (A-01, ESC-44: fora da V1.0).
-- 5. Orientação geral (ESC-37): assunto e origem por versão (a origem segue o
--    contexto de atuação de quem publica cada versão, A6.2). Nova publicação
--    no mesmo destino é nova versão (regra do serviço, com trava).

-- 0. PROC-01: o encerramento vale na hora (fim = ontem, último dia de
--    vigência). Atribuição iniciada hoje e encerrada hoje fica anulada
--    (fim = início - 1), como a competência da conta (LF-01B).
ALTER TABLE "atribuicao_nucleo" DROP CONSTRAINT "atribuicao_nucleo_vigencia_check";
ALTER TABLE "atribuicao_nucleo" ADD CONSTRAINT "atribuicao_nucleo_vigencia_check"
  CHECK ("fim" IS NULL OR "fim" >= "inicio" - 1);

-- 1. Fila
ALTER TABLE "pedido_apoio"
  ADD COLUMN "responsavel_principal_id" UUID,
  ADD COLUMN "pendente_atribuicao" BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "pedido_apoio_fila_check"
    CHECK (NOT ("pendente_atribuicao" AND "responsavel_principal_id" IS NOT NULL));
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_responsavel_principal_id_fkey"
  FOREIGN KEY ("responsavel_principal_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "pedido_apoio_responsavel_principal_id_idx" ON "pedido_apoio"("responsavel_principal_id");

-- 2. Histórico
ALTER TABLE "pedido_apoio_entrada"
  ADD COLUMN "alteracoes" TEXT[],
  ADD COLUMN "ato_atribuicao" TEXT,
  ADD COLUMN "responsavel_anterior_id" UUID,
  ADD COLUMN "responsavel_novo_id" UUID,
  ADD COLUMN "justificativa" TEXT,
  ADD COLUMN "pendente_atribuicao" BOOLEAN,
  ADD CONSTRAINT "pedido_apoio_entrada_ato_check" CHECK ("ato_atribuicao" IS NULL OR "ato_atribuicao" IN
    ('assumir', 'transferir', 'devolver', 'reatribuir', 'perda-de-atribuicao'));
ALTER TABLE "pedido_apoio_entrada" ADD CONSTRAINT "pedido_apoio_entrada_responsavel_anterior_id_fkey"
  FOREIGN KEY ("responsavel_anterior_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_apoio_entrada" ADD CONSTRAINT "pedido_apoio_entrada_responsavel_novo_id_fkey"
  FOREIGN KEY ("responsavel_novo_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Visto pela Coordenação
CREATE TABLE "visto_coordenacao_pedido" (
    "pedido_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    -- Última entrada visível ao professor que a pessoa viu.
    "entrada_id" UUID NOT NULL,
    "visto_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "visto_coordenacao_pedido_pkey" PRIMARY KEY ("pedido_id", "profissional_id")
);
ALTER TABLE "visto_coordenacao_pedido" ADD CONSTRAINT "visto_coordenacao_pedido_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "visto_coordenacao_pedido" ADD CONSTRAINT "visto_coordenacao_pedido_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "visto_coordenacao_pedido" ADD CONSTRAINT "visto_coordenacao_pedido_entrada_id_fkey"
  FOREIGN KEY ("entrada_id") REFERENCES "pedido_apoio_entrada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. Inconsistência
ALTER TABLE "inconsistencia"
  ADD COLUMN "destino" TEXT,
  ADD COLUMN "devolutiva" TEXT,
  ADD COLUMN "conferida_em" TIMESTAMPTZ(3),
  ADD COLUMN "situacao_atendimento" TEXT,
  ADD CONSTRAINT "inconsistencia_situacao_check" CHECK ("situacao" IN ('Aguardando conferência',
    'Devolutiva disponível', 'Aguardando Atendimento', 'Sincronização conferida', 'Encerrada', 'Reaberta')),
  ADD CONSTRAINT "inconsistencia_situacao_atendimento_check" CHECK ("situacao_atendimento" IS NULL
    OR "situacao_atendimento" IN ('Aguardando informação', 'Em conferência no Emusys',
      'Correção na origem concluída'));

CREATE TABLE "inconsistencia_acao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inconsistencia_id" UUID NOT NULL,
    "acao" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "situacao_antes" TEXT NOT NULL,
    "situacao_depois" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inconsistencia_acao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inconsistencia_acao_acao_check" CHECK ("acao" IN ('Registrar devolutiva',
      'Encaminhar ao Atendimento', 'Confirmar sincronização', 'Encerrar após conferência', 'Reabrir')),
    CONSTRAINT "inconsistencia_acao_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao')),
    CONSTRAINT "inconsistencia_acao_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
CREATE INDEX "inconsistencia_acao_inconsistencia_id_idx" ON "inconsistencia_acao"("inconsistencia_id");
ALTER TABLE "inconsistencia_acao" ADD CONSTRAINT "inconsistencia_acao_inconsistencia_id_fkey"
  FOREIGN KEY ("inconsistencia_id") REFERENCES "inconsistencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inconsistencia_acao" ADD CONSTRAINT "inconsistencia_acao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "inconsistencia_acao_so_inclusao" BEFORE UPDATE OR DELETE ON "inconsistencia_acao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

-- 5. Orientação geral
ALTER TABLE "orientacao_geral_versao"
  ADD COLUMN "titulo" TEXT,
  ADD COLUMN "origem" TEXT,
  ADD CONSTRAINT "orientacao_geral_versao_origem_check" CHECK ("origem" IS NULL OR "origem" IN ('coordenacao', 'direcao'));

GRANT SELECT, INSERT, UPDATE ON "visto_coordenacao_pedido" TO "larmonia_app";
GRANT SELECT, INSERT ON "inconsistencia_acao" TO "larmonia_app";
