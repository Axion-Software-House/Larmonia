# Incorporação Stitch · Etapa 9 · C-12 Recital Larmonia

Data: 05/11/2026. Base: commit 1653497 (Etapas 1 a 8 aprovadas). Situação: aguarda validação funcional e visual. Verificação final (seção 12) sobre o commit 5c6a4cd, preservado como ponto de retorno.

## 1. Escopo

- C-12 desktop (1280) e mobile (390), no shell da Coordenação.
- Integração com as indicações de Recital da P-07, as apresentações (repertório e formação) e o registro de realização. C-05 (Jornada) e C-09 só como links; C-13 só consulta.
- Sem alteração em C-01 a C-11, C-13, C-14, telas P e perfil Direção (regressão de pixels idêntica).

## 2. Princípio

A participação no Recital é uma experiência artística integrada à Jornada. Não define o pertencimento do aluno à Larmonia, não é exame, ranking nem avaliação do professor. "Ainda não apto" e "Continuar em preparação" mantêm o aluno integralmente na Jornada; nada é removido.

## 3. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/recital.ts` (novo) | Leituras: edição registrada (fonte única das datas na C-12), leitura do professor nos cinco estados, apresentações por Jornada, duração, realização. Não grava nada. |
| `src/features/coordenacao/recital-view.tsx` (novo) | C-12: princípio, edição, filtros, abas pelas leituras, fila, seis camadas, repertório e formação, acompanhamento necessário, decisão, realização, histórico, exportações. |
| `src/features/professor/experiences.tsx` | `PerformanceForm` exportado (mesmo formulário `performance:`, mesma regra); campo aditivo `accompanimentPlan` no formulário de decisão quando `recital`. |
| `src/features/coordenacao/management.tsx` | C-12 passa a usar `RecitalView`; C-13 segue com `ExperienceList`. |
| `src/styles/c12.css` (novo) | Escopo `.lt-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio e folha de estilo. |
| `qa-navegador/qa_base_c.py`, `qa_base_c_final.py` | Verificações da C-12 atualizadas para a nova marcação (mesma intenção). |

## 4. Leitura e avaliação (camadas 1 e 2)

| C-12 (cinco estados) | Valor gravado pelo professor na P-07 (`reading`) |
| --- | --- |
| Apto | Apto para esta edição |
| Apto com acompanhamento | Apto com acompanhamento |
| Ainda não apto | Continuar em preparação para outra oportunidade |
| Avaliação da coordenação | Avaliar com a Coordenação |
| Não avaliado | sem leitura registrada |

- A leitura é do professor e não é alterada pela Coordenação. A decisão da Coordenação usa os valores existentes (Em análise, Pedir complemento, Favorável, Continuar em preparação) com justificativa obrigatória e transição no histórico.
- Uma indicação nova da P-07 chega "Em análise", "Não confirmada" e "Não avaliado" (leitura vazia). Ver seção 12.

## 5. Repertório, formação e preparação (camada 5)

- Fonte: `state.presentations`, preparadas pelo professor na P-07 depois da participação confirmada. Sem apresentação, a C-12 mostra "Repertório ainda não registrado".
- Até 3 minutos por canção: a P-07 recusa duração acima de 180 s (regra existente); a C-12 mostra a duração e a conformidade.
- Participantes ligados às próprias Jornadas (`journeyLabel`): homônimos não se misturam e o repertório de uma Jornada não aparece em outra.
- Versões do repertório (`previous`) aparecem no histórico.

## 6. Acompanhamento necessário

- Mostra os cuidados indicados pelo professor (`care`) e o registro da Coordenação: o que preparar, quem acompanha e o próximo passo (campo aditivo `accompanimentPlan` no formulário de decisão, com histórico "Acompanhamento necessário atualizado").
- Não é diagnóstico e não cria nem encaminha acompanhamento do Núcleo Singular.

## 7. Família, confirmação e realização (camadas 3, 4 e 6)

- Apto ou Favorável não confirma participação. Confirmar exige decisão favorável, condições conferidas e resposta aplicável da família (regra existente).
- Confirmada não é realizada. "Registrar realização" só aparece com participação confirmada e apresentação pendente; a realização é única por apresentação (regra existente), com presença por Jornada.

## 8. Histórico e edições

- Cada decisão acrescenta um registro (anterior → posterior, autoria, data, justificativa). Nada é sobrescrito.
- Cada indicação pertence a uma edição; a C-12 abre uma edição por vez e cada uma tem fila e histórico próprios. Só a edição 2026 tem datas no Portal (9 a 11 de outubro de 2026, Sesc Cajuína); outra edição aparece como "Edição sem datas registradas no Portal". Sem calendário próprio.

## 9. Permissões (protótipo estático)

Sem servidor. Dependem de autorização no servidor: registrar a leitura (professor, P-07), registrar e alterar a decisão, aprovar (Favorável), registrar o acompanhamento necessário, confirmar e cancelar a participação, registrar a realização e exportar. Endpoints propostos (não existem): `POST /recital/indicacoes/{id}/decisoes`, `POST /recital/apresentacoes/{id}/realizacao`, `GET /recital/{edicao}`. Hoje a restrição é só de interface; os dados ficam na sessão do navegador.

## 10. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-12 (`qa_c12.py`): 91 de 91 na entrega inicial (101 de 101 após a seção 12), incluindo os 11 testes explícitos (T1 a T11) em 1280 e 390.
- Regressão: C-11 77/77, C-10 77/77, C-09 73/73, C-08 103/103, C-06/C-07 56/56 e 69/69, C-04/C-05 84/84, C-01 66/66, C-02/C-03 66/66 (semente regerada com `mk_c02_seed.py`, prazos relativos à data atual), base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra 1653497: todas as rotas idênticas, exceto C-12.

## 11. Pendências e incompatibilidades

- **Decisão do Stitch "Registrar Apto / Apto c/ Acompanhamento / Ainda Não Apto":** no domínio, esses são estados da leitura do professor; a Coordenação decide com os valores existentes e a leitura do professor é preservada.
- **Datas da edição:** a C-12 lê `EDITIONS` em `domain/recital.ts`; P-07 e mural ainda têm o mesmo texto fixo (fonte paralela já existente, não alterada nesta etapa).
- **Situação "Edição realizada", "Ficha pedagógica", "Critérios pedagógicos", "Organização de palco e logística", "Continuidade pedagógica":** sem campo no domínio; não exibidos.
- **`ExperienceList` com `recital`:** deixou de ser usado na rota C-12 e continua no código (testes automatizados o exercitam).
- **Visibilidade real:** a separação é de interface; em produção depende do servidor.

## 12. Verificação final: edição e leitura inicial

### 12.1 Diagnóstico

- **Edição.** A indicação já gravava `edition` e a confirmação fica na própria indicação, portanto já pertencia à edição. A apresentação não gravava edição, e a P-07, o mural (P-01), as pendências (P-11) e a realização na C-09 ligavam apresentação e indicação só pela Jornada. Na P-07, o formulário da apresentação aceitava como participante quem tivesse qualquer indicação de Recital confirmada, de qualquer edição.
- **Leitura inicial.** A origem era `indicationInitial.reading = "Apto para esta edição"` em `features/professor/experiences.tsx`, valor inicial da ficha da P-07. Não era só demonstrativo: `saveIndication` gravava o valor em toda indicação nova em que o professor não mudava a leitura. Não há como distinguir hoje essas gravações de leituras escolhidas; os registros existentes não foram alterados.

### 12.2 Correção

- `domain/recital.ts`: `presentationMatches` (mesma Jornada e mesma edição), `confirmedIn` e `confirmedEditions` (confirmação só vale na edição da indicação), `unattributedPresentationsOf` (apresentação antiga sem edição). A realização é localizada pela ocorrência da própria apresentação (`experience-<id>`), com o título como recurso para registros antigos.
- `PresentationForm` (P-07): grava `edition` (campo aditivo) a partir da indicação confirmada que abre o formulário; só oferece e só aceita participantes confirmados nessa edição; nova versão preserva a edição e não duplica a apresentação. Apresentação antiga sem edição só recebe edição por escolha explícita ao ser editada.
- P-07, mural, pendências e C-09 usam o mesmo vínculo por edição. A P-07 mostra a edição na lista de apresentações.
- C-12: a camada 5 mostra a apresentação antiga sem edição como "Registrada sem edição e não atribuída a esta edição". Nenhuma migração automática.
- Ficha da P-07: a leitura começa em "Não avaliado" (opção que grava vazio); "Apto" só quando o professor escolhe. A Recital exige edição informada. Autoria e data continuam as da indicação.
- C-13 não foi alterada.

### 12.3 Testes da verificação

`qa_c12.py`: 101 de 101 (inclui V1 a V8). `verify_base_c_final.cjs`: 10 verificações novas (leitura inicial, Apto com leitura registrada, edição obrigatória, confirmação de 2025 não habilita 2026, edição gravada, repertório por edição, apresentação sem edição não migrada). Regressão de pixels contra 5c6a4cd: todas as rotas idênticas.

### 12.4 Pendências

- Indicações antigas gravadas com "Apto para esta edição" por causa do valor inicial não são distinguíveis de leituras escolhidas e ficam como estão.
- A P-07 não tem edição posterior da leitura de uma indicação já enviada (comportamento existente): uma indicação "Não avaliado" permanece assim até haver esse fluxo.
- As datas de apresentação da P-07 (09/10, 10/10, 11/10/2026) valem só para a edição 2026.
