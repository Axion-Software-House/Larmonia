# Incorporação Stitch · D-02 Situações Sensíveis

Data: 10/11/2026. Base funcional: commit `656e6f7` (tag `stitch-d01-2026-11-10`). Referência visual: `Telas/D-02` do pacote `Portal_Larmonia_Direcao_Pacote_Visual_Final_D01_D04_2026-11-10.zip` (SHA-256 `c695f41a…0810`). O desktop tem 1280 × 2580 px e o mobile, 390 × 2924 px.

Autorização desta etapa: somente a D-02. D-01, o shell da Direção e D-03 a D-05 ficaram como estavam. Não há backend, integração com o Emusys nem publicação.

## 1. Diagnóstico: a D-02 antes da incorporação

- **Componente:** ramo D-02 de `src/features/institutional/direction.tsx`. Era uma `Collection` genérica com busca e filtro por situação, mais um `SavedForm` com o histórico em `Disclosure`.
- **Situações:** todos os pedidos de apoio (`state.supports`), inclusive os encerrados. O domínio não tem campo de situação sensível nem de encaminhamento à Direção.
- **Decisão:** `institutional["decision:<id>"]`, gravada por `saveRecord`, com versão, `at` real, autor, `previous` e um evento em `institutional.audit` (D-04).
- **Campos:** "Decisão e justificativa", "Responsável pela continuidade", "Próxima revisão", "Compartilhamento" e "Orientação compartilhável".
- **Efeito do compartilhamento:** com "Orientação específica ao professor", só a "Orientação compartilhável" entra no `log` do pedido (`kind: "orientation"`, autoria da Direção) e chega ao professor. A fundamentação fica no registro institucional.
- **Relações:** link para a C-03 (`acting=direcao`). Não havia formulário da Direção na C-03, e continua não havendo.

## 2. Mapeamento Stitch × Portal

| Elemento Stitch | Fonte funcional | Comportamento implementado |
| --- | --- | --- |
| Título "Situações Sensíveis", texto de apoio | Pedido desta etapa | Título e texto do Stitch, com a contagem real do recorte |
| "Governança Transversal · Deliberação Institucional", "Informações destinadas à análise…" | `referenceDate()` | "Direção · Deliberação institucional", "Demonstração sem autenticação" e o aviso de que não há controle de acesso |
| "Ciclo II", "Atualizar registros" | Nenhuma | Omitidos |
| Busca | Nome da Jornada, assunto (`kind`) e responsável | Busca local, sem acentos e sem diferenciar maiúsculas |
| Chips "Todas / Em análise / Aguardando deliberação" | Não existem como estados | Substituídos pelo recorte de leitura (seção 3) e pelo filtro "Situação do pedido", com os estados existentes |
| Card: "Reg. #SIT-003", origem, aberto em, responsável, próximo encaminhamento | `support.id` (sem protocolo), primeiro `log`, `responsible`, `deadline`, "Próxima revisão" da decisão | Sem número de protocolo; "Sem responsável informado" ou "Sem prazo registrado" quando falta |
| "Situação em deliberação · Ativo para deliberação" | Estado do pedido e existência de decisão | "Situação selecionada", com o estado do pedido e "Decisão institucional registrada · versão N" ou "Sem decisão institucional registrada" |
| Contexto da situação | `kind`, primeiro `log`, `person` com `currentTeacher`, `responsible`, `coordPriority`, `deadline`, `context` e `strategies` | Grade de fatos, descrição registrada e estratégias já tentadas |
| Registros e contexto disponível (C-11, C-03, "sincronizados") | C-03 do pedido; C-11 se a Jornada tem Singular ativo; C-14 se há troca ou substituição | Só links. Nenhum conteúdo da C-11 é copiado. Aviso de que o Portal não registra anexos, laudos, pareceres ou documentos jurídicos. |
| Decisão da Direção: decisão, motivo, próxima ação, responsável, prazo | Os cinco campos do domínio, com os nomes do modelo inalterados | Rótulos "Decisão e fundamentação", "Responsável pela continuidade", "Prazo · próxima revisão", "Encaminhamento" e "Orientação compartilhável com o professor" (este só aparece quando há encaminhamento ao professor) |
| "Solicitar parecer complementar", "Salvar anotações preliminares" | Nenhuma | Omitidos; o rascunho do formulário já é preservado |
| Próximos encaminhamentos ("Agendado", "Pendente") | Decisão vigente e orientações do `log` | Responsável, prazo (com "vencida" pela data de referência), tipo de encaminhamento e orientações compartilhadas, com autor e data. Sem tarefas nem notificações. |
| Histórico institucional | Versões da decisão e `publicLog(support)` | Linha do tempo com autor e data originais e "Autoria não informada" quando falta. A fundamentação aparece marcada como restrita à Direção. Entradas internas da Coordenação: só a contagem. |
| Nomes e datas fictícios, "Homologado", "Formulário de Deliberação", "Etapa: Análise Diretiva" | Nenhuma | Não usados |

## 3. Origem das situações e recorte de leitura

O domínio não distingue um pedido pedagógico comum de uma situação que exige autoridade institucional. Também não há encaminhamento à Direção.

Para não transformar todos os pedidos em situações sensíveis, e sem criar estado ou classificação, a lista abre no recorte **"Atenção institucional"**: pedidos abertos com prioridade da coordenação Urgente ou Alta, ou com prazo vencido na data de referência. É a mesma regra aprovada na D-01, agora em uma única função (`needsInstitutionalAttention`, em `domain/institutional-overview.ts`), usada pelas duas telas. Os pedidos que a D-01 encaminha são os mesmos da lista padrão da D-02.

Outros recortes:

- **"Com decisão registrada":** pedidos com `decision:<id>`.
- **"Todos os pedidos":** o fluxo anterior preservado, inclusive o histórico de encerrados.

Não há classificação por palavra-chave, nome ou diagnóstico.

**Limitação:** a seleção institucional real depende de um campo ou fluxo de encaminhamento à Direção, a ser decidido.

## 4. Desktop e mobile

- **Desktop (1280 px):** lista à esquerda (busca, recortes, filtro de situação e cards) e detalhe à direita (situação selecionada, contexto, registros relacionados, decisão, encaminhamentos e histórico).
- **Mobile (390 px):** apresentação progressiva.
  - A lista vem primeiro, com os recortes em faixa rolável.
  - Ao tocar um card, a página rola até o detalhe.
  - As seções são numeradas de 1 a 5, e o histórico fica recolhível.
  - Sem rolagem horizontal.
- **Mesmo objeto nas duas larguras:** os dois leem o mesmo pedido e a mesma decisão. O QA confere a mesma versão e a mesma lista nas duas.

## 5. Decisão, histórico e autoria

- **Modelo:** o formulário usa o `RecordForm` com o mesmo `id` (`institutional:decision:<id>:<versão>`), os mesmos campos e o mesmo `saveRecord`.
- **Vínculo:** a decisão fica ligada só à situação selecionada. Os demais pedidos não mudam, e o estado do pedido não é alterado pela deliberação.
- **Versões:** cada registro cria uma nova versão e preserva a anterior em `previous`, com autor e data originais. O conflito de versão continua bloqueado ("mudou").
- **Autoria:** "Priscilla · Direção (demonstração)" pelo `useActingAuthor`, também na orientação que entra no `log`. Nunca "Coordenação".
- **AUD-22:** quando um registro não tem autor, a D-02 mostra "Autoria não informada" e nunca preenche um nome fixo. O AUD-22 não está corrigido no restante do Portal (P-03 e outras telas).

## 6. Informação restrita

| Informação | Onde aparece |
| --- | --- |
| Fundamentação ("Decisão e justificativa") | Só na D-02 (histórico e formulário) e na D-04. Não vai para o pedido. O QA confere a ausência na P-03, P-06, P-12, P-13 e P-01. |
| Orientação compartilhável | No histórico do pedido; o professor da Jornada a vê |
| Entradas internas da Coordenação (`internal`) | Não exibidas; só a contagem, com remissão à C-03 |
| Campos do Núcleo Singular | Não exibidos; só o vínculo para a C-11 |

**Limitação:** "Decisão e justificativa" junta decisão e motivo em um campo só, e não há campo próprio de "próxima ação". O modelo foi preservado; separar esses campos depende de decisão posterior.

## 7. Navegação

- **Direção ↔ D-02:** a D-01 abre a D-02 com `?s=<id>`, e o menu volta à D-01.
- **Coordenação:** da D-02 para a C-03, C-11 e C-14, com `acting=direcao`. "Voltar à Direção" retorna ao ambiente da Direção. "Acessar Coordenação" continua no menu.
- **Shell:** não mudou. Na D-02, só o item ativo do menu e da barra inferior muda. O título da página segue o pedido ("Situações Sensíveis"); o rótulo do menu continua o do catálogo ("Situações sensíveis").

## 8. Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/features/institutional/direction-sensitive.tsx` (novo) | Composição da D-02 |
| `src/styles/d02.css` (novo) | Estilos `.dg-*`; reutiliza as primitivas da D-01 sem alterá-las |
| `src/features/institutional/direction.tsx` | O ramo D-02 chama `DirectionSensitive`; removidos os imports sem uso |
| `src/domain/institutional-overview.ts` | `needsInstitutionalAttention` (mesma regra da D-01, agora compartilhada) e `decisionVersions` (leitura) |
| `src/components/templates/screen-page.tsx` | A D-02 desenha o próprio cabeçalho |
| `src/app/layout.tsx` | Importa `d02.css` |
| `tools/verify_direction_sensitive.cjs` (novo) e `package.json` | 39 verificações no `npm test` |
| `qa-navegador/qa_d02.py` (novo) e `executar_qa_completo.sh` | Cenários 1 a 14 |
| `qa-navegador/qa_d01.py` | A sonda da D-02 passou de "Analisar situação", texto da tela anterior, para "Situações Sensíveis". As demais verificações não mudaram. |

## 9. Segurança

O protótipo continua estático. Não tem autenticação, autorização no servidor, armazenamento protegido, auditoria imutável nem integração com o Emusys.

A identificação da Direção vem do endereço (AUD-15). A D-02 demonstra o fluxo com dados fictícios e não deve receber dados pessoais reais.

## 10. Pendências

- Critério institucional de situação sensível e fluxo de encaminhamento à Direção (seção 3).
- Campos separados para decisão, motivo e próxima ação (seção 6).
- AUD-22 fora da D-02; AUD-07, AUD-15 e AUD-20 (backend).
- AUD-13: o roteiro de teclado não detecta o contorno do campo de busca, porque o realce é desenhado no contêiner (`:focus-within`). A C-01 com `acting=direcao` mantém os achados antigos.
- AUD-11 e AUD-12: a D-02 não exibe núcleos nem níveis.
- `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` continua marcando AUD-06 e AUD-17 como "aguardando aprovação". Fora desta autorização.
