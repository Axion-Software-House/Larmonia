# AFI-01 · E4D · Rastreabilidade das decisões finais A-01 e A-02 (versão 1.5)

Data: 23/11/2026. Cada regra foi conferida nos documentos que orientam a implementação (CT v1.5, CA v1.5, E5 v1.5, E7A v1.4 e v1.5), não só no registro. Os identificadores com asterisco são propostas de ajuste ao modelo, sem colisão com o modelo vigente (EN-01 a EN-38; ESC-01 a ESC-62).

## 1. Identificação do Ato A-01 para o pacote técnico

| Campo                            | Valor                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Identificador                    | Ato Institucional A-01/2026                                                                                               |
| Versão                           | v2, versão final de redação para assinatura (23/11/2026)                                                                  |
| Situação                         | Conteúdo institucional concluído; **não assinado**; anexo A-01.1 **não preenchido**                                       |
| Data efetiva                     | Desconhecida (depende da assinatura)                                                                                      |
| Integridade do documento oficial | **Não registrada:** o documento oficial assinado ainda não existe. Nenhuma soma foi calculada para documento não assinado |
| Guarda                           | Ato e anexo sob guarda reservada da Larmonia; fora deste pacote (CF-08)                                                   |
| Efeito na implementação          | Nenhum bloqueio. A AXION implementa o mecanismo sem conhecer a pessoa designada                                           |

## 2. Matriz

| Regra                                                                  | Fonte vigente                      | Tela                      | Operação                                        | Dados                                      | Permissões                                                         | Estados                                  | Histórico                                    | Testes               | Critério de aceite |
| ---------------------------------------------------------------------- | ---------------------------------- | ------------------------- | ----------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------- | -------------------- | ------------------ |
| Acesso integral e equivalente, sem bloqueio recíproco                  | GOV-02; A-01, art. 4º              | D-01 a D-04               | Leituras                                        | Sem dado novo                              | E5 v1.5 (C2, identidade)                                           | Não se aplica                            | Autoria; auditoria                           | E7A v1.4 §3 (GOV-02) | CA (CT-14)         |
| Registro do impedimento                                                | PS-06; A-01, art. 5º               | D-02, D-03                | ESC-74\* (CT-15)                                | Situação, pessoa, motivo, data, autoria    | Integrante da Direção ou autodeclaração                            | Registrado                               | Versões                                      | E7A v1.5 §3          | CA (CT-15)         |
| Uma impedida: decide a outra                                           | PS-06; A-01, art. 5º               | D-02                      | ESC-40, ESC-41                                  | Impedimento                                | E5 v1.5                                                            | Conforme a decisão                       | Autoria                                      | E7A v1.4 §3          | CA (CT-15)         |
| Duas impedidas: situação pendente; nenhuma aprova ou encerra o mérito  | 3.5; A-01, art. 6º                 | D-02, D-03                | ESC-74\*                                        | Situação pendente                          | E-PERM ao aprovar ou encerrar o mérito                             | Pendente de encaminhamento institucional | Autoria; data                                | E7A v1.5 §3          | CA (CT-15)         |
| Registro do instrumento de designação                                  | A-01, arts. 7º a 10 e 13           | D-03                      | ESC-82\* (CT-21)                                | EN-23 (instrumento)                        | Integrante da Direção apta                                         | Vigente; encerrado                       | Versões com justificativa, nunca retroativas | E7A v1.5 §3          | CA (CT-21)         |
| Acionamento da designação                                              | A-01, art. 10, §§ 1º e 2º          | D-02                      | ESC-83\* (CT-21)                                | Instrumento, situação, fundamento, autor   | Qualquer integrante da Direção ou a pessoa designada; não é mérito | Pendente → acionada                      | Autoria; fundamento                          | E7A v1.5 §3          | CA (CT-21)         |
| Atuação da pessoa designada                                            | A-01, arts. 7º, 9º e 12            | D-02 (situação abrangida) | Decisão conforme as competências do instrumento | Concessão por objeto                       | Só a situação, só na vigência, só as competências autorizadas      | Acionada                                 | Autoria                                      | E7A v1.5 §3          | CA (CT-21)         |
| Desfecho administrativo                                                | A-01, art. 11                      | D-02                      | ESC-84\* (CT-21)                                | Encaminhamento, fundamento, autor, data    | Como o acionamento                                                 | Acionada → encerrada administrativamente | Histórico da situação                        | E7A v1.5 §3          | CA (CT-21)         |
| Nenhuma designação automática                                          | A-01, arts. 6º, II, 10, § 2º, e 12 | Todas                     | Todas                                           | Não se aplica                              | Servidor                                                           | Sem instrumento: pendente                | Não se aplica                                | E7A v1.5 §3          | CA (CT-15, CT-21)  |
| Abrir discussão no Conselho                                            | GOV-04; CT-20                      | C-11                      | ESC-79\*                                        | Caso, recorte, responsável                 | Coordenador responsável pela Jornada                               | Em discussão                             | Autoria; data                                | E7A v1.5 §3          | CA (CT-20)         |
| Contribuir                                                             | GOV-04; CF-05                      | C-11                      | ESC-80\*                                        | Contribuição versionada                    | Participantes, só no recorte                                       | Em discussão                             | Versões                                      | E7A v1.5 §3          | CA (CT-20)         |
| Encerrar com síntese e encaminhamentos                                 | A-02                               | C-11                      | ESC-81\*                                        | Síntese; encaminhamentos                   | Só o coordenador responsável pela discussão                        | Encerrada                                | Histórico disponível                         | E7A v1.5 §3          | CA (CT-20)         |
| Encerrar não altera acompanhamento, Jornada, professor ou titularidade | A-02                               | C-11                      | ESC-81\*                                        | Sem efeito em EN-02, EN-08, EN-21, EN-42\* | Servidor                                                           | Não se aplica                            | Não se aplica                                | E7A v1.5 §3          | CA (CT-20)         |

## 3. Presença nos documentos exigidos (seção 8 do comando)

| Documento            | A-01                                                | A-02           |
| -------------------- | --------------------------------------------------- | -------------- |
| Registro de decisões | E1 v1.5                                             | E1 v1.5        |
| Governança           | E2 v1.5; RFD-01.2                                   | E2 v1.5        |
| Contratos            | CT-15, CT-21                                        | CT-20          |
| Permissões           | E5 v1.5                                             | E5 v1.5        |
| Modelo de dados      | E7A v1.5 §1                                         | E7A v1.5 §1    |
| Estados              | E7A v1.5 §2                                         | E7A v1.5 §2    |
| Auditoria            | Auditoria referencial (EN-32) em todas as operações | Idem           |
| Critérios de aceite  | CA v1.5                                             | CA v1.5        |
| Rastreabilidade      | Este documento                                      | Este documento |
| Documento Mestre     | DMC v4                                              | DMC v4         |
| Checklist            | Checklist v4                                        | Checklist v4   |
