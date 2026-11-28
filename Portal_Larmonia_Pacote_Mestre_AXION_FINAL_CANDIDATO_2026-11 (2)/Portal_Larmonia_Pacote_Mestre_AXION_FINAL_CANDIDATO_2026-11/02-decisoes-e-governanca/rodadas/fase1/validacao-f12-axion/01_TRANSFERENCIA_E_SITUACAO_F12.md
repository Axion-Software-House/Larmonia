# Fase 1 · Transferência da validação da F1.2 à Axion e situação atual

Data: 23/11/2026. Autoridade: Direção. Responsável técnico pela validação: Axion. Apoio técnico e documental: Claude. Avaliação institucional: Lari.

## 1. Registro da transferência

A Direção determinou que a validação técnica da **F1.2 (Servidor e Persistência Básica)** seja feita pela Axion, no ambiente técnico da empresa. A partir desta data:

- a Axion responde pela conferência e, quando necessário, pela correção técnica de:
  - Prisma e migrações;
  - PostgreSQL 17 e Docker;
  - testes automatizados;
  - segurança das dependências;
  - integração ao GitHub;
  - prontidão para a F1.3;
- a Axion escolhe versões e procedimentos compatíveis com os requisitos aprovados, sem submeter cada escolha operacional à Direção;
- mudanças que alterem funcionalidades, permissões institucionais, segurança obrigatória, identidade visual, escopo ou custos exigem autorização específica da Direção;
- o Claude preserva a implementação, não reinicia nem reexecuta a F1.2 e passa a apoiar com documentação, análise e testes com dados fictícios.

**A F1.2 permanece tecnicamente pendente de validação.** Nenhuma fase posterior está autorizada.

## 2. Pacote de referência

| Item                  | Valor                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Pacote                | `Portal_Larmonia_Fase1_F12_Fundacoes_2026-11.zip`                                                              |
| SHA-256               | `8d9a01df63b02e0d82294f123a691eccee76899c6a75bb58285bd6b61320c8f9`                                             |
| Ramo                  | `fase1-fundacoes`                                                                                              |
| Commit final entregue | `09abae4`                                                                                                      |
| Marcos preservados    | `71796a1` (original), `592f6ad` (Fase 0), `1b7bf5b`, `bafa4eb`, `06dd8b0` (F1.1)                               |
| Commits da F1.2       | `4842cc7`, `051ebb5`, `15a074b`, `8abc766`, `09abae4`                                                          |
| Conteúdo              | Código (`codigo/`), bundle git do ramo, 8 patches desde `592f6ad`, documentos E1 a E8, DS-LARMONIA, evidências |

## 3. Quadro de situação da F1.2

| Componente                              | Entregue pelo Claude                                                                                          | Situação                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Execução com servidor                   | Next.js 16.3.5 sem exportação estática; rota `/api/saude` sem dados                                           | Funcionou no ambiente isolado; **validação Axion pendente**         |
| Camada de serviços                      | `src/server`: transação, erros padronizados, operação de referência ESC-36, consultas de escopo por núcleo    | Idem                                                                |
| Persistência                            | `prisma/schema.prisma` (8 modelos) e 2 migrações no formato do Prisma Migrate                                 | **Não validadas pelo Prisma**: motor bloqueado no ambiente isolado  |
| Acesso ao banco                         | Driver `pg`, solução temporária autorizada                                                                    | **Não é definitivo**; troca pelo cliente Prisma a critério da Axion |
| Banco de desenvolvimento                | `docker-compose.yml` com `postgres:17`; testes executados em PostgreSQL 16.15 local                           | PostgreSQL 17 **não executado** (imagem bloqueada)                  |
| Papéis e proteção do histórico          | Migração, aplicação, auditoria; auditoria só acrescenta; histórico de titularidade e de atribuições protegido | Testado em 16.15; validação Axion pendente                          |
| Testes                                  | 145 (marco) + 54 (Fase 0) + 17 (servidor) passando; 14 pendentes mantidos; `tsc` sem erros                    | Executados no ambiente isolado; reexecução pela Axion pendente      |
| Telas                                   | 26/26 capturas sem diferença em relação a `592f6ad`                                                           | Preservadas                                                         |
| Dependências                            | Alertas do `npm audit` listados no E5 da F1.2                                                                 | **Avaliação da Axion pendente**                                     |
| GitHub                                  | Arquivo de verificação automática proposto (`.github/workflows/verificacao.yml`)                              | Código ainda **não integrado** ao repositório da Axion              |
| Design System, núcleos, Singular, DV-12 | Documentados                                                                                                  | Fora da validação técnica; seguem nas frentes institucionais        |
