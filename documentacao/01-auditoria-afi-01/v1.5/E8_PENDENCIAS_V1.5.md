# AFI-01 · E8 · Pendências e condições (versão 1.5)

Versão 1.5 (23/11/2026). Substitui a relação do E8 v1.4. Segue os grupos da RFD-01.6, já com as decisões A-01 e A-02. Nenhuma dependência foi transformada em decisão funcional pendente.

## Grupo A · Decisões institucionais não resolvidas

**Nenhuma.**

- A-01 foi decidida; falta só formalizar (atos da Larmonia, abaixo).
- A-02 foi decidida (CT-20).

**Atos institucionais da Larmonia (não são decisões funcionais e não bloqueiam a implementação):**

| Nº   | Ato                                                                                   | Efeito                                                                                                    |
| ---- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| I-01 | Assinar o Ato A-01/2026 (versão final v2)                                             | Formaliza a PS-06 C1 e C2                                                                                 |
| I-02 | Preencher e aprovar o anexo reservado A-01.1, quando a Direção decidir indicar pessoa | Sem ele, a designação excepcional não pode ser acionada e a situação pendente continua pendente (art. 15) |
| I-03 | Aprovar o Pacote Mestre e autorizar a transferência                                   | Transferência formal                                                                                      |

## Grupo B · Validações pedagógicas

| Nº   | Validação                                                                                                        | Momento                 |
| ---- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- |
| B-01 | Nível 3 do Singular (3.1, D4, P-R8) × MIL 10.3 e 10.4; ponto concreto: cenário B × "o atendimento é transferido" | Antes da Fase 3         |
| B-02 | MISA (3.4; CT-13) × MIL Parte 3                                                                                  | Antes da P-08 e da P-16 |

## Grupo C · Validações jurídicas e de proteção de dados

| Nº   | Questão                                                                                                                              | Momento              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| C-01 | Adequação dos fluxos sensíveis (S4, Histórico de Ocorrências, impedimento, restrições de acesso), sem reabrir o acesso das diretoras | Antes da ativação    |
| C-02 | D-PD-16: retenção, minimização, contatos de responsáveis, exportações                                                                | Antes da homologação |

## Grupo D · Validações visuais

| Nº   | Item                                                                                                                                    | Momento                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| D-01 | Arquivos finais de A01 a A03 (ausentes do pacote) e conferência                                                                         | Antes das telas de acesso |
| D-02 | 8 referências: S-02, S-03, S-05 a S-10                                                                                                  | Antes dessas telas        |
| D-03 | Composição da vista "Jornada completa" da C-05 (D-PD-07)                                                                                | Antes dessa vista         |
| D-04 | 4 composições novas: VC-03, VC-07, VC-10, VC-11, mais a área da discussão do Conselho na C-11 (CT-20)                                   | Antes de cada tela        |
| D-05 | Posição de 13 componentes existentes, textos a quem comunica (VC-18) e estados e mensagens da retificação (P-R7, já definidos em texto) | Uma sessão de conferência |
| D-06 | D-PD-03, D-PD-05, D-PD-06 (escolhas com valor padrão: sem escolha, vale a tela aprovada)                                                | Opcional                  |

## Grupo E · Dependência externa

| Nº   | Dependência                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-01 | Capacidades efetivas da API do Emusys (titularidade e agenda; contatos e responsável legal; correspondência curso e núcleo). Só leitura; nada presumido |

## Grupo F · Implementação técnica (AXION)

| Nº   | Atividade                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------- |
| F-01 | Validar a F1.2. **Não validada**                                                                                       |
| F-02 | Substituir dados demonstrativos de origem incerta por dados sintéticos, **mediante alteração autorizada pela Direção** |
| F-03 | Ampliar a regressão visual às telas da V1.0                                                                            |
| F-04 | Segredos do CI (opcional)                                                                                              |
| F-05 | Implementar CT v1.5 e os modelos E7A v1.4 e v1.5, nas fases autorizadas, com testes de integração                      |
| F-06 | Segurança operacional, identidade, MFA, persistência, concorrência, auditoria, migrações, infraestrutura e integração  |

## Grupo G · Correções documentais

**Executadas** (G-01 a G-14, `REGISTRO_CORRECOES_RFD01.md`).

## Fora da V1.0 (não são pendências)

D-PD-11, D-PD-23, D-PD-24; EF-01 a EF-10 (evoluções futuras da MIL).

## Totais

| Grupo                       | Itens                         |
| --------------------------- | ----------------------------- |
| A · Decisões institucionais | 0, mais 3 atos institucionais |
| B · Pedagógicas             | 2                             |
| C · Jurídicas e de dados    | 2                             |
| D · Visuais                 | 6                             |
| E · Externas                | 1                             |
| F · AXION                   | 6                             |
| G · Documentais             | 0 abertas (14 executadas)     |
