# Revisão da Direção — 18/09/2026

## Implementado nesta etapa
- D-01: entrada Área da Coordenação no painel e menu, reutilizando C-01 a C-14.
- Contexto demonstrativo Priscilla · Direção preservado nos links C/D e na seleção de jornadas; retorno explícito à Direção. O seletor de áreas de teste permite voltar ao contexto independente de Coordenação.
- Autoria da Direção nos novos registros de decisões, orientações, Singular, mapas, ciclos, relatórios, experiências e formulários institucionais. Versões anteriores não são reatribuídas.
- D-02: busca, filtro de situação e paginação dos pedidos, seleção explícita antes de registrar decisão. Nota institucional restrita e orientação compartilhável continuam separadas.
- D-03: papéis Coordenação e Direção disponíveis. Ministrante deixa de ser um papel concedido nesta tela; é uma atribuição interna por formação.
- D-04: auditoria paginada com busca e período.
- D-05: mantida como proposta de configuração com vigência, sem aplicação automática.

## Limites e continuidade
Atualização aprovada: manter Atendimento (A-01) separado, com acesso “Conferência administrativa” no painel e menu da Direção. A Direção realiza essas conferências e registra retornos com sua autoria demonstrativa; falhas de funcionamento continuam no escopo técnico. A área dispõe de retorno explícito à Direção. Não foram modificados o encerramento pela Coordenação nem os dados históricos.

O parâmetro de navegação acting é exclusivamente um contexto de demonstração, não autenticação nem autorização. Em produção, identidade/autoria devem vir da sessão autenticada no servidor; a Direção recebe as permissões de Coordenação sem trocar de conta. Acessos restritos e auditoria confiável exigem servidor.
A revisão foi de código, renderização React e contratos em memória, não homologação completa no navegador. Esta etapa não fecha os demais perfis nem atualiza o pacote preliminar v27.

## Definições aprovadas para a próxima revisão da Formação MIL
Ministrante é função atribuída a direção, coordenação ou professor interno em uma oferta. Convidados externos não recebem conta nem acesso; equipe interna registra materiais, presenças e devolutivas, distinguindo ministrante e autor do registro. A adequação completa das telas F será feita na revisão do módulo.
