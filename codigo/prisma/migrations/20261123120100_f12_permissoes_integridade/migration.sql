-- F1.2 · Permissões e proteção do histórico.
-- Pré-requisito: os papéis `larmonia_app` (aplicação) e `larmonia_auditoria`
-- (dono da função de auditoria, sem login) existem no cluster. Em
-- desenvolvimento são criados por docker/postgres/init/01-papeis.sh, que
-- também concede `larmonia_auditoria` ao papel de migração.
-- Esta migração roda com o papel de migração, dono das tabelas.

-- 1. Auditoria só acrescenta: nenhuma alteração ou exclusão, para ninguém.
CREATE FUNCTION "auditoria_imutavel"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Auditoria é somente acréscimo: % não permitido.', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END $$;
CREATE TRIGGER "auditoria_sem_update" BEFORE UPDATE OR DELETE ON "auditoria"
  FOR EACH ROW EXECUTE FUNCTION "auditoria_imutavel"();
CREATE TRIGGER "auditoria_sem_truncate" BEFORE TRUNCATE ON "auditoria"
  FOR EACH STATEMENT EXECUTE FUNCTION "auditoria_imutavel"();

-- 2. Escrita de auditoria só pela função, com data e hora do servidor.
CREATE FUNCTION "registrar_auditoria"(
  p_ator UUID, p_operacao TEXT, p_entidade TEXT, p_entidade_id TEXT,
  p_versao_antes INTEGER, p_versao_depois INTEGER, p_categoria TEXT, p_referencias JSONB
) RETURNS BIGINT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE novo BIGINT;
BEGIN
  INSERT INTO "auditoria" ("ator_id", "operacao", "entidade", "entidade_id",
    "versao_antes", "versao_depois", "categoria", "referencias")
  VALUES (p_ator, p_operacao, p_entidade, p_entidade_id,
    p_versao_antes, p_versao_depois, p_categoria, COALESCE(p_referencias, '{}'))
  RETURNING "id" INTO novo;
  RETURN novo;
END $$;
-- Transferir a função exige que o novo dono possa criar no esquema; o
-- privilégio é concedido só durante a transferência.
GRANT USAGE, CREATE ON SCHEMA public TO "larmonia_auditoria";
ALTER FUNCTION "registrar_auditoria"(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, JSONB) OWNER TO "larmonia_auditoria";
REVOKE CREATE ON SCHEMA public FROM "larmonia_auditoria";
GRANT INSERT, SELECT ON "auditoria" TO "larmonia_auditoria";
GRANT USAGE ON SEQUENCE "auditoria_id_seq" TO "larmonia_auditoria";
REVOKE ALL ON FUNCTION "registrar_auditoria"(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "registrar_auditoria"(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, JSONB) TO "larmonia_app";

-- 3. Período de titularidade encerrado é histórico: não muda mais. Em aberto,
-- só pode receber a data de fim (encerramento), uma única vez.
CREATE FUNCTION "periodo_titularidade_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Período de titularidade não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id"
     OR NEW."profissional_id" <> OLD."profissional_id" OR NEW."tipo" <> OLD."tipo"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em"
     OR NEW."registrado_por" <> OLD."registrado_por" THEN
    RAISE EXCEPTION 'Período de titularidade é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "periodo_titularidade_protegido" BEFORE UPDATE OR DELETE ON "periodo_titularidade"
  FOR EACH ROW EXECUTE FUNCTION "periodo_titularidade_historico"();

-- 4. Atribuição de núcleo: mesma regra (histórico das responsabilidades).
CREATE FUNCTION "atribuicao_nucleo_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Atribuição de núcleo não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."profissional_id" <> OLD."profissional_id"
     OR NEW."nucleo_id" <> OLD."nucleo_id" OR NEW."decidido_por" <> OLD."decidido_por"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Atribuição de núcleo é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "atribuicao_nucleo_protegida" BEFORE UPDATE OR DELETE ON "atribuicao_nucleo"
  FOR EACH ROW EXECUTE FUNCTION "atribuicao_nucleo_historico"();

-- 5. Permissões da aplicação: sem DELETE em nada; sem acesso direto à auditoria.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO "larmonia_app";
GRANT SELECT ON "nucleo_formacao" TO "larmonia_app";
GRANT SELECT, INSERT, UPDATE ON "profissional", "pessoa", "jornada",
  "periodo_titularidade", "atribuicao_nucleo" TO "larmonia_app";
GRANT SELECT, INSERT ON "chave_operacao" TO "larmonia_app";
