# D-PD-18 · Matriz de origem dos dados

Data: 16/11/2026. Autorização de continuidade, seção 7.

**Princípio estabelecido pela Direção:** **Emusys = referência cadastral. Portal Larmonia = ambiente de acompanhamento pedagógico e institucional.**

**Regra.** Nenhuma fonte foi dada como confirmada quando depende de verificação técnica. Onde a origem cadastral depende da API, a coluna 12 indica a pergunta pendente ao fornecedor (LQ).

## 1. Quadro geral

| Dado | Classificação | Fonte proposta | Confirmação |
| --- | --- | --- | --- |
| Identificação do aluno | Fonte cadastral | Emusys (DO-03) | LQ-02 **não confirmada** |
| Matrícula | Fonte cadastral | Emusys | LQ-03 **não confirmada** |
| Modalidade | Fonte cadastral | Emusys (curso ou turma, a confirmar) | Correspondência curso-modalidade |
| Instrumento | Fonte cadastral (a confirmar) | Emusys (a confirmar) | Origem ainda não confirmada |
| Turma, quando aplicável | Fonte cadastral | Emusys | LQ-04 **não confirmada** |
| Professor (cadastro) | Fonte cadastral | Emusys (cadastro docente, AUD-20) | LQ-02 e LQ-04 |
| Vínculos docentes (titularidade) | Origem ainda não confirmada | **Pendente (PDV-02)**: Emusys, Portal ou combinado | `DPD18_TITULARIDADE_JORNADAS.md` |
| Substituições | Fonte institucional | Portal (C-14, P-10) | LQ-06 para a agenda |
| Responsáveis legais | Fonte cadastral | Emusys (DO-04) | LQ-07 **não confirmada**; VJ-17, VJ-18 |
| Jornada Musical | Fonte institucional | Portal, ancorada na matrícula do Emusys | Vínculo com a matrícula |
| Nivelamento | Fonte pedagógica | Portal | Nenhuma |
| Planejamento (P-19) | Fonte pedagógica | Portal | Nenhuma |
| Registros pedagógicos | Fonte pedagógica | Portal | Agenda para P-04 |
| Orientações | Fonte institucional e Fonte pedagógica | Portal | Nenhuma |
| Respostas | Fonte pedagógica | Portal | Nenhuma |
| Encaminhamentos | Fonte institucional | Portal | Nenhuma |
| Histórico | Fonte derivada | Portal (servidor) | Nenhuma |
| Núcleo Singular | Fonte pedagógica | Portal | VJ-03 |
| Permissões | Fonte institucional e Fonte derivada | Portal (funções e concessões); derivadas da titularidade | PDV-02; D-PD-14 |
| Auditoria | Fonte derivada | Portal (servidor) | Nenhuma |

## 2. Registro por dado

### Identificação do aluno

| Campo | Registro |
| --- | --- |
| 1. Nome | Identificação do aluno |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-01, FT-03 |
| 3. Fonte oficial proposta | Emusys (DO-03) |
| 4. Onde o dado nasce | Cadastro do Emusys |
| 5. Onde poderá ser consultado | Portal (P nas suas Jornadas; C; D) |
| 6. Onde poderá ser alterado | Só no Emusys; o Portal sinaliza divergência (P-14, C-10) |
| 7. Quem possui competência | Área administrativa da escola |
| 8. Requisitos de integração | Leitura de pessoa com identificador estável (LQ-02) |
| 9. Requisitos de persistência | Cópia mínima ou referência (D-PD-20) |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Versão recebida e data |
| 12. Dependências de confirmação | LQ-02 **não confirmada** |

### Matrícula

| Campo | Registro |
| --- | --- |
| 1. Nome | Matrícula |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-03, FT-08 |
| 3. Fonte oficial proposta | Emusys |
| 4. Onde o dado nasce | Matrícula no Emusys |
| 5. Onde poderá ser consultado | C; D |
| 6. Onde poderá ser alterado | Só no Emusys |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | Leitura de matrícula (LQ-03) |
| 9. Requisitos de persistência | Referência |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Situação e datas |
| 12. Dependências de confirmação | LQ-03 **não confirmada** |

### Modalidade

| Campo | Registro |
| --- | --- |
| 1. Nome | Modalidade |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-01, FT-03 |
| 3. Fonte oficial proposta | Emusys (curso ou turma, a confirmar) |
| 4. Onde o dado nasce | Cadastro de curso ou turma |
| 5. Onde poderá ser consultado | Todos os perfis, conforme Jornada |
| 6. Onde poderá ser alterado | Só no Emusys |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | "Buscar cursos" confirmado; correspondência com modalidade não confirmada |
| 9. Requisitos de persistência | Referência |
| 10. Restrições de acesso (DI-08) | A e B |
| 11. Histórico necessário | Alterações de modalidade |
| 12. Dependências de confirmação | Correspondência curso-modalidade |

### Instrumento

| Campo | Registro |
| --- | --- |
| 1. Nome | Instrumento |
| Classificação | Fonte cadastral (a confirmar) |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Emusys (a confirmar) |
| 4. Onde o dado nasce | Curso, turma ou matrícula (não confirmado) |
| 5. Onde poderá ser consultado | Todos os perfis, conforme Jornada |
| 6. Onde poderá ser alterado | Só na origem |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | Não documentado |
| 9. Requisitos de persistência | Referência |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | A definir; modalidades e Jornadas permanecem distintas (regra da T-02) |
| 12. Dependências de confirmação | Origem ainda não confirmada |

### Turma, quando aplicável

| Campo | Registro |
| --- | --- |
| 1. Nome | Turma, quando aplicável |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-03 |
| 3. Fonte oficial proposta | Emusys |
| 4. Onde o dado nasce | Cadastro de turmas (sistema, F3) |
| 5. Onde poderá ser consultado | P; C; D |
| 6. Onde poderá ser alterado | Só no Emusys |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | Não documentado na API (LQ-04) |
| 9. Requisitos de persistência | Referência |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Troca de turma (LQ-05) |
| 12. Dependências de confirmação | LQ-04 **não confirmada** |

### Professor (cadastro)

| Campo | Registro |
| --- | --- |
| 1. Nome | Professor (cadastro) |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-06 |
| 3. Fonte oficial proposta | Emusys (cadastro docente, AUD-20) |
| 4. Onde o dado nasce | Cadastro de professores (sistema) |
| 5. Onde poderá ser consultado | C; D; o próprio professor |
| 6. Onde poderá ser alterado | Só no Emusys |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | Não documentado na API |
| 9. Requisitos de persistência | Referência ligada ao usuário do Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Mudança de vínculo de trabalho |
| 12. Dependências de confirmação | LQ-02 e LQ-04 |

### Vínculos docentes (titularidade)

| Campo | Registro |
| --- | --- |
| 1. Nome | Vínculos docentes (titularidade) |
| Classificação | Origem ainda não confirmada |
| 2. Finalidade | FT-01, FT-03 |
| 3. Fonte oficial proposta | **Pendente (PDV-02)**: Emusys, Portal ou combinado |
| 4. Onde o dado nasce | Turma no Emusys (professor responsável) e C-14 no Portal |
| 5. Onde poderá ser consultado | P (próprias); C; D |
| 6. Onde poderá ser alterado | A definir |
| 7. Quem possui competência | Coordenação organiza (DI-06); Direção pode organizar |
| 8. Requisitos de integração | LQ-04, LQ-05 |
| 9. Requisitos de persistência | Titularidade por período (EN-08) |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Histórico completo por período, obrigatório |
| 12. Dependências de confirmação | `DPD18_TITULARIDADE_JORNADAS.md` |

### Substituições

| Campo | Registro |
| --- | --- |
| 1. Nome | Substituições |
| Classificação | Fonte institucional |
| 2. Finalidade | FT-03 |
| 3. Fonte oficial proposta | Portal (C-14, P-10) |
| 4. Onde o dado nasce | Portal |
| 5. Onde poderá ser consultado | P (substituto, no escopo); C; D |
| 6. Onde poderá ser alterado | Portal |
| 7. Quem possui competência | Coordenação (DI-06); concessão pela Direção quando exceder |
| 8. Requisitos de integração | Agenda do Emusys, se existir (LQ-06, LQ-08) |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | LQ-06 para a agenda |

### Responsáveis legais

| Campo | Registro |
| --- | --- |
| 1. Nome | Responsáveis legais |
| Classificação | Fonte cadastral |
| 2. Finalidade | FT-05 |
| 3. Fonte oficial proposta | Emusys (DO-04) |
| 4. Onde o dado nasce | Cadastro do Emusys (aluno como dependente, F4) |
| 5. Onde poderá ser consultado | C e D (nome, telefone); e-mail só no envio autorizado |
| 6. Onde poderá ser alterado | Só no Emusys |
| 7. Quem possui competência | Área administrativa |
| 8. Requisitos de integração | Não documentado na API (LQ-07) |
| 9. Requisitos de persistência | Consulta sob demanda recomendada |
| 10. Restrições de acesso (DI-08) | C3 recomendada (PDV-03) |
| 11. Histórico necessário | Registro de leitura |
| 12. Dependências de confirmação | LQ-07 **não confirmada**; VJ-17, VJ-18 |

### Jornada Musical

| Campo | Registro |
| --- | --- |
| 1. Nome | Jornada Musical |
| Classificação | Fonte institucional |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal, ancorada na matrícula do Emusys |
| 4. Onde o dado nasce | Portal, a partir da matrícula |
| 5. Onde poderá ser consultado | P (titular ou substituto); C; D |
| 6. Onde poderá ser alterado | Portal (registros); Emusys (dados cadastrais) |
| 7. Quem possui competência | Coordenação e Direção |
| 8. Requisitos de integração | Vínculo matrícula-Jornada (LQ-03) |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | Vínculo com a matrícula |

### Nivelamento

| Campo | Registro |
| --- | --- |
| 1. Nome | Nivelamento |
| Classificação | Fonte pedagógica |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | P-08 |
| 5. Onde poderá ser consultado | P; C; D |
| 6. Onde poderá ser alterado | Portal, por nova versão |
| 7. Quem possui competência | P registra; C valida; D pode validar |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Versões |
| 12. Dependências de confirmação | Nenhuma |

### Planejamento (P-19)

| Campo | Registro |
| --- | --- |
| 1. Nome | Planejamento (P-19) |
| Classificação | Fonte pedagógica |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | P-19 |
| 5. Onde poderá ser consultado | Só o próprio professor |
| 6. Onde poderá ser alterado | Só o próprio professor |
| 7. Quem possui competência | Professor |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | E |
| 11. Histórico necessário | Versões |
| 12. Dependências de confirmação | Nenhuma |

### Registros pedagógicos

| Campo | Registro |
| --- | --- |
| 1. Nome | Registros pedagógicos |
| Classificação | Fonte pedagógica |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | P-04, P-05, P-09, P-16 |
| 5. Onde poderá ser consultado | P; C; D |
| 6. Onde poderá ser alterado | Autor, por nova versão |
| 7. Quem possui competência | Conforme matriz de competências |
| 8. Requisitos de integração | Ocorrências da agenda (LQ-08) |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Versões |
| 12. Dependências de confirmação | Agenda para P-04 |

### Orientações

| Campo | Registro |
| --- | --- |
| 1. Nome | Orientações |
| Classificação | Fonte institucional e Fonte pedagógica |
| 2. Finalidade | FT-01, FT-02 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | C-03, D-02 |
| 5. Onde poderá ser consultado | Destinatário; C; D |
| 6. Onde poderá ser alterado | Nova entrada |
| 7. Quem possui competência | Coordenação; Direção (DI-03) |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B; C1 interna |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | Nenhuma |

### Respostas

| Campo | Registro |
| --- | --- |
| 1. Nome | Respostas |
| Classificação | Fonte pedagógica |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | P-12 |
| 5. Onde poderá ser consultado | P; C; D |
| 6. Onde poderá ser alterado | Nova entrada |
| 7. Quem possui competência | Professor |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | Nenhuma |

### Encaminhamentos

| Campo | Registro |
| --- | --- |
| 1. Nome | Encaminhamentos |
| Classificação | Fonte institucional |
| 2. Finalidade | FT-02 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | D-02 |
| 5. Onde poderá ser consultado | C; D |
| 6. Onde poderá ser alterado | Novos eventos |
| 7. Quem possui competência | Direção envia; Coordenação providencia |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | B; C2 na fundamentação |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | Nenhuma |

### Histórico

| Campo | Registro |
| --- | --- |
| 1. Nome | Histórico |
| Classificação | Fonte derivada |
| 2. Finalidade | FT-07 |
| 3. Fonte oficial proposta | Portal (servidor) |
| 4. Onde o dado nasce | Gerado por cada gravação |
| 5. Onde poderá ser consultado | Conforme o registro |
| 6. Onde poderá ser alterado | Ninguém |
| 7. Quem possui competência | Sistema |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Servidor |
| 10. Restrições de acesso (DI-08) | Conforme o registro |
| 11. Histórico necessário | É o próprio histórico |
| 12. Dependências de confirmação | Nenhuma |

### Núcleo Singular

| Campo | Registro |
| --- | --- |
| 1. Nome | Núcleo Singular |
| Classificação | Fonte pedagógica |
| 2. Finalidade | FT-01 |
| 3. Fonte oficial proposta | Portal |
| 4. Onde o dado nasce | C-11 |
| 5. Onde poderá ser consultado | C; D; P (campos compartilhados) |
| 6. Onde poderá ser alterado | Por nova versão |
| 7. Quem possui competência | Coordenação; Direção (plena) |
| 8. Requisitos de integração | Nenhuma |
| 9. Requisitos de persistência | Portal |
| 10. Restrições de acesso (DI-08) | C1 e B |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | VJ-03 |

### Permissões

| Campo | Registro |
| --- | --- |
| 1. Nome | Permissões |
| Classificação | Fonte institucional e Fonte derivada |
| 2. Finalidade | FT-06 |
| 3. Fonte oficial proposta | Portal (funções e concessões); derivadas da titularidade |
| 4. Onde o dado nasce | D-03 (concessões); C-14 (titularidade); atribuição de função |
| 5. Onde poderá ser consultado | Direção |
| 6. Onde poderá ser alterado | Direção (concessões); Coordenação (titularidade) |
| 7. Quem possui competência | Direção |
| 8. Requisitos de integração | Cadastro docente para usuário (LQ-02) |
| 9. Requisitos de persistência | Servidor |
| 10. Restrições de acesso (DI-08) | Restrita |
| 11. Histórico necessário | Obrigatório |
| 12. Dependências de confirmação | PDV-02; D-PD-14 |

### Auditoria

| Campo | Registro |
| --- | --- |
| 1. Nome | Auditoria |
| Classificação | Fonte derivada |
| 2. Finalidade | FT-07 |
| 3. Fonte oficial proposta | Portal (servidor) |
| 4. Onde o dado nasce | Cada ato relevante |
| 5. Onde poderá ser consultado | Direção |
| 6. Onde poderá ser alterado | Ninguém (imutável) |
| 7. Quem possui competência | Sistema; consulta da Direção |
| 8. Requisitos de integração | Histórico de chamadas da API (F1) como fonte complementar |
| 9. Requisitos de persistência | Servidor |
| 10. Restrições de acesso (DI-08) | Restrita |
| 11. Histórico necessário | É a trilha |
| 12. Dependências de confirmação | Nenhuma |
