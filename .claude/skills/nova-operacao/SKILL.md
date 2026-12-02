---
name: nova-operacao
description: Implementa uma operação institucional ou regra de negócio no Portal Larmonia de dentro para fora (documentacao/v1.6 -> Prisma -> serviço transacional -> domínio -> feature -> testes).
---

# Receita `/nova-operacao`: Operação Institucional de Dentro para Fora

1. **Leitura obrigatória (`documentacao/` e `codigo/`):**
   - `AGENTS.md` e `codigo/CLAUDE.md`
   - `documentacao/01-auditoria-afi-01/v1.6/CT_CONTRATOS_FUNCIONAIS_V1.6.md`
   - `documentacao/01-auditoria-afi-01/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md`
   - `documentacao/01-auditoria-afi-01/v1.6/E7A_MODELO_DADOS_ESTADOS_V1.6.md`
   - `documentacao/01-auditoria-afi-01/v1.6/CA_CRITERIOS_ACEITE_V1.6.md`
   - `codigo/docs/PERMISSOES-E-ENTREGA.md` e `codigo/prisma/schema.prisma`
2. **Checagem de bloqueios (`E8_PENDENCIAS_V1.6.md`):**
   - Confirme se a operação não depende de validação jurídica pendente, homologação da Coordenação (ex.: Nível 3/MISA) ou autorização de fase da Direção.
3. **Banco e Migrações (`codigo/prisma/`):**
   - Alinhe tipos e transições de estado com `E7A_MODELO_DADOS_ESTADOS_V1.6.md`.
   - Nunca edite migração já aplicada; crie nova migração versionada se houver mudança de schema.
4. **Camada de Servidor (`codigo/src/server/servicos/`):**
   - Toda operação institucional roda em **transação** com:
     - verificação de **autorização no servidor** (deny-by-default: perfil, titularidade, impedimento e escopo de núcleo conforme `E5_MATRIZ_PERMISSOES_V1.6.md`);
     - **versão esperada** (controle de concorrência);
     - **chave de operação** (idempotência);
     - **auditoria referencial** (sem conteúdo C1, C2 ou C3);
     - **data e hora do servidor** (nunca confiar no relógio do navegador).
5. **Domínio e Interface (`codigo/src/domain/` → `codigo/src/features/`):**
   - Mantenha regras e invariantes em `domain/` / `server/servicos/`, nunca em componentes visuais.
6. **Testes (`codigo/tests/`):**
   - Cubra todos os critérios de `CA_CRITERIOS_ACEITE_V1.6.md` (positivos e negativos: autorização, titularidade, versão, período e impedimento) e valide com `npx tsc --noEmit`, `npm test` e `npm run test:fase1`.
