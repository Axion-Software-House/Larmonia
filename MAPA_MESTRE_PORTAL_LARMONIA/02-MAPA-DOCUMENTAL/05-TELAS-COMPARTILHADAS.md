# MMA-01B · Fichas das telas · Compartilhada

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

10 tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.

**Referências A01 a A03:** arquivos não localizados no pacote nem nas fontes desta consolidação (VT-09). Não declarar recuperado o que não estiver presente.

### S-01 · Acesso ao Portal
**Cor documental:** Amarelo. **Finalidade:** Entrar com identidade individual.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-01/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | A01 a A03: arquivos não localizados no pacote nem nas fontes (VT-09) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Informar credenciais; recuperar acesso; receber o ambiente autorizado pelo perfil. Na proposta, escolher um perfil abre somente dados ilustrativos.

Regras exibidas no catálogo: O seletor de demonstração não representa autenticação ou autorização. No produto real o usuário não escolhe privilégios ao entrar.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entradas: P-15 (TR01), S-04 (codigo/src/features/access/access.tsx:549).

Saídas: P-01 (TR01), S-04 (codigo/src/features/access/access.tsx:258).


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
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-09: (1) Verificar nos materiais recebidos; (2) recuperar as referências originais, se existirem; (3) se não, reconstruir pelos padrões aprovados e pelo DS; (4) identificar expressamente qualquer reconstrução |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-02 · Notificações
**Cor documental:** Amarelo. **Finalidade:** Reunir avisos com acesso direto à ação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-02/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F09, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Abrir comunicado contextual; marcar como lido; consultar histórico de avisos.

Regras exibidas no catálogo: A mensagem externa não mostra nome, diagnóstico ou contexto sensível. A autorização é conferida novamente na abertura.

Ações (operações do protótipo):

- ESC-50: Marcar avisos como lidos (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-50: Nenhuma

**3. Navegação**

Entradas: nenhuma além do menu.

Saídas: nenhuma documentada.


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-50: Qualquer usuário (Próprios avisos) |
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
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-01: Criar a interface |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-03 · Sem acesso
**Cor documental:** Amarelo. **Finalidade:** Explicar vínculo expirado ou escopo insuficiente.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-03/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Voltar à área permitida ou solicitar suporte.

Regras exibidas no catálogo: Não revelar conteúdo, aluno ou detalhes protegidos na mensagem de erro. A tela não deve sugerir que o usuário pode conceder acesso a si mesmo.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-02: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-04 · Recuperar acesso
**Cor documental:** Amarelo. **Finalidade:** Solicitar recuperação de forma clara.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-04/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | A01 a A03: arquivos não localizados no pacote nem nas fontes (VT-09) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Informar e-mail; receber orientação de próximo passo; retornar ao acesso.

Regras exibidas no catálogo: Confirmação genérica evita revelar existência de conta. No protótipo não há envio de e-mail nem armazenamento de credenciais.

Ações (operações do protótipo):

- ESC-51: Solicitar recuperação de acesso (grava o e-mail digitado como registro institucional) (Comprovada (simulação; duas implementações))
- ESC-61: Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-51: Formato de e-mail
- ESC-61: Versão esperada

**3. Navegação**

Entradas: S-01 (codigo/src/features/access/access.tsx:258).

Saídas: S-01 (codigo/src/features/access/access.tsx:549).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-51: Visitante (Recuperação segura (C3)); ESC-61: Sistema (A do ato de origem) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-32 Evento de auditoria.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste unitário específico; verify_direction_audit, verify_direction_access |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-09: (1) Verificar nos materiais recebidos; (2) recuperar as referências originais, se existirem; (3) se não, reconstruir pelos padrões aprovados e pelo DS; (4) identificar expressamente qualquer reconstrução |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-05 · Tudo em dia
**Cor documental:** Amarelo. **Finalidade:** Mostrar ausência real de tarefas.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-05/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F09 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar alunos ou voltar ao início.

Regras exibidas no catálogo: Não inventar alertas, metas ou ocupação para preencher espaço vazio.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-03: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-06 · Carregamento
**Cor documental:** Amarelo. **Finalidade:** Preservar orientação durante a busca de dados.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-06/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Manter estrutura e sinal de carregamento; apresentar resultado ou erro recuperável.

Regras exibidas no catálogo: Não exibir dados antigos como se pertencessem a outra sessão. Na galeria, o estado é mantido para inspeção.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-04: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-07 · Erro recuperável
**Cor documental:** Amarelo. **Finalidade:** Informar falha sem perder o trabalho.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-07/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Tentar novamente ou voltar mantendo rascunho quando permitido.

Regras exibidas no catálogo: Exibe uma mensagem útil sem stack trace ou segredo. Sucesso só aparece após confirmação real no produto.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-05: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-08 · Conexão interrompida
**Cor documental:** Amarelo. **Finalidade:** Distinguir rascunho de envio confirmado.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-08/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Informar que o envio aguarda conexão; permitir retomada e tentativa controlada.

Regras exibidas no catálogo: Não promete operação offline completa. O produto real deve preservar o rascunho com segurança e impedir acesso fora da sessão.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-06: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-09 · Conflito de versão
**Cor documental:** Amarelo. **Finalidade:** Resolver alterações concorrentes sem sobrescrever o histórico.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-09/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F02, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Comparar versão atual e rascunho; reabrir a atual; reaplicar ajustes e revisar.

Regras exibidas no catálogo: Nunca descartar silenciosamente a alteração de outra pessoa nem declarar sincronização sem confirmação.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-07: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### S-10 · Confirmação e próximo passo
**Cor documental:** Amarelo. **Finalidade:** Confirmar o que aconteceu e quem conduz a seguir.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Compartilhado |
| Módulo | Acesso e estados |
| Rota no protótipo | /nova/compartilhado/s-10/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Referência visual |
| Referência visual | Sem referência; criar no padrão aprovado (VIS v1.6) |
| Código de fluxo do catálogo | F03, F07 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar resumo e protocolo; seguir para Orientações ou voltar à ficha.

Regras exibidas no catálogo: Mensagens distinguem Salvo, Enviado para análise, Aprovado e Entregue. Na proposta todos os envios são simulações.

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
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Referência visual (E3v14) |
| Tarefas visuais | VT-08: Criar |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---
