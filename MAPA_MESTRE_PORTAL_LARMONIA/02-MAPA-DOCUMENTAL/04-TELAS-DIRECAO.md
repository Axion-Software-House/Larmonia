# MMA-01B · Fichas das telas · Direção

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

4 tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.

### D-01 · Visão institucional
**Cor documental:** Verde. **Finalidade:** Acompanhar a coerência e a capacidade institucional.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Direção |
| Módulo | Governança · M8 |
| Rota no protótipo | /nova/direcao/d-01/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F09, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar pendências por tipo, ciclos, temas de apoio e oportunidades coletivas; aprofundar uma fila quando necessário.

Regras exibidas no catálogo: Acesso integral não transfere automaticamente a condução cotidiana da Coordenação. Não há ranking individual.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: C-06 (codigo/src/features/institutional/direction-home.tsx:417), C-02 (codigo/src/features/institutional/direction-home.tsx:471), C-11 (codigo/src/features/institutional/direction-home.tsx:475), C-12 (codigo/src/features/institutional/direction-home.tsx:515), C-13 (codigo/src/features/institutional/direction-home.tsx:550), C-01 (codigo/src/features/institutional/direction-home.tsx:569).

Fluxos: FX-01 Jornada Musical, FX-03 Pedido de apoio.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (tela listada no plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### D-02 · Situações sensíveis
**Cor documental:** Amarelo. **Finalidade:** Decidir situações que exigem autoridade institucional.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Direção |
| Módulo | Governança · M8 |
| Rota no protótipo | /nova/direcao/d-02/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Fluxos sensíveis; L-01; ato PS-06 C1 |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Abrir contexto restrito; conferir envolvidos autorizados; registrar decisão, motivo, próxima ação, responsável e prazo.

Regras exibidas no catálogo: A intervenção fica auditada. Somente a orientação necessária retorna ao professor; anotações restritas não seguem à família.

Ações (operações do protótipo):

- ESC-40: Reenviar ou encerrar encaminhamento com justificativa (Comprovada)
- ESC-41: Registrar decisão institucional versionada (fundamentação C2; decisão compartilhável); criar ou ajustar encaminhamento; orientar (Comprovada)
- ESC-61: Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois (Comprovada)

Ações propostas nos contratos:

- ESC-65: CT-07
- ESC-66: CT-07
- ESC-73: CT-14
- ESC-74: CT-15
- ESC-82: CT-21
- ESC-83: CT-21
- ESC-84: CT-15, CT-21

Estados:

- CT-07: Em condução (novo responsável); disponível na fila; pendente de atribuição institucional (CT-18)
- CT-14: Em acompanhamento; encerrada
- CT-15: Registrado; com as duas impedidas: decisão pendente de encaminhamento institucional → encerrada administrativamente (só com encaminhamento institucional válido e documentado, CT-21). Sem encaminhamento válido, permanece pendente
- CT-21: Instrumento: vigente; encerrado. Situação: pendente → acionada → encerrada administrativamente. Sem designado ou suplente apto: permanece pendente

Validações:

- ESC-40: Eventos esperados; justificativa
- ESC-41: Versão; finalidade da orientação
- ESC-61: Versão esperada
- CT-07: Destino com o núcleo da Jornada vigente; justificativa não vazia; versão esperada; quem transfere é o responsável atual
- CT-14: Categoria entre as cinco; competência; alternativa B (identidade de quem comunica)
- CT-15: Situação existente; motivo obrigatório; autoria individual
- CT-21: Acionamento só de instrumento previamente formalizado, válido, vigente e aplicável à situação; pessoa designada sem impedimento próprio (senão, suplente apto, art. 12); desfecho só com encaminhamento válido e documentado (art. 11)

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: C-03 (codigo/src/features/institutional/direction-sensitive.tsx:639), C-11 (codigo/src/features/institutional/direction-sensitive.tsx:658), C-14 (codigo/src/features/institutional/direction-sensitive.tsx:677).

Fluxos: FX-03 Pedido de apoio, FX-10 Ocorrências e situações sensíveis.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-07: Coordenadores com o núcleo; Direção; CT-14: Diretoras, conforme a alternativa B; CT-15: As duas diretoras mantêm acesso integral e equivalente (GOV-02; A-01, art. 4º). O impedimento atinge só a competência de decidir, aprovar e encerrar o mérito; CT-21: Diretoras; a pessoa designada, só a situação abrangida |
| Executa | ESC-40: Direção (Decisão institucional (exclusiva)); ESC-41: Direção (Exclusiva da Direção (DI-02, DI-08)); ESC-61: Sistema (A do ato de origem); CT-07: Transferir ou devolver: o responsável atual. Reatribuir: a Direção; CT-14: Diretoras (sujeito à alternativa B); CT-15: Registro do impedimento: integrante da Direção ou a própria pessoa, por autodeclaração, com motivo (PS-06; A-01, art. 5º); CT-21: Registrar o instrumento: integrante da Direção, enquanto apta (A-01, arts. 3º, V, e 8º). Acionar e registrar o desfecho: qualquer integrante da Direção ou a pessoa formalmente designada (art. 10, § 1º) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-07: O novo responsável; CT-14: Diretoras, por nova versão; CT-15: Integrante da Direção, por nova versão, com histórico; CT-21: Revisão do instrumento: por nova versão, com conteúdo anterior, data, autoria, justificativa e vigência (art. 13); nunca de forma retroativa sobre designação já usada; nunca por pessoa impedida quando afetar a própria situação |
| Encerra | ESC-40: Direção |
| Restrições | CT-07 (protegido): A transferência não abre outros núcleos nem compartilha C1 fora da competência; CT-14 (protegido): C2. Acesso integral e equivalente das duas diretoras (GOV-02; A-01, art. 4º), inclusive à identidade de quem comunicou. O item da alternativa B que a ocultava à diretora mencionada está substituído (RFD-01.2). Perante terceiros e perfis não autorizados, a identidade continua protegida; CT-15 (protegido): Conforme a categoria do assunto; CT-21 (protegido): Dados nominais do instrumento são reservados (anexo A-01.1). A designação não dá acesso geral ao Portal (art. 7º) nem acesso irrestrito (art. 9º, V); CT-07 (proibido): Transferir para coordenador sem o núcleo; transferir sem justificativa; transferência feita por quem não é o responsável (exceto reatribuição da Direção); CT-14 (proibido): Usar a categoria como diagnóstico, conclusão jurídica ou atribuição de responsabilidade; notificação geral; aparecer em P-13 ou indicadores; anexos; exigir registro prévio para agir numa situação grave; CT-15 (proibido): Aprovação ou encerramento do mérito por diretora impedida (A-01, art. 6º, I); usar o registro administrativo para validar mérito decidido por pessoa impedida (art. 11); designação automática pelo Portal (arts. 6º, II, e 12); retardar providência urgente de proteção (art. 6º, IV); perda automática de acesso da diretora impedida; CT-21 (proibido): Escolha automática de autoridade pelo Portal; acionamento tratado como nova designação; acionar instrumento inexistente, vencido ou não aplicável; pessoa designada impedida atuando; registro administrativo usado como decisão de mérito; conta técnica tratada como designação (art. 10) |

**5. Dados e entidades:** EN-20 Decisão institucional, EN-32 Evento de auditoria.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M8 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | forwarding-responsibility, act-nature, verify_direction_sensitive; forwarding.test.ts; verify_direction_audit, verify_direction_access |
| Pendências | Fluxos sensíveis; L-01; ato PS-06 C1 (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-07: Histórico mostra responsável anterior, novo e justificativa; destino sem o núcleo devolve E-PERM; sem justificativa devolve E-VAL; CT-14: Categoria fora das cinco devolve E-VAL; nenhuma notificação gerada; nada na P-13; CT-15: Impedimento com motivo e autoria; diretora impedida consulta, mas recebe E-PERM ao aprovar ou encerrar o mérito; com as duas impedidas, situação pendente; nenhuma autoridade designada automaticamente; encerramento só pelo CT-21; CT-21: Sem instrumento válido, o acionamento é recusado e a situação continua pendente; pessoa designada só acessa a situação abrangida e só na vigência; designada impedida: o acionamento passa ao suplente apto ou é recusado; desfecho sem encaminhamento: E-VAL; nenhuma designação automática |

**7. Referências:** contratos CT-07, CT-14, CT-15, CT-21; fontes CAT, NAV, E3v12.

---

### D-03 · Governança de acessos
**Cor documental:** Amarelo. **Finalidade:** Controlar quem pode agir, em qual escopo e por quanto tempo.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Direção |
| Módulo | Governança · M8 |
| Rota no protótipo | /nova/direcao/d-03/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Fluxos sensíveis; L-01; ato PS-06 C1 |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar usuários e papéis; revisar solicitação; conceder escopo e vigência; revogar ou encerrar acesso com motivo.

Regras exibidas no catálogo: Operação técnica pode ser delegada, sem delegar autoridade pedagógica. Saída ou mudança de função trata pendências e histórico.

Ações (operações do protótipo):

- ESC-42: Registrar concessão extraordinária (modelo provisório `access:<nome>`) (Comprovada (diverge do modelo aprovado))
- ESC-61: Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois (Comprovada)

Ações propostas nos contratos:

- ESC-74: CT-15
- ESC-82: CT-21
- ESC-83: CT-21
- ESC-84: CT-15, CT-21

Estados:

- CT-15: Registrado; com as duas impedidas: decisão pendente de encaminhamento institucional → encerrada administrativamente (só com encaminhamento institucional válido e documentado, CT-21). Sem encaminhamento válido, permanece pendente
- PROC-01: Vigente; encerrada
- CT-21: Instrumento: vigente; encerrado. Situação: pendente → acionada → encerrada administrativamente. Sem designado ou suplente apto: permanece pendente

Validações:

- ESC-42: Expiração após início; destinatário informado
- ESC-61: Versão esperada
- CT-15: Situação existente; motivo obrigatório; autoria individual
- PROC-01: Autorização registrada antes da execução; coordenador com conta ativa; sem autoatribuição
- CT-21: Acionamento só de instrumento previamente formalizado, válido, vigente e aplicável à situação; pessoa designada sem impedimento próprio (senão, suplente apto, art. 12); desfecho só com encaminhamento válido e documentado (art. 11)

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: C-14 (codigo/src/features/institutional/direction-access.tsx:492), D-04 (codigo/src/features/institutional/direction-access.tsx:689).

Fluxos: FX-11 Governança de acessos.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-15: As duas diretoras mantêm acesso integral e equivalente (GOV-02; A-01, art. 4º). O impedimento atinge só a competência de decidir, aprovar e encerrar o mérito; PROC-01: Direção; o próprio coordenador (seus núcleos); CT-21: Diretoras; a pessoa designada, só a situação abrangida |
| Executa | ESC-42: Direção (Decisão de concessão (exclusiva)); ESC-61: Sistema (A do ato de origem); CT-15: Registro do impedimento: integrante da Direção ou a própria pessoa, por autodeclaração, com motivo (PS-06; A-01, art. 5º); PROC-01: A Direção autoriza; a AXION executa; CT-21: Registrar o instrumento: integrante da Direção, enquanto apta (A-01, arts. 3º, V, e 8º). Acionar e registrar o desfecho: qualquer integrante da Direção ou a pessoa formalmente designada (art. 10, § 1º) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-15: Integrante da Direção, por nova versão, com histórico; PROC-01: A Direção, por novo procedimento; CT-21: Revisão do instrumento: por nova versão, com conteúdo anterior, data, autoria, justificativa e vigência (art. 13); nunca de forma retroativa sobre designação já usada; nunca por pessoa impedida quando afetar a própria situação |
| Encerra | Sem operação de encerramento |
| Restrições | CT-15 (protegido): Conforme a categoria do assunto; PROC-01 (protegido): Nenhuma; CT-21 (protegido): Dados nominais do instrumento são reservados (anexo A-01.1). A designação não dá acesso geral ao Portal (art. 7º) nem acesso irrestrito (art. 9º, V); CT-15 (proibido): Aprovação ou encerramento do mérito por diretora impedida (A-01, art. 6º, I); usar o registro administrativo para validar mérito decidido por pessoa impedida (art. 11); designação automática pelo Portal (arts. 6º, II, e 12); retardar providência urgente de proteção (art. 6º, IV); perda automática de acesso da diretora impedida; PROC-01 (proibido): Execução pela AXION sem autorização; mudança retroativa de registros pedagógicos; autoatribuição; CT-21 (proibido): Escolha automática de autoridade pelo Portal; acionamento tratado como nova designação; acionar instrumento inexistente, vencido ou não aplicável; pessoa designada impedida atuando; registro administrativo usado como decisão de mérito; conta técnica tratada como designação (art. 10) |

**5. Dados e entidades:** EN-22 Concessão extraordinária, EN-32 Evento de auditoria.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M8 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | verify_direction_access; verify_direction_audit, verify_direction_access |
| Pendências | Fluxos sensíveis; L-01; ato PS-06 C1 (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-15: Impedimento com motivo e autoria; diretora impedida consulta, mas recebe E-PERM ao aprovar ou encerrar o mérito; com as duas impedidas, situação pendente; nenhuma autoridade designada automaticamente; encerramento só pelo CT-21; PROC-01: Coordenador sem o núcleo recebe E-PERM; atribuição encerrada retira o acesso e preserva a autoria dos registros; CT-21: Sem instrumento válido, o acionamento é recusado e a situação continua pendente; pessoa designada só acessa a situação abrangida e só na vigência; designada impedida: o acionamento passa ao suplente apto ou é recusado; desfecho sem encaminhamento: E-VAL; nenhuma designação automática |

**7. Referências:** contratos CT-15, PROC-01, CT-21; fontes CAT, NAV, E3v12.

---

### D-04 · Auditoria
**Cor documental:** Verde. **Finalidade:** Consultar a memória das ações relevantes.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Direção |
| Módulo | Governança · M8 |
| Rota no protótipo | /nova/direcao/d-04/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar ator, ação, período e objeto; abrir evento; comparar versão anterior e posterior; consultar justificativa e origem.

Regras exibidas no catálogo: Eventos são de consulta. Autor e data vêm da sessão e do servidor no produto real, não de campos editáveis.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entradas: D-03 (codigo/src/features/institutional/direction-access.tsx:689).

Saídas: C-05 (codigo/src/features/institutional/direction-audit.tsx:599).

Fluxos: FX-11 Governança de acessos.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (tela listada no plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4); VT-19: Eventos do Singular e da C-03 vindos da auditoria central (D-PD-06): apresentação na D-04 |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---
