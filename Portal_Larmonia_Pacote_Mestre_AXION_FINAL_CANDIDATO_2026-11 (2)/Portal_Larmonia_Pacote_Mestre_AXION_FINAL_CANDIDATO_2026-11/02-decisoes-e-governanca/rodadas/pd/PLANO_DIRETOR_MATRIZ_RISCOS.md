# Plano Diretor · Matriz de riscos

Data: 16/11/2026.

**Probabilidade:** qualitativa (baixa, média, alta), estimada a partir das evidências da B2. Onde não há base, consta "não estimável". Nenhuma probabilidade numérica foi atribuída.

**Responsável institucional:** quem decide sobre a mitigação, não quem a executa.

| Id | Risco | Causa | Consequência | Probabilidade | Impacto | Mitigação | Dependência | Responsável pela decisão |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | Perda de integridade dos registros | Armazenamento no navegador; ausência de trilha imutável; migração sem regras | Histórico pedagógico e institucional incorreto ou perdido | Alta, se usado com dados reais; baixa no protótipo | Alto | Vedação de dados reais; trilha imutável e backup testado (fase 4) | B28-TRI | Direção |
| R-02 | Exposição de informações restritas | Proteção só na interface; sessão em texto simples; endereço como identidade | Quebra de confidencialidade (C1, C2, C3, E); dano a pessoas e à instituição | Alta com dados reais | Alto | Autorização no servidor; testes negativos; registro de leitura | B28-SEG, B28-ID | Direção |
| R-03 | Erros de autoria | Autor em texto; perfil pelo endereço | Atos atribuídos à pessoa errada; responsabilidade institucional incorreta | Média com dados reais (baixa no protótipo: autoria testada) | Alto | Autoria só do servidor (DI-09); P-13 sem ambiguidade (B28-P13) | B28-ID, B28-P13 | Direção |
| R-04 | Erros de titularidade | Fonte da titularidade não definida (Portal ou Emusys); divergência de cadastros | Professor vê Jornada indevida ou perde acesso | Média | Alto | Decidir a fonte oficial; bloqueio real por Jornada (AUD-07); testes de titularidade reaproveitados | B28-EMU, B28-SEG | Direção |
| R-05 | Inconsistências pedagógicas | Regras reimplementadas sem especificação estável; nomenclaturas não aplicadas | Experiência incoerente com a MIL | Média | Médio | Concluir a Frente A antes da migração; testes de domínio como especificação | Fase 1 | Direção e Coordenação |
| R-06 | Divergências visuais | Migração de telas sem regressão; C-05 não incorporada | Perda da identidade visual aprovada | Média | Médio | Regressão visual contra o protótipo; incorporação da C-05 | B28-A14 | Direção |
| R-07 | Dependência de fornecedores | Escolha de serviço gerenciado, provedor de identidade ou hospedagem sem análise | Custos e restrições impostos; dificuldade de troca | Não estimável antes da fase 3 | Médio a alto | Análise comparativa; critério de portabilidade dos dados | Fase 3 | Direção |
| R-08 | Falhas de integração | API do Emusys não verificada; mudança de contrato | Dados de pessoas e matrículas desatualizados ou divergentes | Não estimável | Médio a alto | Investigação prévia; operação possível sem integração (carga por cadastro, a decidir) | B28-EMU | Direção (contrato) e técnica |
| R-09 | Custos operacionais desproporcionais | Infraestrutura e serviços acima da estrutura da escola | Plataforma insustentável | Não estimável | Alto | Levantamento com fontes; preferência por solução mantida com a equipe disponível | Fase 3 | Direção (financeira) |
| R-10 | Complexidade de manutenção | Arquitetura além da capacidade da equipe; muitas peças | Atualizações e correções atrasadas | Média | Médio a alto | Simplicidade como critério de escolha; documentação | Fase 3 | Direção e técnica |
| R-11 | Riscos de migração | Carga inicial de dados reais; vínculo de identificadores | Duplicidades; homônimos fundidos; autorias erradas | Média | Alto | Dados demonstrativos não migram; identificadores estáveis; carga validada em homologação | Fase 5 | Direção |
| R-12 | Dependência de pessoas específicas | Conhecimento do sistema concentrado em poucas pessoas | Descontinuidade se alguém sair | Alta (projeto conduzido por equipe pequena) | Alto | Documentação mantida (guias, decisões, testes); pacotes reconstruíveis; treinamento | Todas as fases | Direção |
| R-13 | Continuidade institucional | Mudanças de equipe; decisões não registradas | Perda do sentido das regras | Baixa a média | Alto | Registro formal de decisões (prática da B2); Governança como fonte normativa | Fase 0 | Direção |
| R-14 | Uso indevido do protótipo com dados reais | Protótipo funcional e convincente | Todos os riscos R-01 a R-03 | Média | Alto | Vedação expressa; aviso nas telas (faixa "Versão de teste"); não publicar | Contínua | Direção |
| R-15 | Situações sensíveis tratadas fora do fluxo próprio | Ausência de S1 a S5 | Casos sensíveis registrados em pedidos comuns, com exposição | Média, se houver operação real antes da fase 5 | Alto | Não operar sem S1 a S5; fase 2 antes da modelagem | B28-S01 | Direção |
| R-16 | Proteção de dados pessoais de crianças e adolescentes | Alunos menores (Iniciação Musical) e famílias | Responsabilidade legal e institucional | Alta, se houver dados reais | Alto | Assessoria jurídica; base legal, finalidade e retenção definidas antes da fase 4 | Fase 0 | Direção |
| R-17 | Documentação oficial inconsistente | Erros de transcrição de decisões (INC-01, INC-02) | Decisões aplicadas de forma errada | Média (já ocorreu) | Médio | Errata; conferência com os registros de decisão em cada etapa | Fase 0 | Direção |

**Riscos que não puderam ser classificados com segurança:** nenhum. Os riscos R-07, R-08 e R-09 têm probabilidade não estimável, mas impacto e mitigação definidos.
