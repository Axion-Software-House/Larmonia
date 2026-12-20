-- Relatório semestral (EN-15; ESC-04, ESC-05, ESC-06; CT-19 com ESC-77 e
-- ESC-78; P-09, C-07) e ciclos pedagógicos com tarefas por Jornada (EN-27;
-- ESC-26, ESC-27, ESC-28; C-06).
--
-- Relatório:
-- - um por Jornada, com situação técnica (E2 v1.3, §3): Em análise,
--   Devolvido para ajuste, Aprovado, Em retificação, Retificado; sem
--   relatório: "Em elaboração" (P-R7);
-- - cada envio do professor é uma versão de conteúdo, imutável; versão
--   aprovada nunca é sobrescrita (a retificação gera versão nova, ligada);
-- - decisões, solicitações de retificação e tentativas de entrega à família
--   ficam em históricos próprios; aprovar não é entregar.
-- Ciclos: tarefa por Jornada elegível, com a versão da entrega na abertura
-- (base); a análise vale para a versão analisada.

-- 1. Relatório
CREATE TABLE "relatorio_semestral" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "situacao" TEXT NOT NULL,
    -- Versão de conteúdo vigente.
    "versao_conteudo" INTEGER NOT NULL,
    -- Etapa da nova versão durante a retificação (CT-19).
    "etapa_retificacao" TEXT,
    -- Ajuste pedido: bloco e comentário.
    "bloco_ajuste" TEXT,
    "pedido_ajuste" TEXT,
    -- Controle de concorrência (versão esperada).
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "relatorio_semestral_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "relatorio_semestral_situacao_check" CHECK ("situacao" IN ('Em análise', 'Devolvido para ajuste',
      'Aprovado', 'Em retificação', 'Retificado')),
    CONSTRAINT "relatorio_semestral_etapa_check" CHECK (("situacao" = 'Em retificação') = ("etapa_retificacao" IS NOT NULL)
      AND ("etapa_retificacao" IS NULL OR "etapa_retificacao" IN ('Em preparação', 'Em revisão', 'Ajustes solicitados')))
);
CREATE UNIQUE INDEX "relatorio_semestral_jornada_id_key" ON "relatorio_semestral"("jornada_id");
ALTER TABLE "relatorio_semestral" ADD CONSTRAINT "relatorio_semestral_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "relatorio_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "relatorio_id" UUID NOT NULL,
    "versao_conteudo" INTEGER NOT NULL,
    -- Os cinco blocos institucionais, na ordem.
    "blocos" TEXT[] NOT NULL,
    -- Enviada durante a retificação (CT-19).
    "retificacao" BOOLEAN NOT NULL DEFAULT false,
    "autor_id" UUID NOT NULL,
    "data" DATE NOT NULL DEFAULT CURRENT_DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "relatorio_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "relatorio_versao_blocos_check" CHECK (cardinality("blocos") = 5)
);
CREATE UNIQUE INDEX "relatorio_versao_key" ON "relatorio_versao"("relatorio_id", "versao_conteudo");
ALTER TABLE "relatorio_versao" ADD CONSTRAINT "relatorio_versao_relatorio_id_fkey"
  FOREIGN KEY ("relatorio_id") REFERENCES "relatorio_semestral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "relatorio_versao" ADD CONSTRAINT "relatorio_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "relatorio_decisao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "relatorio_id" UUID NOT NULL,
    "versao_conteudo" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "bloco" TEXT,
    "comentario" TEXT,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "relatorio_decisao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "relatorio_decisao_acao_check" CHECK ("acao" IN ('Aprovado', 'Devolvido para ajuste',
      'Retificação aprovada', 'Ajuste solicitado na retificação')),
    CONSTRAINT "relatorio_decisao_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao'))
);
CREATE INDEX "relatorio_decisao_relatorio_id_idx" ON "relatorio_decisao"("relatorio_id");
ALTER TABLE "relatorio_decisao" ADD CONSTRAINT "relatorio_decisao_relatorio_id_fkey"
  FOREIGN KEY ("relatorio_id") REFERENCES "relatorio_semestral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "relatorio_decisao" ADD CONSTRAINT "relatorio_decisao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Solicitação de retificação (ESC-77) e decisão (ESC-78).
CREATE TABLE "relatorio_retificacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "relatorio_id" UUID NOT NULL,
    "versao_conteudo" INTEGER NOT NULL,
    "situacao_origem" TEXT NOT NULL,
    "justificativa" TEXT NOT NULL,
    "solicitado_por" UUID NOT NULL,
    "solicitado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" TEXT NOT NULL DEFAULT 'Aguardando decisão',
    "decidido_por" UUID,
    "decidido_em" TIMESTAMPTZ(3),
    "comentario" TEXT,
    CONSTRAINT "relatorio_retificacao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "relatorio_retificacao_origem_check" CHECK ("situacao_origem" IN ('Aprovado', 'Retificado')),
    CONSTRAINT "relatorio_retificacao_estado_check" CHECK ("estado" IN ('Aguardando decisão', 'Autorizada', 'Recusada')),
    CONSTRAINT "relatorio_retificacao_justificativa_check" CHECK (char_length(btrim("justificativa")) > 0),
    CONSTRAINT "relatorio_retificacao_decisao_check" CHECK (("estado" = 'Aguardando decisão') = ("decidido_por" IS NULL))
);
-- Uma solicitação aguardando decisão por relatório.
CREATE UNIQUE INDEX "relatorio_retificacao_pendente_key" ON "relatorio_retificacao"("relatorio_id")
  WHERE "estado" = 'Aguardando decisão';
ALTER TABLE "relatorio_retificacao" ADD CONSTRAINT "relatorio_retificacao_relatorio_id_fkey"
  FOREIGN KEY ("relatorio_id") REFERENCES "relatorio_semestral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "relatorio_retificacao" ADD CONSTRAINT "relatorio_retificacao_solicitado_por_fkey"
  FOREIGN KEY ("solicitado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "relatorio_retificacao" ADD CONSTRAINT "relatorio_retificacao_decidido_por_fkey"
  FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Tentativas de entrega à família (ESC-06), registradas fora do Portal.
CREATE TABLE "relatorio_entrega" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "relatorio_id" UUID NOT NULL,
    "versao_conteudo" INTEGER NOT NULL,
    "meio" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "responsavel" TEXT NOT NULL,
    "resultado" TEXT NOT NULL,
    "observacao" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "relatorio_entrega_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "relatorio_entrega_meio_check" CHECK ("meio" IN ('WhatsApp', 'E-mail', 'Presencial', 'Outro')),
    CONSTRAINT "relatorio_entrega_resultado_check" CHECK ("resultado" IN ('Entregue', 'Falha na entrega')),
    CONSTRAINT "relatorio_entrega_campos_check" CHECK (char_length(btrim("responsavel")) > 0 AND char_length(btrim("observacao")) > 0)
);
CREATE INDEX "relatorio_entrega_relatorio_id_idx" ON "relatorio_entrega"("relatorio_id");
ALTER TABLE "relatorio_entrega" ADD CONSTRAINT "relatorio_entrega_relatorio_id_fkey"
  FOREIGN KEY ("relatorio_id") REFERENCES "relatorio_semestral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "relatorio_entrega" ADD CONSTRAINT "relatorio_entrega_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Ciclos
CREATE TABLE "ciclo" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "prazo" DATE NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'Aberto',
    "origem" TEXT NOT NULL,
    "criado_por" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ciclo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ciclo_tipo_check" CHECK ("tipo" IN ('Relatório semestral', 'Revisão do mapa', 'Revisão do Momento Atual')),
    CONSTRAINT "ciclo_situacao_check" CHECK ("situacao" IN ('Aberto', 'Encerrado')),
    CONSTRAINT "ciclo_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao')),
    CONSTRAINT "ciclo_nome_check" CHECK (char_length(btrim("nome")) > 0)
);
ALTER TABLE "ciclo" ADD CONSTRAINT "ciclo_criado_por_fkey"
  FOREIGN KEY ("criado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ciclo_historico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ciclo_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "prazo" DATE NOT NULL,
    "motivo" TEXT,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ciclo_historico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ciclo_historico_acao_check" CHECK ("acao" IN ('Abertura', 'Atualizar prazo', 'Encerrar ciclo', 'Reabrir ciclo'))
);
CREATE INDEX "ciclo_historico_ciclo_id_idx" ON "ciclo_historico"("ciclo_id");
ALTER TABLE "ciclo_historico" ADD CONSTRAINT "ciclo_historico_ciclo_id_fkey"
  FOREIGN KEY ("ciclo_id") REFERENCES "ciclo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ciclo_historico" ADD CONSTRAINT "ciclo_historico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ciclo_tarefa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ciclo_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    -- Versão da entrega do professor na abertura do ciclo.
    "base" INTEGER NOT NULL,
    -- Última análise (vale para a versão analisada).
    "analise_situacao" TEXT,
    "analise_versao" INTEGER,
    "analise_nota" TEXT,
    "analise_dimensao" TEXT,
    "versao" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "ciclo_tarefa_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ciclo_tarefa_analise_check" CHECK ("analise_situacao" IS NULL
      OR "analise_situacao" IN ('Concluído', 'Devolvido para ajuste'))
);
CREATE UNIQUE INDEX "ciclo_tarefa_key" ON "ciclo_tarefa"("ciclo_id", "jornada_id");
ALTER TABLE "ciclo_tarefa" ADD CONSTRAINT "ciclo_tarefa_ciclo_id_fkey"
  FOREIGN KEY ("ciclo_id") REFERENCES "ciclo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ciclo_tarefa" ADD CONSTRAINT "ciclo_tarefa_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ciclo_tarefa_analise" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tarefa_id" UUID NOT NULL,
    "situacao" TEXT NOT NULL,
    "versao_entrega" INTEGER NOT NULL,
    "nota" TEXT NOT NULL,
    "dimensao" TEXT,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ciclo_tarefa_analise_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ciclo_tarefa_analise_situacao_check" CHECK ("situacao" IN ('Concluído', 'Devolvido para ajuste'))
);
CREATE INDEX "ciclo_tarefa_analise_tarefa_id_idx" ON "ciclo_tarefa_analise"("tarefa_id");
ALTER TABLE "ciclo_tarefa_analise" ADD CONSTRAINT "ciclo_tarefa_analise_tarefa_id_fkey"
  FOREIGN KEY ("tarefa_id") REFERENCES "ciclo_tarefa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ciclo_tarefa_analise" ADD CONSTRAINT "ciclo_tarefa_analise_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Proteções
CREATE TRIGGER "relatorio_semestral_versionado" BEFORE UPDATE OR DELETE ON "relatorio_semestral"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "ciclo_versionado" BEFORE UPDATE OR DELETE ON "ciclo"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "ciclo_tarefa_versionada" BEFORE UPDATE OR DELETE ON "ciclo_tarefa"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE FUNCTION "relatorio_retificacao_decisao_unica"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Solicitação de retificação não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."estado" <> 'Aguardando decisão' OR NEW."id" <> OLD."id" OR NEW."relatorio_id" <> OLD."relatorio_id"
     OR NEW."versao_conteudo" <> OLD."versao_conteudo" OR NEW."justificativa" <> OLD."justificativa"
     OR NEW."solicitado_por" <> OLD."solicitado_por" OR NEW."solicitado_em" <> OLD."solicitado_em"
     OR NEW."situacao_origem" <> OLD."situacao_origem" THEN
    RAISE EXCEPTION 'Retificação: a solicitação não muda e a decisão é única.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "relatorio_retificacao_protegida" BEFORE UPDATE OR DELETE ON "relatorio_retificacao"
  FOR EACH ROW EXECUTE FUNCTION "relatorio_retificacao_decisao_unica"();
CREATE TRIGGER "relatorio_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "relatorio_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "relatorio_decisao_so_inclusao" BEFORE UPDATE OR DELETE ON "relatorio_decisao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "relatorio_entrega_so_inclusao" BEFORE UPDATE OR DELETE ON "relatorio_entrega"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "ciclo_historico_so_inclusao" BEFORE UPDATE OR DELETE ON "ciclo_historico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "ciclo_tarefa_analise_so_inclusao" BEFORE UPDATE OR DELETE ON "ciclo_tarefa_analise"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "relatorio_semestral", "relatorio_retificacao", "ciclo", "ciclo_tarefa" TO "larmonia_app";
GRANT SELECT, INSERT ON "relatorio_versao", "relatorio_decisao", "relatorio_entrega", "ciclo_historico",
  "ciclo_tarefa_analise" TO "larmonia_app";
