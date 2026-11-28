# Fase 1 · E1 · Registro de encerramento da F1.1

Data: 23/11/2026. Autoridade: Direção, que acolheu o parecer institucional da Lari. Ramo `fase1-fundacoes`.

## 1. Situação da F1.1

A F1.1 está **concluída na dimensão institucional e documental**. As escolhas técnicas específicas, como biblioteca, ferramenta de migração, versões e repositório, **ainda dependem da confirmação do desenvolvedor**. A F1.1 não é reiniciada e as quatro deliberações não são repetidas.

## 2. Decisões expressas da Direção (não serão submetidas de novo)

| Tema | Decisão |
| --- | --- |
| Autenticação | AU-1: autenticação integrada ao Portal, com biblioteca madura e mantida |
| Segundo fator | TOTP obrigatório para contas com competências da Direção e da Coordenação |
| Desenvolvimento | PostgreSQL local em contêiner, ambiente isolado e dados fictícios |
| Emusys | Nenhuma conexão real nesta fase |
| Gestão de contas | LF-01B: procedimento administrativo seguro e auditado |
| Credenciais | Segredos fora do repositório; divisão de responsabilidades aprovada |
| Contrato | A Fase 1 está abrangida pelo contrato existente |
| Infraestrutura definitiva | Escolha posterior, em conjunto com o desenvolvedor |

## 3. Estado das confirmações técnicas

| Item | Situação em 23/11/2026 |
| --- | --- |
| A · Biblioteca de autenticação | Pendente de manifestação do desenvolvedor |
| B · Migração e acesso ao banco | Pendente |
| C · Versão do PostgreSQL | Pendente |
| D · Ambiente local em contêiner | Pendente |
| E · Repositório e controle de versões | Pendente |
| F · Integração entre os ambientes | Pendente |

Não há manifestação documentada do desenvolvedor. Nenhuma escolha está registrada como confirmada.

## 4. Correção documental da DV-11

Acesso indevido a uma Jornada **com sessão válida** produz erro de permissão (**E-PERM**). O erro de ausência de sessão (**E-AUT**) vale só para tentativas sem sessão. O teste pendente nº 5 da Fase 0 cita E-AUT; ele continua inalterado no histórico da Fase 0, e o teste executável da Fase 1 usará E-PERM.

## 5. Preservação

- Marco original `71796a1`.
- Fase 0 `592f6ad`.
- Ramo `fase1-fundacoes`, com os commits documentais da F1.1 `1b7bf5b` e `bafa4eb`.

Verificação em 23/11/2026: o código do ramo é idêntico ao de `592f6ad`; `tsc` passa sem erros; `npm test` termina sem erros, com 145 testes originais e 54 da Fase 0 passando e os 14 casos pendentes mantidos.
