# RFD-01.6 · Lista definitiva de pendências

Data: 23/11/2026. Substitui, depois da avaliação da Direção, a relação do E8 v1.4. Cada item cita a evidência. Nenhuma correção documental foi apresentada como decisão da Direção.

## Grupo A · Decisões institucionais realmente não resolvidas

| Nº   | Questão exata                                                                                                                                                                                                    | Prova de que nenhuma decisão a resolve                                                                                                                                                                            | Efeito na implementação                                                                                                                                                                                  | Responsável                   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| A-01 | **Conteúdo do mecanismo da PS-06 C2:** quem estabelece a designação prévia; quando se aciona; competências e limites da pessoa designada; como se registra e revisa; o que ocorre se ela também estiver impedida | `b3r6/B3_PS06_CONDICIONANTES_ATUALIZADAS.md`, §3: "Mecanismo e autoridade designada pendentes"; "Nenhuma autoridade substituta foi criada". A 3.5 (E1 v1.2) regula só o intervalo. Nenhum ato posterior no pacote | **Não bloqueia a implementação.** A plataforma já tem a situação pendente (3.5) e a designação formal (EN-23, D-03). Falta o ato institucional, sem o qual a situação pendente não tem saída de uso real | Direção                       |
| A-02 | **Encerramento de uma discussão do Conselho Pedagógico Singular:** quem encerra e como                                                                                                                           | `docs/fase1/f12/E3_SINGULAR_CONSELHO.md`, §5, decisão reservada nº 5; GOV-04 respondeu as decisões 1, 3, 4 e parte da 2 (E1 v1.1); nada posterior trata do encerramento                                           | Bloqueia só o encerramento da discussão no Conselho (Fase 3)                                                                                                                                             | Direção, ouvida a Coordenação |

**Ato final, que não é pendência funcional:** aprovação do Pacote Mestre e autorização da transferência pela Direção.

## Grupo B · Validações pedagógicas

| Nº   | Validação                                                                                                        | Evidência da exigência                                   | Momento                 |
| ---- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------- |
| B-01 | Nível 3 do Singular (3.1, D4, P-R8) × MIL 10.3 e 10.4. Ponto concreto: cenário B × "o atendimento é transferido" | 3.1 (E1 v1.2): "A Coordenação Pedagógica deverá validar" | Antes da Fase 3         |
| B-02 | MISA (3.4; CT-13) × MIL Parte 3                                                                                  | 3.4 (E1 v1.2): "A Coordenação deverá validar"            | Antes da P-08 e da P-16 |

## Grupo C · Validações jurídicas

| Nº   | Questão                                                                                                                                                                                  | Evidência                                                  | Momento              |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------- |
| C-01 | Adequação dos fluxos sensíveis (S4, Histórico de Ocorrências, impedimento, restrições de acesso), **sem reabrir o acesso das diretoras** (CF-22 e P-R5 excluídos por decisão da Direção) | Exigência desde a AFI-01 (E8 v1.1, item 20); E8 v1.4, J-01 | Antes da ativação    |
| C-02 | D-PD-16: retenção, minimização, contatos de responsáveis, exportações                                                                                                                    | E1 v1.1 (D-PD-16 como diretriz, "não é parecer jurídico")  | Antes da homologação |

## Grupo D · Validações visuais

| Nº   | Item exato                                                                                                                                                | Evidência                                                                                        | Momento                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------- |
| D-01 | Entregar os arquivos finais de A01 a A03 e conferir (S-01, S-04)                                                                                          | D4 (r13): "condicionado à verificação de que são as versões finais"; arquivos ausentes do pacote | Antes das telas de acesso |
| D-02 | 8 referências das telas S-02, S-03, S-05 a S-10                                                                                                           | D4 autorizou a produção; nenhuma recebida                                                        | Antes dessas telas        |
| D-03 | Composição de referência da vista "Jornada completa" da C-05 (D-PD-07)                                                                                    | RFD-01.1                                                                                         | Antes dessa vista         |
| D-04 | 4 composições novas: VC-03 (respostas na C-13), VC-07 (vínculo na C-11), VC-10 (edições na C-12), VC-11 (marco consolidado na P-13)                       | RFD-01.4                                                                                         | Antes de cada tela        |
| D-05 | Posição de 13 componentes existentes (VC-01, 02, 04, 05, 06, 08, 09, 12 a 17) e conferência dos textos a quem comunica (VC-18)                            | RFD-01.4; DV-10 ("apresentado à Direção antes")                                                  | Uma sessão de conferência |
| D-06 | Escolhas visuais com valor padrão: D-PD-03 (rótulo da P-13), D-PD-05 (versões da C-11), D-PD-06 (apresentação na D-04). Sem escolha, vale a tela aprovada | RFD-01.1                                                                                         | Opcional                  |

## Grupo E · Dependências externas

| Nº   | Dependência                                                                                                             | Evidência                |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| E-01 | Emusys: titularidade e agenda; contatos e responsável legal; correspondência curso e núcleo. Só leitura; nada presumido | D-PD-18; PDV-03; D-PD-25 |

## Grupo F · Implementação técnica (AXION)

| Nº   | Atividade                                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | Validar a F1.2 (modelo de sete itens). **Não validada**                                                                           |
| F-02 | Substituir os dados de demonstração de origem não comprovada por dados sintéticos, **mediante alteração autorizada pela Direção** |
| F-03 | Ampliar a regressão visual às telas da V1.0                                                                                       |
| F-04 | Segredos do CI (opcional)                                                                                                         |
| F-05 | Implementar CT v1.4, o futuro CT-20 e o modelo do E7A nas fases autorizadas                                                       |
| F-06 | Segurança, identidade, MFA, persistência, concorrência, auditoria, migrações, infraestrutura e integração                         |

## Grupo G · Correções documentais

G-01 a G-13 (RFD-01.5, §3). São feitas com evidências existentes, na atualização final do pacote, **sem decisão da Direção**.

## Totais

| Grupo                       | Itens |
| --------------------------- | ----- |
| A · Decisões institucionais | 2     |
| B · Pedagógicas             | 2     |
| C · Jurídicas               | 2     |
| D · Visuais                 | 6     |
| E · Externas                | 1     |
| F · AXION                   | 6     |
| G · Documentais             | 13    |
