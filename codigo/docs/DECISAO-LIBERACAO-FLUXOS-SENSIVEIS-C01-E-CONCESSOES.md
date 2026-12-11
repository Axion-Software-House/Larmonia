# Liberação dos fluxos sensíveis (C-01) e fluxo de aprovação/segregação da D-03

**Data:** 11/12/2026
**Origem:** manifestação da Direção do projeto, comunicada pelo responsável pelo projeto na AXION.
**Itens liberados:**
- **E8 · C-01:** ativação dos fluxos sensíveis no servidor — Histórico de Ocorrências Institucionais (CT-14), impedimento (CT-15), designação excepcional (CT-21) e concessões extraordinárias (D14 / D-03).
- **D-03 · DI-07 / DI-06 (pendência 5):** estados de solicitação, aprovação e recusa da concessão extraordinária (`Solicitada`, `Ativo`, `Recusada`, `Revogado`, `Encerrado`).
- **D-03 · DI-07 (pendência 2):** segregação entre solicitante e aprovador (quem solicita a concessão não pode aprová-la, recusá-la nem ativá-la), além da vedação à autossolicitação e autoaprovação.

## O que muda

- A trava `LARMONIA_VALIDACAO_JURIDICA_C01` foi retirada das rotas e serviços da Direção (`ativacao-juridica.ts`, `ocorrencias.ts`, rotas de concessões, impedimentos, designações e desfecho) e dos avisos de bloqueio na interface (`direcao-servidor.tsx`).
- Permanecem integralmente preservadas todas as regras de competência (`E5`), sigilo da categoria `C2`, impedimentos (`CT-15`), designação excepcional (`CT-21`), ocorrências (`CT-14`), auditoria referencial, controle de concorrência (`E-VER`) e idempotência (`E-DUP`).
- Na D-03, novas concessões passam a nascer como `Solicitada` (solicitáveis por Coordenação ou Direção, sem efeito autorizador até aprovação por outra integrante da Direção) e recebem aprovação ou recusa registrada em nova versão imutável, com segregação garantida no servidor e no banco de dados.

## Pendência

Anexar a manifestação formal da Direção em `documentacao/` quando existir por escrito, para que a decisão fique rastreável pela hierarquia oficial.
