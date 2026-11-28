# 02 — DIRETRIZES OBRIGATÓRIAS DE INCORPORAÇÃO

## Regra de ouro
- Portal atual (`6eb53b8`): fonte de verdade para domínio, fluxos, estados, versões, autoria, dados, navegação e permissões demonstrativas.
- Stitch (este pacote): fonte de verdade da **composição interna visual** D-01 a D-04.
- Reutilizar **um shell institucional da Direção**, apoiado nos componentes existentes do Portal P/C; diferenças de shell nos HTMLs são NÃO NORMATIVAS.
- Não inventar campos de domínio, integrações, dados institucionais, métricas ou autenticação. Não copiar textos de demonstração como fatos.

## D-01 — Visão Institucional
- Conservar composição: panorama, atenção institucional, continuidade das Jornadas, expansão das experiências.
- Não inventar contagem de alunos, percentuais de sucesso, rankings, inscritos em Recital, local ou data de experiências.
- Não copiar o lugar fictício “Teatro Carlos Gomes” para o Recital 2026; dados de edição devem vir do domínio.
- Indicadores derivam somente dos registros existentes, e são qualificados quando a base é demonstrativa. Não inferir métricas clínicas nem de produtividade.
- Navegação encaminha para D-02/D-03/D-04 ou C conforme competência; não duplicar deliberação.

## D-02 — Situações Sensíveis
- Preservar: fila, contexto, evidências, decisão, encaminhamento e histórico.
- Fonte funcional define estados e ações; não assumir “homologado” ou “registrar decisão” simultaneamente sem suporte.
- Desktop/mobile leem o mesmo objeto. Nada de “sincronizado” sem integração.
- Só campos restritos apropriados à Direção; backend ainda inexistente e proibido usar dados reais.

## D-03 — Governança de Acessos
- Concessão registrada NÃO equivale a permissão ativada. Não declarar “primeiro acesso efetivo”, “acesso liberado” ou segurança real.
- Distinguir concessão extraordinária da Direção, substituição temporária e troca definitiva (C-14).
- Conferir suporte real antes de disponibilizar editar vigência/escopo, encerrar antecipadamente ou aprovar solicitações da C-14.
- Não criar fila de solicitações, regras automáticas de permissão nem IDs de professores inexistentes.
- Usar referência operacional demonstrativa `referenceDate()` quando pertinente; carimbos históricos preservam o registro real.

## D-04 — Auditoria Institucional
- Consulta dos históricos presentes no estado da sessão, NÃO auditoria imutável no servidor.
- Não declarar histórico seguro, rastreamento contínuo, certificação, autoria autenticada ou cadeia imutável.
- Tratar AUD-22: autoria ausente deve ser “Autoria não informada”, nunca nome padrão inventado. Tratar em etapa preparatória aprovada antes de validar D-04.
- Não inventar protocolos como `#REG-2026-089` nem versões não registradas.
- NÃO reintroduzir “Exportar registros” (AUD-23). Não oferecer exportação de relatório D-04 sem fonte/contrato de autorização validado.
- Recital 2026: não reproduzir “Teatro Carlos Gomes”; consultar domínio para dados efetivos.

## Direção ↔ Coordenação
- Direção pode acessar as funcionalidades C-01 a C-14 a partir do ambiente D. Retorno “Voltar à Direção” quando estiver no contexto da Coordenação.
- Acesso entre ambientes ≠ mudar pessoa, ≠ trocar titularidade de Jornada, ≠ a Direção assumir o trabalho cotidiano da Coordenação.
- O protótipo não tem autenticação efetiva; deixar essa limitação explicitada, sem controles de segurança fictícios.
- Priorizar preservar a autoria efetiva do registro e nunca gravar automaticamente decisões da Direção como “Coordenação”.

## Requisitos gerais e pendências
- P + C e Correções 1 a 4 aprovados: exportação integral removida; titularidade única; data operacional 14/09/2026; identidade por `personRef` explícito.
- AUD-07, AUD-15, AUD-20 dependem de backend e Emusys; não considerar corrigidos por ocultar rotas, botões ou passar `acting`.
- AUD-11/12 nomenclaturas de núcleos/níveis: alinhar à MIL oficialmente antes de cristalizar texto na D-01; não mudar a matriz pedagógica por aparência.
- AUD-13 contraste/ARIA: impedir propagar os defeitos às novas telas; registrar correções compartilhadas como etapa própria quando afetarem P/C.
- AUD-22 autoria padrão: saneamento necessário antes de apresentar D-04 como auditoria.
- AUD-06 e AUD-17 já aprovados após a regressão: atualizar acompanhamento documental em etapa autorizada, sem apagar histórico.
- D-05 existe funcionalmente e não deve desaparecer; a interface visual será tratada depois.
