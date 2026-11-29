# Pendências consolidadas · Portal Larmonia (P + C-01 a C-14)

Estado em 06/11/2026, commit `966507d`. Esta lista reúne as pendências registradas nas etapas P e C, sem duplicidade. Nenhuma foi corrigida nesta consolidação. O detalhe de cada item continua no documento de origem, indicado entre parênteses (pasta `codigo/docs/`).

> **Atualização de 09/11/2026 (Correção 4, AUD-17).** Este arquivo vinha só no pacote consolidado. Passa a ser versionado em `codigo/docs/` e reflete o estado aprovado depois da Auditoria Integrada P + C (07/11/2026) e das Correções 1 a 4.
>
> - **Texto original:** todos os itens foram mantidos, inclusive os já resolvidos. Nada foi apagado.
> - **Itens com mudança de situação:** recebem uma nota "Situação em 09/11/2026", com a origem da identificação, a correção, o commit, a data, a evidência e as limitações.
> - **Quadro geral:** a seção 7, no fim do arquivo, resume os itens alterados.
> - **Achados da auditoria:** a situação de todos os 23 está em `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md`.

Classificação:

- **Decisão:** depende de uma escolha institucional ou de produto.
- **Backend:** depende de servidor, autenticação ou integração.
- **Domínio:** o Stitch mostra algo que o modelo de dados não tem; foi omitido sem inventar dados.
- **Técnica:** ajuste interno de código, teste ou ferramenta.

## 1. Decisões pendentes (prioridade para a auditoria integrada)

1. **Referência de data única.** C-01 e telas P usam a data de referência do Portal (`today` = 14/09/2026); C-02, C-08, P-08, P-11 e o encerramento de ofertas da C-13 comparam com a data real do navegador. Prazos e "vencido" podem divergir entre telas. (C01 §8 e §9; C02-C03 §6)
   - *Situação em 09/11/2026: **resolvida (Correção 3, aprovada).***
     - **Origem:** auditoria, AUD-05 e AUD-04 (a auditoria também encontrou a dependência do dia consultado na Agenda).
     - **Decisão institucional:** a data de referência é 14/09/2026.
     - **Correção:** fonte única `referenceDate()` em `src/domain/records.ts`; o dia consultado na Agenda serve só para navegar; os carimbos de registro continuam reais.
     - **Commit e data:** `bd8018f`, tag `correcao-temporal-2026-11-07`, 07/11/2026.
     - **Evidência:** `docs/CORRECAO-AUD-04-05-REFERENCIA-TEMPORAL.md`, `tools/verify_temporal.cjs`, `qa_temporal.py`.
     - **Limitação:** a data operacional real depende do servidor.
2. **Momento Atual sem registro.** C-05 lista e P-03 mostram "ainda não registrado"; a Jornada completa da Coordenação (`?j=`) e a C-03 usam o Momento Atual de demonstração. (C04-C05, pendência 5)
   - *Situação em 09/11/2026: **resolvida em etapa anterior; documentação estava desatualizada.***
     - **Origem:** a reconciliação da auditoria (AUD-17) constatou que o item já estava corrigido.
     - **Correção:** commit `97b9b19` (03/11/2026), "C-04/C-05 review fixes: single teacher and Momento Atual sources". Todas as telas leem só o Momento Atual registrado; sem registro, declaram a ausência.
     - **Evidência:** `resultados/momento-atual.json` do pacote de auditoria (cenários A e B em P-03, P-05, P-06, P-09, P-10, P-19, C-03, C-05 e Jornada completa).
     - **Sem pendência funcional restante.**
3. **Professor na Jornada completa da Coordenação.** A identificação da C-05 `?j=` mostra o professor do cadastro, sem considerar a troca definitiva. (C04-C05, pendência 4)
   - *Situação em 09/11/2026: **resolvida em etapa anterior; documentação estava desatualizada.***
     - **Origem:** reconciliação da auditoria (AUD-17).
     - **Correção:** commit `97b9b19` (03/11/2026). A Jornada completa usa `currentTeacher`.
     - **Ponto relacionado:** a P-03, que tinha nome fixo, foi corrigida na Correção 2 (AUD-03, `6f320be`, 07/11/2026).
     - **Evidência:** `resultados/titularidade.json` da auditoria e `qa_titularidade.py`.
4. **Nomenclatura de núcleos.** A base usa "Iniciação Musical · IM1/IM2/IM3"; Stitch e documentação institucional usam "Kids". (P16-P19; C04-C05, pendência 6; C-13)
5. **Nomes dos níveis do nivelamento.** P-08 usa "Nível 1" a "Nível 5"; a MIL parte 2 e a orientação da Etapa 5 usam nomes diferentes. Mantido o padrão da P-08. (C08)
6. **Campo único "Orientação / justificativa"** nas decisões de experiências: é a justificativa interna e a devolutiva mostrada ao professor na P-07. (transferencia/04 §5.5; C09)
7. **"Gestão da formação" (F-11) no rodapé do menu da Coordenação:** manter, mover ou retirar. (C01 §4, item 5)
8. **Campos do Stitch para ciclos e relatórios** sem fonte no domínio aguardam decisão da Direção. (C06-C07 §3)
9. **Etapa de solicitação e autorização nas transições** ("aguardando autorização", "solicitar ajustes", "cancelar solicitação", protocolo): hoje a Coordenação registra diretamente. Encerramento antecipado e renovação de substituição também não existem. (C14 §8)
10. **Fluxo de acesso extraordinário:** a D-03 registra concessões pelo nome da pessoa e não recebe solicitações da C-14. (C14 §8)
11. **Datas de edição do Recital:** a C-12 lê uma fonte única (`domain/recital.ts`), mas P-07 e mural ainda têm o texto fixo; as datas de apresentação da P-07 só valem para 2026. (C12 §11)
12. **Indicações antigas com leitura "Apto para esta edição"** gravada pelo valor inicial antigo da P-07 não são distinguíveis de leituras escolhidas; e a P-07 não permite editar a leitura depois do envio. (C12 §12)

## 2. Backend, autenticação e permissões

1. Não há servidor, autenticação real nem autorização por perfil; o estado fica na `sessionStorage` do navegador e o parâmetro `acting` é só demonstração. (transferencia/06; PERMISSOES-E-ENTREGA)
   - *Situação em 09/11/2026: **continua aberta** (AUD-15). A Correção 1 (AUD-23, `21789c1`, 07/11/2026) retirou da interface a exportação integral da sessão, mas a sessão continua sem proteção.*
2. Restrições de visibilidade são projeções de interface: justificativas da C-03 (`publicLog`), campos restritos do Singular (C-11), justificativa das concessões da D-03, planejamento privado da P-19.
3. Ações que exigem autorização no servidor, por tela: C-06/C-07 (abrir, encerrar, devolver, aprovar, entregar), C-08 (validar, devolver, exceção, vigência), C-09 a C-14 (decidir, confirmar, cancelar, registrar presença e realização, abrir e encerrar acompanhamento, criar e alterar oferta, registrar transições, conceder acesso). Detalhe na seção de permissões de cada documento de etapa.
4. P-10: a data de fim da substituição não bloqueia o acesso por URL; a vigência é aplicada às aulas vinculadas. (P10-P12, item 2; C14)
5. Professor substituto como usuário próprio não existe; o Portal de demonstração tem uma professora atuante. (C14)
6. Testes negativos de acesso (C→D, P→C/D, por URL, API, exportação e busca) dependem do backend. (PERMISSOES-E-ENTREGA)

## 3. Integração Emusys e identificação

1. Integração inexistente: matrícula, etapa IM, agenda, vínculos e cadastro docente. A documentação da API ainda precisa ser obtida. (transferencia/04 §6)
2. **Identificador de pessoa** (`personRef`) só existe onde foi declarado na demonstração; pessoas nunca são conciliadas pelo nome. A P-13 ainda oferece "outra jornada desta pessoa" pela regra antiga. (C04-C05, pendências 1 e 2)
   - *Situação em 09/11/2026: **P-13 resolvida (Correção 4, AUD-06); o identificador administrativo continua aberto.***
     - **Correção:** a P-13 usa a regra compartilhada `otherJourneys` (`personKey`), a mesma da C-14 e da C-05. Sem `personRef`, nada é agrupado.
     - **Commit e data:** tag `correcao-identidade-2026-11-09`, 09/11/2026.
     - **Evidência:** `docs/CORRECAO-AUD-06-17-IDENTIDADE-DOCUMENTACAO.md`, `tools/verify_identity.cjs`, `qa_identidade.py`.
     - **Limitação:** `personRef` real depende do Emusys.
3. **Cadastro docente:** não existe; professor é o nome responsável pelas Jornadas. Dois professores homônimos seriam o mesmo registro. (C04-C05, pendência 1)
4. **Jornadas de outra carteira** (`other`) sem professor na base. (C04-C05, pendência 3)
5. **Matrícula, protocolo e identificadores administrativos** não são exibidos em nenhuma tela por não existirem no domínio. (C08, C09, C10, C11)
6. **C-10:** sem valor administrativo de origem para comparação, sem etapa "atualizada no Portal", sem área de destino estruturada. (C10)

## 4. Domínio: elementos do Stitch omitidos por falta de dados

Agrupados por tema; a lista item a item está em cada documento de etapa.

- **Identificação e contexto:** saudação com o nome real (C-01), busca global (C-01), seletor de período (C-01), contagem de não lidas (C-01), foto e matrícula (P-02, P-04), seletor de Jornada ativa (P-03).
- **Registros pedagógicos:** chips de estratégias e contadores (P-04, P-05, P-19), "nível por dimensão" e evidência audiovisual (P-08, C-08), validação MISA (C-08), comparação lado a lado de versões (C-08), composição por blocos do relatório (P-09).
- **Pendências e agenda:** prazos próprios, urgência e agrupamento por dia (P-11), "agora na sala" e intervalos (P-18).
- **Experiências:** motivos estruturados e pergunta de cuidados (C-09), realização de Prática de Banda e outras experiências (C-09), situação da edição, critérios e logística de palco do Recital (C-12), calendário, composição de grupos, responsável e sala das ofertas, filtro por núcleo, pagamento e inscrição (C-13).
- **Singular:** situações "em triagem" e "plano em definição", contexto separado das estratégias, comunicação com a família estruturada (C-11).
- **Transições:** carga e compatibilidade do professor, horários da Jornada, feriados, permissões por módulo (C-14).
- **Números demonstrativos do Stitch** (contagens fixas) não foram reproduzidos; as telas mostram os números reais da base.

## 5. Técnicas

1. **Prettier:** 15 arquivos já vinham fora do padrão na baseline; não foram reformatados. (transferencia/06, item 1)
2. **Lint:** não há ESLint configurado; a verificação estática é `tsc --noEmit` em modo strict. (transferencia/06)
3. **QA `qa_p04_06.py`:** 23 de 24 por diferença do próprio teste (texto em maiúsculas por CSS). (transferencia/06)
   - *Situação em 09/11/2026: **continua aberta**, fora do escopo das Correções 1 a 4.*
4. **QA dependente da data real:** `qa_c02_c03.py` exige regerar a semente (`mk_c02_seed.py`) no dia da execução.
   - *Situação em 09/11/2026: **resolvida para a C-02 (Correção 3, `bd8018f`, 07/11/2026).***
     - **Correção:** a semente `qa-state-c02.json` é fixa, relativa a 14/09/2026; `mk_c02_seed.py` e `mk_stitch_seed.py` têm data fixa; o QA não regrava arquivos.
     - **Achado relacionado:** AUD-16 continua aberto para a cadeia de sementes c04 a c14 (geradas em novembro).
5. **Código sem uso mantido:** `NextPlanSummary` (P-19), ramo da Coordenação em `ReportRecord` (C-07), `ExperienceList` com `recital` (C-12), `Offers` antigo (C-13), classes antigas da P-01 em `portal.css` e `screens.css`.
6. **C-11:** a captura desktop do Stitch no PACOTE_C2 está vazia (28 bytes); a comparação usa a renderização offline.
7. **Validação de navegador** feita em Chromium headless; sem teste em aparelho físico, Safari/iOS, teclado virtual real ou leitor de tela. (P01 §10)
8. **Documento citado e ausente:** `src/features/access/access.tsx` cita `06-CONTRATO-BACKEND-EMUSYS.md`, que não está no repositório nem nos pacotes disponíveis.
   - *Situação em 09/11/2026: **continua aberta** (AUD-19).*
9. **Referência original do Stitch P:** os pacotes de origem das telas P não estão disponíveis neste ambiente; as evidências Stitch × Portal das telas P estão preservadas.

## 6. Telas fora do escopo incorporado

D-01 a D-05, S-01 a S-11, A-01, T-01 a T-04 e F-01 a F-12 continuam funcionais com o visual anterior, sem incorporação do Stitch e sem QA visual dedicado. Ver `INVENTARIO_TELAS.md`.


## 7. Situação após a Auditoria Integrada e as Correções 1 a 4 (09/11/2026)

| Item | Pendência original | Identificação | Correção | Commit / tag | Data | Situação atual |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Referência de data única | Consolidação; ampliada na auditoria (AUD-04, AUD-05) | Correção 3 | `bd8018f` · `correcao-temporal-2026-11-07` | 07/11/2026 | Resolvida, aprovada |
| 1.2 | Momento Atual sem registro | Etapa C-04/C-05; reconciliação (AUD-17) | Etapa anterior | `97b9b19` | 03/11/2026 | Resolvida; documentação atualizada nesta etapa |
| 1.3 | Professor na Jornada completa | Etapa C-04/C-05; reconciliação (AUD-17) | Etapa anterior | `97b9b19` | 03/11/2026 | Resolvida; documentação atualizada nesta etapa |
| 2.1 | Sem servidor, autenticação e autorização | Transferência | Parcial: Correção 1 retirou a exportação integral (AUD-23) | `21789c1` · `correcao-aud23-2026-11-07` | 07/11/2026 | Aberta (AUD-15) |
| 3.2 | P-13 pela regra antiga (nome) | Etapa C-04/C-05; auditoria (AUD-06) | Correção 4 | tag `correcao-identidade-2026-11-09` | 09/11/2026 | P-13 corrigida no protótipo, aguardando aprovação; identificador administrativo aberto |
| 5.4 | QA dependente da data real | Consolidação; auditoria (AUD-16) | Correção 3 (C-02) | `bd8018f` | 07/11/2026 | Resolvida para a C-02; AUD-16 aberto |

Achados da auditoria que não estavam nesta lista e já foram tratados:

| Achados | Correção | Tag |
| --- | --- | --- |
| AUD-01, AUD-02 e AUD-03 (titularidade nas telas P) e AUD-18 (testes) | Correção 2 | `correcao-titularidade-2026-11-07` |
| AUD-23 (exportação integral) | Correção 1 | `correcao-aud23-2026-11-07` |

Os demais itens deste documento continuam como estavam.
