# Fase 1 · E5 · Controle de continuidade

Data: 23/11/2026. Este controle atualiza `docs/fase1/F1_CONTROLE_DIVERGENCIAS_PENDENTES.md` (preservado) e passa a ser o quadro vigente.

## 1. Decisões já aprovadas

| Decisão | Origem |
| --- | --- |
| AU-1; TOTP para Direção e Coordenação; LF-01B | F1.1 (20/11/2026); D2 e D5 |
| PostgreSQL local em contêiner, isolado, dados fictícios; sem Emusys | F1.1 |
| Segredos fora do repositório; divisão de responsabilidades | F1.1 |
| Fase 1 abrangida pelo contrato existente | F1.1 |
| Infraestrutura definitiva escolhida depois, com o desenvolvedor | F1.1 |
| **DV-10: regra de retificação controlada de relatórios** | **Ratificada em 23/11/2026** (E3) |
| D1 a D5; RPO de até 1 h e RTO de até 4 h como metas | Etapa 5 |

## 2. Confirmações técnicas pendentes (desenvolvedor)

| Item | Situação |
| --- | --- |
| A · Biblioteca de autenticação | Aguardando resposta ao E2 |
| B · Migração e acesso ao banco | Aguardando |
| C · Versão do PostgreSQL | Aguardando |
| D · Ambiente local em contêiner | Aguardando |
| E · Repositório sob titularidade institucional, ramos, revisão, acesso, testes automáticos | Aguardando |
| F · Integração entre o ambiente do Claude e o do desenvolvedor | Aguardando |

## 3. Divergências institucionais

| Id | Situação | Marco |
| --- | --- | --- |
| DV-10 | Regra ratificada; implementação na camada de serviços, P-09 inalterada até lá | Marco do fluxo de relatórios |

## 4. Divergências pedagógicas

| Id | Situação |
| --- | --- |
| DV-12 | Encaminhada à Coordenação (E4). Recomendação da Lari: alternativa A. P-08 e P-16 inalteradas |

## 5. Requisitos de segurança e integridade (técnicos)

| Id | Requisito | Marco |
| --- | --- | --- |
| DV-11 | **Crítica.** Autorização no servidor; recusa de Jornada fora da carteira com E-PERM (com sessão) e E-AUT (sem sessão) | F1.4 |
| DV-03 | Versão esperada na troca e na substituição de professor | F1.5 |
| DV-13 | Versão esperada na realização do Recital | F1.5 |
| DV-02 | Auditoria referencial, sem cópia de C1, C2 ou C3 | F1.5 |
| DV-08 | Chave de operação (idempotência) | F1.5 |
| DV-09 | Validação de obrigatórios no servidor | F1.2 a F1.5 |
| 14 pendentes da Fase 0 | Mantidos como `todo`; distribuição por marco no controle anterior | F1.3 a F1.5 |
| MFA, auditoria protegida, credencial da aplicação sem alterar histórico | Critérios de aceite 4, 9 e 10 da Fase 1 | F1.3 a F1.5 |

## 6. Pendências institucionais que limitam a execução

- PS-06 C1: só identidades fictícias até o ato formal.
- PS-06 C2: o modelo prevê impedimentos, sem regras reais presumidas.
- Emusys: resposta pendente.
- Telas S não aprovadas: não são incorporadas.
- A01 a A03: só depois da conferência com as versões finais.

## 7. Condições para iniciar a F1.2

| Condição | Situação |
| --- | --- |
| Decisões da F1.1 registradas | Atendida |
| Ramo `fase1-fundacoes` íntegro e testes passando | Atendida (23/11/2026: 145 + 54 passando, 14 pendentes; `tsc` sem erros) |
| Confirmação documentada do desenvolvedor (itens A a F) | **Não atendida** |
| Compatibilidade das escolhas confirmadas com as decisões institucionais | Depende da confirmação |
| Alteração proposta que mude segurança, arquitetura, custos, competências ou escopo | Se houver, vai à Direção antes |

**Resultado:** a F1.2 não foi iniciada. A ausência de resposta do desenvolvedor não é tratada como concordância.

## 8. Ao receber a resposta do desenvolvedor

1. Registrar as escolhas exatamente como confirmadas.
2. Conferir cada uma com os requisitos obrigatórios do E2.
3. Encaminhar à Direção apenas o que mudar segurança, arquitetura, custos, competências ou escopo.
4. Iniciar a F1.2, sem nova aprovação geral da arquitetura.

## 9. Sequência técnica preparada para a F1.2 (para depois da confirmação)

1. Ambiente em contêiner, com segredos descartáveis e banco isolado.
2. Execução com servidor, preservando as rotas e o caminho base.
3. Camada de serviços com uma operação de referência.
4. Migração inicial mínima, com três perfis de banco.
5. Carga de dados fictícios a partir da fixture.
6. Transação de teste com identificadores estáveis e data do servidor.
7. Testes de servidor somados aos 199 atuais, sem remover os 14 pendentes.
8. Evidências e registro do marco.

**Critérios de aceite da F1.2:**

- servidor operando em ambiente isolado;
- dados fictícios persistidos e relidos;
- migrações aplicáveis do zero;
- transação desfeita por inteiro em caso de erro;
- credencial da aplicação sem permissão para alterar auditoria ou versões;
- telas sem mudança visual;
- testes anteriores mantidos.
