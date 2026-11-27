# MMA-01B · Fichas das telas · Fora da V1.0

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

20 tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.

Telas fora da V1.0 (classe C, posterior) e a S-11, que existe no protótipo e não consta no inventário E3. Não fazem parte da V1.0.

### P-17 · Orientação pedagógica integrada
**Cor documental:** Fora da V1.0. **Finalidade:** Consultar orientações do núcleo dentro do contexto pedagógico.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Sem tela própria: rota antiga só redireciona para a P-03 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/professor/orientacao-pedagogica/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Sem tela própria (orientação integrada às telas P) |
| Código de fluxo do catálogo | F04 (sem definição documental localizada) |
| Código da tela | `screen-page.tsx` (`legacyGuidance`) + `hrefFor("P-17")` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consulta integrada à jornada individual, dupla ou turma. Conteúdo da Coordenação conforme o núcleo.

Regras exibidas no catálogo: Base Musical e Formação Musical compartilham a matriz do instrumento. Orientação pedagógica não constitui outro nivelamento.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entrada principal (TR01): Links antigos. Saídas principais (TR01): P-03 `?secao=orientacoes#orientacoes-pedagogicas`.

Entradas: P-03 (TR01).

Saídas: P-03 (TR01).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | Não documentado |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Não implementada |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### D-05 · Configurações institucionais
**Cor documental:** Fora da V1.0. **Finalidade:** Definir regras de acompanhamento e visibilidade.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Direção |
| Módulo | Governança · M12 |
| Rota no protótipo | /nova/direcao/d-05/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Revisar periodicidade, aprovadores, responsabilidades, condições operacionais das experiências e notificações; comparar alterações antes de confirmar.

Regras exibidas no catálogo: Regras versionadas não reescrevem decisões anteriores. Os valores de demonstração não são novas regras aprovadas.

Ações (operações do protótipo):

- ESC-43: Configurações institucionais (revisão da Jornada, aprovador de relatório etc.) (Comprovada)
- ESC-61: Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-43: Versão
- ESC-61: Versão esperada

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-43: Direção (Configurações (exclusiva)); ESC-61: Sistema (A do ato de origem) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-32 Evento de auditoria, EN-37 Configuração institucional.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste unitário específico; verify_direction_audit, verify_direction_access |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### A-01 · Fila do Atendimento
**Cor documental:** Fora da V1.0. **Finalidade:** Resolver somente os encaminhamentos operacionais recebidos.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Atendimento |
| Módulo | Operação autorizada |
| Rota no protótipo | /nova/atendimento/a-01/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F01, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Conferir divergência de horário ou matrícula; registrar tratamento no Emusys; devolver resolução para conferência.

Regras exibidas no catálogo: Sem acesso à narrativa pedagógica completa, níveis, notas sensíveis ou decisões da Coordenação.

Ações (operações do protótipo):

- ESC-44: Retorno operacional sobre inconsistência (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-44: Versão

**3. Navegação**

Entradas: P-14 (TR01), C-10 (codigo/src/features/coordenacao/inconsistencies-view.tsx:675).

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-44: Atendimento (Função fora da V1.0) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### T-01 · Integração Emusys
**Cor documental:** Fora da V1.0. **Finalidade:** Acompanhar a entrada administrativa de dados.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Técnico |
| Módulo | Governança |
| Rota no protótipo | /nova/tecnico/t-01/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar última execução, registros processados e falhas; abrir item afetado; solicitar reprocessamento autorizado.

Regras exibidas no catálogo: Integração Emusys para Portal, somente leitura. Não apagar por ausência em lote parcial; reprocessamento não duplica matrículas.

Ações (operações do protótipo):

- ESC-45: Preparar reprocessamento da integração (Comprovada (simulação))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-45: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-45: Técnico (Função técnica) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### T-02 · Matrículas e vínculos
**Cor documental:** Fora da V1.0. **Finalidade:** Inspecionar a relação pessoa, matrícula e jornada.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Técnico |
| Módulo | Governança |
| Rota no protótipo | /nova/tecnico/t-02/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F01, F06, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Conferir identificadores externos e vigência; consultar jornadas relacionadas; encaminhar ambiguidade para tratamento.

Regras exibidas no catálogo: Não criar aluno manualmente nem conciliar pelo nome. Modalidades e jornadas permanecem distintas.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | Não documentado |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### T-03 · Matrizes e versões
**Cor documental:** Fora da V1.0. **Finalidade:** Operar a publicação de matrizes já conferidas pedagogicamente.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Técnico |
| Módulo | Governança |
| Rota no protótipo | /nova/tecnico/t-03/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F04, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar versão e cobertura; inspecionar Conteúdo Musical e Conteúdo Técnico; acompanhar homologação; preparar publicação autorizada.

Regras exibidas no catálogo: A equipe pedagógica valida o conteúdo. Foco Pedagógico e Indicador de Progressão são referências; não viram terceira e quarta dimensões.

Ações (operações do protótipo):

- ESC-46: Conferência de matriz para publicação (Comprovada (simulação))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-46: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-46: Técnico (Publicação de matrizes conferidas) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### T-04 · Recuperação e funcionamento
**Cor documental:** Fora da V1.0. **Finalidade:** Acompanhar integridade e continuidade técnica.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Técnico |
| Módulo | Governança |
| Rota no protótipo | /nova/tecnico/t-04/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar funcionamento, cópias e evidências de restauração; preparar recuperação para ambiente isolado e autorização correspondente.

Regras exibidas no catálogo: Uma cópia existente não prova recuperação. O protótipo não executa backup, restauração nem altera a plataforma existente.

Ações (operações do protótipo):

- ESC-47: Plano de verificação de recuperação (Comprovada (simulação))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-47: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-47: Técnico (Operação) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-01 · Meu desenvolvimento
**Cor documental:** Fora da V1.0. **Finalidade:** Reunir a jornada formativa do professor.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar próxima formação, trilhas, atividades e encaminhamentos; retomar estudo ou aplicação.

Regras exibidas no catálogo: Módulo previsto para expansão. Indicadores de conclusão medem percurso, não qualidade docente.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-02 · Perfil acadêmico
**Cor documental:** Fora da V1.0. **Finalidade:** Organizar atuação e percurso profissional.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-02/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar funções, modalidades e núcleos; registrar formação externa para validação; consultar atuação como ministrante.

Regras exibidas no catálogo: Mudança de função não apaga histórico. Dados administrativos e acadêmicos têm origens e permissões próprias.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-03 · Histórico formativo
**Cor documental:** Fora da V1.0. **Finalidade:** Preservar participações e aprendizados ao longo do tempo.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-03/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar edição e tipo; consultar presença, carga horária, conclusão, justificativa, devolutiva e aplicação.

Regras exibidas no catálogo: Ausência e dispensa permanecem no histórico. Presença não equivale automaticamente a aprendizagem ou aplicação.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-04 · Catálogo de formações
**Cor documental:** Fora da V1.0. **Finalidade:** Encontrar oportunidades adequadas à prática.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-04/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar Encontros MIL, LPMs, cursos, oficinas, protocolos e formações externas; abrir uma oferta.

Regras exibidas no catálogo: Recomendação e obrigatoriedade são apresentadas com contexto e autoria, sem sugestões automáticas tratadas como decisão.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-05 · Oferta e materiais
**Cor documental:** Fora da V1.0. **Finalidade:** Conhecer uma edição e seus critérios de participação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-05/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar objetivo, ministrante, datas, carga, vagas, materiais e requisitos; registrar interesse ou inscrição quando disponível.

Regras exibidas no catálogo: O calendário da proposta é ilustrativo. Inscrição, presença e conclusão são estados diferentes.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-06 · Trilha formativa
**Cor documental:** Fora da V1.0. **Finalidade:** Percorrer conteúdos e atividades com sequência clara.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-06/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar etapas e pré-requisitos; abrir material; realizar atividade; retomar o ponto de estudo.

Regras exibidas no catálogo: Conclusão da trilha depende dos critérios da oferta. O Portal futuro não duplica silenciosamente o funcionamento atual do Classroom.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-07 · Atividade e devolutiva
**Cor documental:** Fora da V1.0. **Finalidade:** Registrar compreensão e receber orientação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-07/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar proposta; preparar resposta; anexar evidência quando requerida; enviar; receber feedback e revisar.

Regras exibidas no catálogo: A atividade tem prazo e critério explícitos. Feedback humano preserva autoria e versões.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-08 · Encaminhamento formativo
**Cor documental:** Fora da V1.0. **Finalidade:** Conectar uma necessidade real a um percurso de formação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-08/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar origem autorizada, objetivo, caráter, formação indicada, responsável, prazo e aplicação esperada.

Regras exibidas no catálogo: Referências a alunos são minimizadas. Recomendado ou obrigatório precisa de decisão humana e justificativa.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-09 · Aplicação na prática
**Cor documental:** Fora da V1.0. **Finalidade:** Acompanhar como o estudo muda a condução da aula.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-09/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Planejar ação observável; registrar uso e resposta percebida; anexar evidência opcional; enviar para revisão de efeito.

Regras exibidas no catálogo: Não transforma evolução do aluno em nota automática do professor. Vínculos citados respeitam a autorização.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-10 · Síntese de desenvolvimento
**Cor documental:** Fora da V1.0. **Finalidade:** Integrar evidências para uma leitura qualitativa.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-10/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar participação, aprendizagem, aplicação, apropriação da MIL, cooperação e responsabilidade; registrar síntese e próximos focos.

Regras exibidas no catálogo: Sem nota automática, ranking ou selo de bom professor. Distingue dificuldade técnica de outras necessidades de acompanhamento.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: C-04 (codigo/src/features/coordenacao/teachers-view.tsx:554).

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-11 · Gestão da formação MIL
**Cor documental:** Fora da V1.0. **Finalidade:** Organizar ofertas, trilhas e acompanhamento institucional.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-11/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Criar edição, definir público e critérios; acompanhar vagas, presença e devolutivas; encaminhar formação e planejar necessidades coletivas.

Regras exibidas no catálogo: Ministrante tem acesso somente à oferta sob sua responsabilidade. Direção acompanha necessidades agregadas e decisões de investimento.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### F-12 · Área do ministrante
**Cor documental:** Fora da V1.0. **Finalidade:** Conduzir uma oferta e suas devolutivas autorizadas.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Fora da V1.0 | Protótipo existente, fora da V1.0 | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Ministrante |
| Módulo | Desenvolvimento Docente |
| Rota no protótipo | /nova/formacao/f-12/ |
| Classe | C (posterior) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não se aplica na V1.0 |
| Código de fluxo do catálogo | M02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar participantes, registrar presença e justificativa, disponibilizar material e devolver atividades.

Regras exibidas no catálogo: Sem acesso geral às jornadas dos alunos ou observações restritas da Coordenação. Conclusão segue critérios da oferta.

Ações (operações do protótipo):

- ESC-48: Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença (Comprovada (demonstrativa))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-48: Versão

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-48: Professor; Coordenação; ministrante (Conforme a Formação MIL (categoria D)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-36 Formação MIL.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo (fora da V1.0) |
| Servidor | Não |
| Fase prevista | Fora da V1.0 |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-11 · Suporte técnico
**Cor documental:** Não inventariada. **Finalidade:** Informar falha e acompanhar retorno técnico.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Não inventariada no E3 | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não se aplica à V1.0 | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Equipe interna |
| Módulo | Suporte |
| Rota no protótipo | /nova/compartilhado/s-11/ |
| Classe | Não inventariada |
| Condição (amarelas) | Não se aplica |
| Referência visual | Não documentada |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Abrir chamado, consultar situação, complementar, confirmar solução ou reabrir.

Regras exibidas no catálogo: Demonstração por sessão. Autorização e entrega de notificações exigem servidor.

Ações (operações do protótipo):

- ESC-21: Abrir chamado técnico (Comprovada)
- ESC-22: Responder chamado (técnico) ou confirmar solução e reabrir (solicitante) (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-21: Campos obrigatórios
- ESC-22: Versão esperada; confirmação só após correção

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-21: Qualquer usuário (Próprio chamado); ESC-22: Técnico; solicitante (Função técnica; autor do chamado) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-38 Chamado de suporte técnico.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) |
| Servidor | Não |
| Fase prevista | Não documentada |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | Nenhuma |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---
