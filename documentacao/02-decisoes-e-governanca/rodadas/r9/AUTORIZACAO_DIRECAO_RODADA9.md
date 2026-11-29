# Autorização da Direção · Rodada 9 (cópia literal)

Texto recebido em 17/11/2026, reproduzido sem edição a partir da linha seguinte.

---

PORTAL LARMONIA

FASE B2 — PLANO DIRETOR

RODADA 9 — INÍCIO DA D-PD-20 | ARQUITETURA OPERACIONAL

Natureza: autorização expressa para início do estudo arquitetural, sem implementação.

Responsável técnico: Claude
Autoridade decisória: Direção da Larmonia
Avaliação institucional: Lari — Diretora Geral Institucional

⸻

1. AUTORIZAÇÃO

A Direção autoriza o início formal da D-PD-20 — Arquitetura, Banco de Dados, Autenticação e Hospedagem, exclusivamente para estudo, dimensionamento, comparação de alternativas e elaboração do projeto arquitetural.

Esta autorização reconhece que:

* As referências preliminares aprovadas na D-PD-21 são suficientes para iniciar o estudo.
* Os tetos financeiros definitivos serão definidos após o dimensionamento.
* A D-PD-15 e a PDV-03 permanecem como condições para aprovação definitiva da arquitetura.
* As respostas do Emusys continuam pendentes.
* A Direção informou que o advogado da escola apresentou retorno favorável à continuidade do projeto.

O retorno jurídico deverá ser registrado conforme a informação recebida, sem presumir respostas individualizadas às questões VJ que não tenham sido documentadas.

Nenhuma escolha tecnológica definitiva está autorizada.

2. FONTES DE VERDADE

Preservar a seguinte separação:

Portal existente: fonte de verdade funcional.

* Backend.
* Regras de negócio.
* Dados e relacionamentos.
* Autenticação.
* Permissões.
* Estados.
* Rotas.
* Contratos funcionais.
* Versionamento.
* Governança.
* Regras pedagógicas.

Telas finais do Stitch: fonte de verdade visual.

A arquitetura deverá permitir implementar as interfaces aprovadas, sem restaurar o visual antigo por conveniência técnica.

MIL e documentos institucionais: referências obrigatórias para os comportamentos pedagógicos e a proteção da Jornada Musical.

Recuperar a documentação funcional vigente da Fase B2 e utilizá-la durante todo o estudo.

3. ESCOPO DO ESTUDO ARQUITETURAL

Analisar e comparar alternativas para:

1. Arquitetura da aplicação e organização dos módulos.
2. Backend e serviços.
3. Banco de dados relacional e persistência.
4. Modelo de autenticação e autorização.
5. Gestão de funções e concessões.
6. Auditoria, autoria e versionamento.
7. Integração cadastral com o Emusys.
8. Segurança e proteção dos dados.
9. Backup, restauração e recuperação.
10. Hospedagem e infraestrutura.
11. Ambientes de desenvolvimento, testes, homologação e produção.
12. Monitoramento e continuidade operacional.
13. Estratégia de implantação.
14. Dimensionamento de custos e manutenção.

Para cada alternativa relevante, apresentar benefícios, limitações, riscos, custos e aderência aos requisitos aprovados.

Não recomendar soluções com base exclusivamente em popularidade, facilidade de implementação ou menor preço.

4. EMUSYS — DEPENDÊNCIA EXTERNA

A documentação pública da API já foi investigada.

O fornecedor ainda precisa responder às perguntas encaminhadas ou preparadas sobre identificadores, relacionamentos, histórico, sincronização, autenticação e permissões.

Enquanto aguardamos:

* Utilizar os recursos documentados como hipóteses técnicas identificadas.
* Preservar a PDV-02 como direcionamento aprovado, dependente de verificação.
* Considerar o Emusys como referência dos dados cadastrais e administrativos.
* Considerar o Portal como responsável pelos registros pedagógicos e histórico institucional.
* Planejar uma camada de integração isolada.
* Prever tratamento de falhas e divergências.
* Não presumir disponibilidade de endpoints não confirmados.
* Não testar a API com credenciais ou dados reais.
* Não fixar relacionamentos definitivos que dependam dos identificadores externos.

A integração deverá ser planejada de forma que a indisponibilidade temporária do Emusys não paralise os fluxos pedagógicos internos.

Registrar claramente quais decisões arquiteturais podem ser tomadas agora e quais devem aguardar o fornecedor.

5. BANCO DE DADOS

Preservar as 38 entidades preliminares.

É autorizado:

* Analisar relacionamentos.
* Identificar dependências.
* Produzir propostas de modelagem lógica.
* Identificar necessidades de integridade referencial.
* Avaliar estratégias de versionamento.
* Estudar isolamento e proteção de informações sensíveis.
* Propor ajustes documentais fundamentados.

Não é autorizado:

* Criar o banco físico.
* Executar migrations.
* Gerar SQL definitivo.
* Excluir entidades.
* Alterar definitivamente as 38 entidades.
* Inserir dados reais.

As decisões D-PD-04, D-PD-08, D-PD-09 e D-PD-19 deverão continuar identificadas como dependências da modelagem definitiva.

6. SEGURANÇA E GOVERNANÇA

A arquitetura deverá suportar integralmente:

* Categorias institucionais de informação.
* Permissões verificadas no servidor.
* Segregação de competências.
* Concessões extraordinárias com vigência.
* Impedimentos por conflito de interesse.
* Histórico de titularidade pedagógica.
* Rastreabilidade de consultas restritas.
* Registros versionados.
* Proteção das comunicações institucionais.
* Separação entre frequência administrativa e participação pedagógica.
* Continuidade da Jornada Musical.

A diretriz R5 deverá ser considerada, preservando o acionamento imediato da Direção fora do Portal e o registro posterior protegido em C2.

Não implementar controles antes da aprovação arquitetural.

7. DIRETRIZES FINANCEIRAS

Utilizar exclusivamente como referências preliminares:

* Cenário B — serviços gerenciados.
* Infraestrutura: R$ 500 mensais.
* Manutenção técnica: R$ 1.000 mensais.
* Modelo combinado de contratação.

Esses valores não são tetos definitivos.

Nenhuma contratação está autorizada.

A análise deverá estudar alternativas que possam custar menos, mantendo os requisitos essenciais.

Também deverá apresentar os custos de:

* Desenvolvimento.
* Implantação.
* Infraestrutura recorrente.
* Manutenção.
* Backups e recuperação.
* Serviços externos.

Apresentar propostas fundamentadas de RPO e RTO para deliberação futura.

8. PENDÊNCIAS QUE PODEM AVANÇAR EM PARALELO

Não suspender o estudo arquitetural por questões que não impeçam seu avanço preliminar.

Manter identificadas:

* D-PD-15 — Política de exportações.
* PDV-03 — Contatos dos responsáveis.
* D-PD-16 — Proteção de dados.
* D-PD-18 — Fontes de dados.
* PS-06 C1 e C2 — Atos de competência e designação.
* PDV-06 — Configurações operacionais.
* Bloco B1 — Decisões funcionais e pedagógicas pendentes.
* H3-06 — Revisão de tom de voz.

Nenhuma dessas decisões deverá ser concluída por inferência técnica.

Preparar análises paralelas quando isso reduzir dependências, preservando a competência da Direção e da Coordenação.

9. ETAPAS DA D-PD-20

Organizar o trabalho em fases verificáveis.

Etapa 1 — Levantamento arquitetural

Inventariar a arquitetura funcional existente, os requisitos aprovados, as integrações, as dependências e os riscos.

Etapa 2 — Alternativas técnicas

Comparar opções de aplicação, banco, autenticação, infraestrutura e segurança.

Etapa 3 — Proposta arquitetural

Apresentar uma arquitetura recomendada, com justificativa e indicação dos elementos ainda condicionados.

Etapa 4 — Dimensionamento

Estimar custos, necessidades operacionais, manutenção, backup e recuperação.

Etapa 5 — Aprovação institucional

Submeter a proposta à Direção e à Lari.

Não avançar automaticamente para implementação.

10. PRIMEIRA ENTREGA

Nesta primeira execução, realizar a Etapa 1 — Levantamento arquitetural.

Produzir:

1. Diagnóstico da arquitetura existente.
2. Inventário dos componentes funcionais e técnicos.
3. Mapa dos módulos e seus relacionamentos.
4. Requisitos não funcionais obrigatórios.
5. Matriz de dependências e riscos.
6. Identificação das decisões que aguardam o Emusys.
7. Proposta objetiva de sequência para as próximas etapas da D-PD-20.

Consultar o código e os documentos existentes apenas para análise.

Não escolher ainda a arquitetura definitiva nesta primeira entrega.

Encerrar após apresentar o relatório executivo e o pacote documental para avaliação institucional.

11. LIMITES DA AUTORIZAÇÃO

Permanecem proibidos:

* Alterações no código.
* Reconstrução de telas.
* Mudanças de permissões.
* Criação de banco físico.
* SQL definitivo.
* Testes com dados reais.
* Chamadas autenticadas à API.
* Contratação de serviços.
* Implantação.
* Homologação.
* Envio de mensagens externas.

Preservar:

* Marco funcional 71796a1.
* As 38 entidades preliminares.
* Matriz das 24 D-PD.
* Governança Oficial v1.1.
* Metodologia Integrada Larmonia.
* B28-S01 e B28-CON como P2.
* Inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12.
* Marcos H1 a H5 não homologados.

⸻

DIRETRIZ FINAL

A D-PD-20 está autorizada para estudo arquitetural.

O objetivo é transformar as regras funcionais, pedagógicas e institucionais já aprovadas em uma proposta técnica viável, sustentável e segura.

Não reiniciar as deliberações anteriores nem criar etapas documentais desnecessárias.

A arquitetura deverá preservar a identidade da Larmonia e tornar possível sua implantação futura com responsabilidade.

A música é o meio. O desenvolvimento humano é o propósito.
