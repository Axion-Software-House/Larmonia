# Perfis, permissões e entrega ao desenvolvedor

Regra confirmada pela Direção: a Coordenação não acessa a área da Direção. A Direção pode operar as demais áreas institucionais, exceto o perfil do professor e seus planejamentos privados. Não há impersonação de professores.

| Perfil | Escopo e ligações |
| --- | --- |
| Professor | Suas jornadas, registros, pedidos, indicações, relatórios, mapas/evolução, agenda, orientações e planejamento privado. Pedidos e devolutivas ligam P e C. |
| Coordenação | Acompanhamento pedagógico, pedidos, orientações, ciclos, relatórios, mapas/evolução, Singular, experiências, transições e Mural. Sem acesso à Direção ou ao planejamento privado. |
| Direção | Área própria e acesso institucional à Coordenação, Atendimento, Técnico e gestão Formação MIL; autoria deve permanecer identificada como Direção. Sem assumir o perfil Professor. |
| Atendimento | Conferência e correção administrativa na origem, com retorno à Coordenação. Sem acesso à Direção. |
| Técnico | Receber e acompanhar problemas de funcionamento, rastrear retorno e resolução. Sem herdar acesso a decisões privadas ou planejamentos. |
| Formação MIL / ministrante | Escopo de formação a detalhar em módulo próprio. Coordenação/Direção podem exercer a função interna de ministrante; convidados externos não recebem conta. |

## Conteúdo obrigatório do pacote consolidado

- Código-fonte correspondente à publicação, dependências e instruções de execução.
- Catálogo de todos os perfis e telas com situação: implementado, demonstrativo ou pendente.
- Funcionalidades, campos, validações, regras pedagógicas e histórico de decisões.
- Matriz de leitura/escrita por perfil, escopo de alunos e autoria em ações realizadas pela Direção em outra área.
- Percursos entre perfis com origem, destinatário, devolutiva, estados, responsáveis e critério de conclusão.
- Contrato de backend e necessidades de integração Emusys, distinguindo requisitos propostos da documentação oficial ainda necessária.
- Evidências e limitações dos testes, pendências de implementação e critérios de aceite.
- Planejamento P19 e Mural dinâmico, incluindo todas as alterações posteriores à v30.

Formação MIL integra o inventário, mas seu LMS completo pertence a uma etapa posterior; não apresentar suas telas demonstrativas como módulo concluído. Jornada continua em revisão. Arquivos ZIP anteriores não são atualizados automaticamente com novas publicações: gerar novo pacote consolidado antes da entrega.

## Correção desta revisão

Retirado o link Direção do menu da Coordenação. Seletor de áreas e catálogo agora respeitam o contexto visual; Direção mantém acesso às áreas institucionais e não recebe atalhos P. Mantida autoria Direção ao navegar para Técnico. Retirado o acesso à versão anterior do seletor interno, que permitia contornar a navegação apresentada.

## Pendência de segurança — obrigatória antes de produção

O protótipo exportado é estático e não autentica usuários por função. Parâmetros de URL, endereço da tela e menus não são autorização. A abertura direta de rotas ainda não comprova isolamento de perfis. O backend deve derivar identidade e permissões da sessão autenticada, negar rotas/APIs/dados fora do escopo e ignorar parâmetros como acting como fonte de autoridade. Exigir testes negativos (C→D, P→C/D, demais→D, D→planejamento privado), também por URL, API, exportações e busca.
