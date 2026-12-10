# Fase 1 · Controle técnico de divergências e testes pendentes

Data: 20/11/2026. Origem: Fase 0 (`592f6ad`), preservada sem alteração. Este controle acompanha a Fase 1 e será atualizado a cada marco, sem apagar linhas.

## 1. Divergências

| Id | Operação | Prioridade (autorização da Fase 1) | Marco | Situação | Regra para tratar |
| --- | --- | --- | --- | --- | --- |
| DV-11 | Rotas P, Jornada fora da carteira | **Crítica** | F1.4 | Aberta | Autorização no servidor para leitura e gravação; testes negativos por URL e por identificador |
| DV-03 | ESC-36 troca e substituição de professor | Alta | F1.5 | Aberta | Versão esperada na transação; histórico de titularidade preservado; correção descrita no E4 da Fase 0 |
| DV-13 | ESC-17 realização do Recital | Normal | F1.5 | Aberta | Versão esperada na gravação da realização |
| DV-02 | ESC-61 auditoria | Alta | F1.5 | Aberta | Auditoria referencial, respeitando a categoria original |
| DV-08 | ESC-26 abertura de ciclo | Normal | F1.5 | Aberta | Chave de operação (E-DUP), preservando o contrato |
| DV-09 | ESC-18 obrigatórios só na interface | Normal | F1.2 a F1.5 | Resolvida (09/12/2026, F2) | O servidor exige os mesmos campos (`informarInconsistencia`, E-VAL) e a P-14 passou a gravar por ele (`POST /api/professor/inconsistencias/`) |
| DV-10 | ESC-04 reenvio de relatório aprovado | Depende de ratificação | Após a ratificação | **Bloqueada para o código** | Ver `DV10_RATIFICACAO.md`. P-09 inalterada |
| DV-12 | ESC-08 MISA na P-08 e na P-16 | Depende de validação pedagógica | Após a validação | **Bloqueada para o código** | Ver `DV12_QUADRO_MISA.md`. Observações MISA inalteradas |

## 2. Os 14 testes pendentes da Fase 0

Nenhum será apagado. Cada um vira teste executável quando o componente existir. Até lá, continua como `todo` e aparece na contagem.

| Nº | Arquivo | Caso pendente | Marco previsto |
| --- | --- | --- | --- |
| 1 | concorrencia | DV-08 · reabertura do ciclo com a mesma chave devolve o ciclo criado | F1.5 |
| 2 | concorrencia | DV-03 · C-14 confere versão e recusa com E-VER | F1.5 |
| 3 | concorrencia | DV-03 · conferência e gravação na mesma transação | F1.5 |
| 4 | concorrencia | E-DUP · ESC-14, 18, 21, 26 e 31 com chave de operação | F1.5 |
| 5 | negativos | DV-11 · servidor recusa Jornada fora da carteira | F1.4 |
| 6 | negativos | Perfil · professor não executa operação de Coordenação ou Direção | F1.4 |
| 7 | negativos | Impedimento · registro bloqueado | F1.4 |
| 8 | negativos | Concessão vencida não autoriza (relógio do servidor) | F1.4 |
| 9 | negativos | Designação · autoatribuição recusada | F1.4 |
| 10 | negativos | Finalidade C3 | F1.4 |
| 11 | negativos | MFA · Direção e Coordenação sem segundo fator não acessam (D5) | F1.3 |
| 12 | negativos | Inferência · contagens, listas e erros | F1.4 |
| 13 | negativos | Inferência · busca por homônimo | F1.4 |
| 14 | negativos | Autoria · autor e data da sessão e do servidor | F1.3 e F1.5 |

**Correção registrada (sem alterar a Fase 0):** o caso 5 cita "E-AUT". Pelos erros padronizados da Etapa 3, a recusa por falta de permissão é **E-PERM**. E-AUT é a falta de sessão válida. O teste executável da Fase 1 usará E-PERM, e E-AUT só para a tentativa sem sessão.

## 3. Pendências institucionais respeitadas

| Pendência | Efeito na Fase 1 |
| --- | --- |
| PS-06 C1 (competências reais) | O mecanismo é desenvolvido e testado com identidades fictícias. Nenhuma competência real é configurada |
| PS-06 C2 e impedimentos | O modelo prevê impedimentos, sem regras reais presumidas |
| Emusys (resposta pendente) | Só interfaces internas e contratos; sem chamadas, credenciais ou dados reais |
| Telas S não aprovadas | Não incorporadas. A01 a A03 só depois da conferência com as versões finais (D4) |
| D-PD pendentes | Atributos dependentes ficam fora da modelagem física |

## 4. Linha de base do ramo `fase1-fundacoes`

Em 20/11/2026, no commit `592f6ad`: `npm test` sem erros, com 145 testes do marco e 54 da Fase 0 passando, além de 14 pendentes.
