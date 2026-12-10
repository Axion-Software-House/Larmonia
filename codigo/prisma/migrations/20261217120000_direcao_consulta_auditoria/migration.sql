-- Módulo da Direção · D-04 Auditoria Institucional (F2): consulta da
-- auditoria central pela aplicação, sem leitura direta da tabela.
--
-- A tabela "auditoria" continua só de acréscimo e sem SELECT para a
-- aplicação (F1.2). A consulta passa por esta função, do mesmo dono da
-- função de escrita (larmonia_auditoria), que devolve só os campos
-- referenciais (ato, entidade, versões, categoria, autor e data), nunca
-- conteúdo C1, C2 ou C3, que a auditoria não guarda. Quem pode consultar
-- (só a Direção, competência exclusiva; E5 v1.6) é decidido no serviço
-- (src/server/servicos/direcao/auditoria.ts), como nas demais operações.
CREATE FUNCTION "consultar_auditoria"(p_limite INTEGER)
RETURNS TABLE (
  "id" BIGINT,
  "ocorrido_em" TIMESTAMPTZ,
  "ator_id" UUID,
  "operacao" TEXT,
  "entidade" TEXT,
  "entidade_id" TEXT,
  "versao_antes" INTEGER,
  "versao_depois" INTEGER,
  "categoria" TEXT
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT a."id", a."ocorrido_em", a."ator_id", a."operacao", a."entidade", a."entidade_id",
         a."versao_antes", a."versao_depois", a."categoria"
    FROM "auditoria" a
   ORDER BY a."ocorrido_em" DESC, a."id" DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limite, 500), 1), 5000)
$$;
-- Mesmo procedimento da função de escrita: o novo dono precisa poder criar
-- no esquema só durante a transferência.
GRANT USAGE, CREATE ON SCHEMA public TO "larmonia_auditoria";
ALTER FUNCTION "consultar_auditoria"(INTEGER) OWNER TO "larmonia_auditoria";
REVOKE CREATE ON SCHEMA public FROM "larmonia_auditoria";
REVOKE ALL ON FUNCTION "consultar_auditoria"(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "consultar_auditoria"(INTEGER) TO "larmonia_app";
