# Decisões VIS-03 aprovadas · DV-01 a DV-08

Data: 12/11/2026. Deliberação oficial da Direção da Escola de Música Larmonia na "Autorização oficial da Direção · Etapa B2.3 · Implementação funcional". Base: `Portal_Larmonia_B2_3_VIS03_Proposta_Visual_2026-11.zip` (SHA-256 `ceb945d406b64223df4af1e0686f4a506fa1f249ea688495c6fbcaf129e40f10`).

A VIS-03 passa de aprovação conceitual a **aprovação definitiva**, com os ajustes abaixo.

| Código | Assunto | Deliberação | Ajustes da Direção |
| --- | --- | --- | --- |
| DV-01 | Forma da escolha da finalidade | **Alternativa A aprovada** | Duas opções visíveis, "Requer resposta" e "Informativa", cada uma com explicação breve; estilo dos formulários existentes |
| DV-02 | Pré-seleção | **Alternativa A aprovada** | Nenhuma finalidade pré-selecionada; escolha obrigatória quando houver emissão de orientação ao professor. **Exceção operacional na C-11:** a obrigatoriedade incide sobre a emissão da orientação; o registro ou a atualização do plano sem emissão de orientação continua possível, sem mudar regras pedagógicas nem o versionamento do plano |
| DV-03 | Botão "Responder à Coordenação" | **Alternativa A aprovada provisoriamente para o B2.3** | Comportamento atual preservado; orientação informativa não gera, por si só, obrigação de resposta; o vínculo individual não é antecipado. **Pendência do B2.4:** distinguir "responder a uma orientação pendente" de "registrar atualização espontânea sobre o pedido", sem ações redundantes |
| DV-04 | Rótulo da D-02 | **Alternativa A aprovada** | "Encaminhamento" passa a "Compartilhamento com o professor". Nome do campo no domínio, valores e lógica inalterados. Ajuste estritamente textual dos testes que dependem do rótulo, com trecho original registrado, prova de que a divergência decorre só do rótulo, cobertura preservada, commit próprio e nova execução |
| DV-05 | Histórico P-13 | **Alternativa A aprovada com ajuste** | Um cartão por pedido. **A situação do pedido continua visível** como referência geral, e a situação de cada orientação aparece junto ao respectivo registro. Uma não substitui a outra; sem etiquetas duplicadas; cronologia e autoria preservadas |
| DV-06 | Orientações em destaque na P-12 | **Alternativa A aprovada** | Todas as pendentes, um bloco cada; sem pendentes, a mais recente, respeitando a finalidade e o estado do pedido. Texto "2 orientações aguardam sua resposta". Vinculação e conclusão individual das respostas no B2.4 |
| DV-07 | Pedido encerrado | **Alternativa A aprovada** | "Requer resposta" indisponível; "Informativa" disponível; os dois caminhos da DI-04 (reabrir o pedido; novo encaminhamento institucional à Coordenação, quando aplicável). Sem reabertura automática, sem resposta pendente em pedido encerrado, sem o motivo de reabertura (B2.5) |
| DV-08 | Efeito da finalidade na D-02 | **Alternativa A aprovada** | Linha "Situação após registro". Requer resposta, pedido aberto: orientação registrada, pedido em "Orientação disponível", próximo ator o professor, orientação "Aguardando resposta". Informativa: orientação registrada, situação e próximo ator inalterados, orientação "Informativa". Origem Direção preservada |

## Regras complementares da autorização

- **DEC-01:** nas novas orientações que exigem resposta, `replyTo: "coordenacao"` é gravado explicitamente; o destinatário não é inferido da origem; não há fila de respostas da Direção.
- **Modelo:** campos opcionais `expectsReply` e `replyTo` em `LogEntry`; `origin` (A6.2) preservado; situação da orientação calculada, nunca gravada; sem objeto novo de orientação; gravação pela função comum `registerOrientation()` do B2.1.
- **Registros históricos:** sem finalidade, sem origem, sem autoria ou sem identificador ficam como estão, sem presunção e sem migração.
- **C-06:** orientação geral com origem registrada pelo contexto de atuação ("Orientação da Coordenação" ou "Orientação da Direção"); antigas sem origem, "Orientação pedagógica"; continuam consultivas, sem finalidade e com "Marcar como consultada".
- **Respondida:** não é apresentada sem vínculo nos dados (o vínculo individual pertence ao B2.4).

**Fora da autorização:** B2.4 a B2.8, respostas individualmente vinculadas, nova arquitetura de telas, backend, autenticação, SQL, Emusys, S1 a S5, mudanças pedagógicas, alterações da Governança v1.1, publicação e dados reais.
