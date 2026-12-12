-- F2 · Atendimento (A-01) e Área Técnica (T-01 a T-04), trazidos para a V1.0
-- com autorização da Direção informada pelo responsável em 11/12/2026
-- (o E3 v1.2 os classificava como "C (posterior)").
--
-- 1. Competências novas: `atendimento` (A-01) e `tecnico` (T-01 a T-04).
--    Nenhuma das duas dá acesso às categorias A a E da E5 v1.6; cada
--    operação as confere no servidor (deny-by-default).
-- 2. ESC-44 · retorno do Atendimento sobre a inconsistência encaminhada
--    (só inclusão); a inconsistência recebe a situação informada com nova
--    versão (o gatilho `inconsistencia_protegida` já exige versão + 1).
-- 3. ESC-45, ESC-46, ESC-47 · registros técnicos versionados (plano de
--    reprocessamento, conferência de matriz, plano de verificação de
--    recuperação). Registram; não executam sincronização, publicação nem
--    restauração (DPD20 E2: "funções de operação com registro técnico").
-- 4. Chamados de suporte de funcionamento (T-04; P-15 e S-11): relato
--    imutável, situação com nova versão e eventos só de inclusão.

-- 1. Competências -----------------------------------------------------------
ALTER TABLE "competencia_conta" DROP CONSTRAINT "competencia_conta_competencia_check";
ALTER TABLE "competencia_conta" ADD CONSTRAINT "competencia_conta_competencia_check"
  CHECK ("competencia" IN ('direcao', 'coordenacao', 'professor', 'atendimento', 'tecnico'));

-- 2. ESC-44 · retorno do Atendimento -----------------------------------------
CREATE TABLE "inconsistencia_retorno_atendimento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inconsistencia_id" UUID NOT NULL,
    "situacao" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "versao_inconsistencia" INTEGER NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inconsistencia_retorno_atendimento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inconsistencia_retorno_atendimento_situacao_check" CHECK ("situacao" IN (
      'Em conferência no Emusys', 'Aguardando informação', 'Correção na origem concluída')),
    CONSTRAINT "inconsistencia_retorno_atendimento_origem_check" CHECK ("origem" IN ('atendimento', 'direcao')),
    CONSTRAINT "inconsistencia_retorno_atendimento_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
CREATE INDEX "inconsistencia_retorno_atendimento_inconsistencia_id_idx"
  ON "inconsistencia_retorno_atendimento"("inconsistencia_id");
ALTER TABLE "inconsistencia_retorno_atendimento" ADD CONSTRAINT "inconsistencia_retorno_atendimento_inconsistencia_id_fkey"
  FOREIGN KEY ("inconsistencia_id") REFERENCES "inconsistencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inconsistencia_retorno_atendimento" ADD CONSTRAINT "inconsistencia_retorno_atendimento_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "inconsistencia_retorno_atendimento_so_inclusao"
  BEFORE UPDATE OR DELETE ON "inconsistencia_retorno_atendimento"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

-- 3. ESC-45 a ESC-47 · registros técnicos ------------------------------------
CREATE TABLE "registro_tecnico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" TEXT NOT NULL,
    "versao" INTEGER NOT NULL,
    "campos" JSONB NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "anterior_id" UUID,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "registro_tecnico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "registro_tecnico_tipo_check" CHECK ("tipo" IN (
      'reprocessamento', 'conferencia_matriz', 'verificacao_recuperacao')),
    CONSTRAINT "registro_tecnico_origem_check" CHECK ("origem" IN ('tecnico', 'direcao')),
    CONSTRAINT "registro_tecnico_versao_check" CHECK ("versao" >= 1),
    CONSTRAINT "registro_tecnico_campos_check" CHECK (jsonb_typeof("campos") = 'object'),
    CONSTRAINT "registro_tecnico_anterior_check" CHECK (("versao" = 1) = ("anterior_id" IS NULL))
);
CREATE UNIQUE INDEX "registro_tecnico_tipo_versao_key" ON "registro_tecnico"("tipo", "versao");
ALTER TABLE "registro_tecnico" ADD CONSTRAINT "registro_tecnico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "registro_tecnico" ADD CONSTRAINT "registro_tecnico_anterior_id_fkey"
  FOREIGN KEY ("anterior_id") REFERENCES "registro_tecnico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "registro_tecnico_so_inclusao" BEFORE UPDATE OR DELETE ON "registro_tecnico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

-- 4. Chamados de suporte de funcionamento -------------------------------------
CREATE TABLE "chamado_suporte" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "solicitante_id" UUID NOT NULL,
    "area" TEXT NOT NULL,
    "assunto" TEXT NOT NULL,
    "tela" TEXT NOT NULL,
    "ocorrido" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'Aguardando análise técnica',
    "versao" INTEGER NOT NULL DEFAULT 1,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chamado_suporte_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chamado_suporte_area_check" CHECK ("area" IN (
      'professor', 'coordenacao', 'direcao', 'atendimento', 'tecnico')),
    CONSTRAINT "chamado_suporte_assunto_check" CHECK ("assunto" IN (
      'Navegação ou botão', 'Registro ou rascunho não salvo', 'Pedido ou resposta não chegou',
      'Acesso ou permissão', 'Integração com Emusys', 'Relatório ou exportação', 'Formação MIL',
      'Outro problema')),
    CONSTRAINT "chamado_suporte_situacao_check" CHECK ("situacao" IN (
      'Aguardando análise técnica', 'Em análise técnica', 'Aguardando informação',
      'Correção disponibilizada', 'Resolvido')),
    CONSTRAINT "chamado_suporte_textos_check" CHECK (
      char_length(btrim("tela")) > 0 AND char_length(btrim("ocorrido")) > 0
      AND char_length(btrim("texto")) > 0)
);
CREATE INDEX "chamado_suporte_solicitante_id_idx" ON "chamado_suporte"("solicitante_id");
ALTER TABLE "chamado_suporte" ADD CONSTRAINT "chamado_suporte_solicitante_id_fkey"
  FOREIGN KEY ("solicitante_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION "chamado_suporte_protegido"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Chamado não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."solicitante_id" <> OLD."solicitante_id"
     OR NEW."area" <> OLD."area" OR NEW."assunto" <> OLD."assunto" OR NEW."tela" <> OLD."tela"
     OR NEW."ocorrido" <> OLD."ocorrido" OR NEW."texto" <> OLD."texto"
     OR NEW."registrado_em" <> OLD."registrado_em" OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Chamado: o relato não muda; só a situação, com nova versão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "chamado_suporte_protegido" BEFORE UPDATE OR DELETE ON "chamado_suporte"
  FOR EACH ROW EXECUTE FUNCTION "chamado_suporte_protegido"();

CREATE TABLE "chamado_suporte_evento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chamado_id" UUID NOT NULL,
    "acao" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "situacao_depois" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chamado_suporte_evento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chamado_suporte_evento_acao_check" CHECK ("acao" IN (
      'Retorno técnico', 'Acrescentar informação', 'O problema continua', 'Confirmar solução')),
    CONSTRAINT "chamado_suporte_evento_origem_check" CHECK ("origem" IN ('tecnico', 'solicitante')),
    CONSTRAINT "chamado_suporte_evento_texto_check" CHECK (char_length(btrim("texto")) > 0)
);
CREATE INDEX "chamado_suporte_evento_chamado_id_idx" ON "chamado_suporte_evento"("chamado_id");
ALTER TABLE "chamado_suporte_evento" ADD CONSTRAINT "chamado_suporte_evento_chamado_id_fkey"
  FOREIGN KEY ("chamado_id") REFERENCES "chamado_suporte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "chamado_suporte_evento" ADD CONSTRAINT "chamado_suporte_evento_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "chamado_suporte_evento_so_inclusao" BEFORE UPDATE OR DELETE ON "chamado_suporte_evento"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

-- Permissões da aplicação -----------------------------------------------------
GRANT SELECT, INSERT ON "inconsistencia_retorno_atendimento", "registro_tecnico", "chamado_suporte_evento"
  TO "larmonia_app";
GRANT SELECT, INSERT, UPDATE ON "chamado_suporte" TO "larmonia_app";
