# Autorização da Direção · D-PD-20, Etapa 5 (cópia literal)

Texto recebido em 17/11/2026, reproduzido sem edição a partir da linha seguinte.

---

# PORTAL LARMONIA
## FASE B2 — PLANO DIRETOR
### D-PD-20 — ETAPA 5 | CONSOLIDAÇÃO INSTITUCIONAL E PREPARAÇÃO PARA IMPLEMENTAÇÃO

**Natureza:** autorização para consolidação arquitetural, deliberações institucionais e preparação da execução técnica.

**Responsável técnico-documental:** Claude  
**Autoridade decisória:** Direção da Escola de Música Larmonia  
**Avaliação institucional:** Lari — Diretora Geral Institucional

---

# 1. AUTORIZAÇÃO DA DIREÇÃO

A Direção autoriza o início da **Etapa 5 da D-PD-20 — Consolidação Institucional e Preparação para Implementação**.

As Etapas 1, 2, 3 e 4 estão documentalmente concluídas e receberam parecer favorável da Lari, com as ressalvas registradas.

A presente autorização estabelece uma mudança de orientação:

**O planejamento arquitetural já produziu informações suficientes para avançarmos. Não queremos iniciar novos ciclos de estudos financeiros que não sejam necessários para a implementação.**

O objetivo agora é consolidar as decisões, resolver pendências institucionais indispensáveis e preparar o desenvolvimento técnico.

Esta autorização não permite, por si só, alterar código, criar banco físico, contratar serviços, utilizar dados reais ou implantar o Portal.

---

# 2. DIRETRIZ FINANCEIRA ATUALIZADA

A Direção esclarece formalmente:

### Desenvolvimento

A Escola de Música Larmonia já possui contrato com os desenvolvedores responsáveis pelo Portal.

Não haverá necessidade de uma nova contratação para o desenvolvimento contemplado nesse contrato.

Portanto:

- Não utilizar a estimativa de R$ 250 mil a R$ 640 mil como investimento adicional previsto da Larmonia.
- Não utilizar a referência de R$ 420 mil como orçamento a ser aprovado.
- Não solicitar novas análises de valor-hora de desenvolvedores.
- Não propor modelos alternativos de contratação de desenvolvimento.
- Não reabrir o dimensionamento financeiro convencional.

As horas estimadas na Etapa 4 poderão ser preservadas apenas como referência técnica de esforço, sem conversão automática em novas despesas.

Não presumir cobertura de serviços extraordinários que não estejam expressamente incluídos no contrato.

### Emusys

A Larmonia já paga uma mensalidade pelo sistema Emusys, que contempla a utilização de sua API.

Portanto:

- Não registrar a utilização da API como nova mensalidade.
- Não prever contratação adicional do Emusys por iniciativa própria.
- Preservar as dúvidas técnicas pendentes sobre identificadores, histórico e sincronização.
- Aguardar as respostas do fornecedor para consolidar a integração.

Eventuais cobranças extraordinárias somente deverão ser consideradas se forem formalmente informadas pelo fornecedor.

### Infraestrutura

A Direção reconhece que o Portal exigirá despesas mensais de infraestrutura.

Essas despesas poderão incluir:

- Hospedagem da aplicação.
- Banco de dados.
- Backups.
- Monitoramento.
- Recursos de segurança.
- Serviços auxiliares necessários.

**A escolha da infraestrutura será realizada posteriormente pela Direção, em conjunto com o desenvolvedor responsável.**

Não exigir neste momento:

- Escolha de VPS.
- Contratação de banco gerenciado.
- Definição de fornecedor.
- Aprovação de teto financeiro definitivo.
- Aprovação de orçamento inicial de desenvolvimento.

Manter os valores anteriores apenas como histórico de referência, não como impedimento ao avanço do projeto.

A ausência de uma escolha de hospedagem não deverá impedir a conclusão da arquitetura lógica e da preparação técnica.

---

# 3. ARQUITETURA A+C

Adotar a arquitetura híbrida **A+C como direção técnica preferencial**, sujeita à consolidação institucional e às dependências ainda abertas.

A proposta compreende:

**Apresentação:** interfaces aprovadas do Stitch, navegação e estados locais permitidos.

**Servidor:** regras de negócio, autenticação, autorização, auditoria, versionamento, concorrência e operações institucionais.

**Persistência:** banco relacional com acesso protegido, integridade referencial e preservação histórica.

**Integração:** conector isolado com o Emusys, inicialmente somente de leitura.

Não escolher fornecedores ou produtos específicos.

Não substituir a arquitetura aprovada visualmente por uma interface anterior.

A arquitetura deverá preservar:

- As Jornadas Musicais.
- A MIL.
- As competências institucionais.
- As regras funcionais do protótipo.
- O sistema visual aprovado no Stitch.
- A segurança dos registros.

---

# 4. DELIBERAÇÕES INSTITUCIONAIS

Nesta etapa, apresentar à Direção as decisões necessárias de forma objetiva e agrupada.

**Não registrar recomendações da Lari como decisões aprovadas sem manifestação expressa da Direção.**

## D1 — Sete casos técnicos

Solicitar ratificação conjunta do tratamento proposto para:

- ESC-12.
- ESC-24.
- ESC-50.
- ESC-20.
- ESC-51.
- ESC-55.
- ESC-59.

Preservar a distinção entre marca de leitura e confirmação formal de recebimento.

## D2 — Gestão de contas

Apresentar:

**LF-01A:** gestão incorporada à D-03.

**LF-01B:** procedimento administrativo seguro, sem nova tela obrigatória na V1.0.

Recomendação institucional: **LF-01B**.

A gestão de contas deverá permitir criação, ativação, bloqueio, encerramento e revogação de sessões, com autoria e rastreabilidade.

Nenhum prestador técnico poderá atribuir competências institucionais por iniciativa própria.

## D3 — Linha do tempo da Jornada

Apresentar a proposta **LT-1 ampliada**.

Preservar os acontecimentos já exibidos na P-13 e avaliar a inclusão de:

- Início e encerramento da Jornada.
- Troca de professor.
- Substituições relevantes.
- Recital efetivamente realizado.
- Participação em Encontros e Sessões Musicais.
- Marcos pedagógicos significativos.

A inclusão dos acontecimentos deverá considerar avaliação pedagógica da Coordenação.

Não exibir situações sensíveis ou informações institucionais restritas.

Não criar entidade adicional sem necessidade comprovada.

## D4 — Telas compartilhadas

Confirmar, mediante verificação das versões finais, as telas A01 a A03 como referência visual de S-01 e S-04.

Solicitar autorização para desenvolver no Stitch as referências ainda pendentes de S-02, S-03 e S-05 a S-10.

Essas telas deverão manter coerência com o sistema visual aprovado.

A aprovação da produção das referências não autoriza automaticamente sua implementação.

## D5 — Autenticação multifator

Solicitar deliberação sobre a exigência de segundo fator para contas com competências da Direção.

Recomendação institucional: aprovar como requisito de segurança.

A escolha do mecanismo técnico poderá ocorrer posteriormente.

---

# 5. DECISÕES QUE PODEM PERMANECER ABERTAS

Não exigir deliberação prematura sobre:

- AU-1 ou AU-2.
- IN-1 ou IN-2.
- Fornecedor de hospedagem.
- Fornecedor de banco de dados.
- Contratação de manutenção.
- Tetos financeiros definitivos.
- Valor definitivo da infraestrutura.

Essas decisões deverão ser tomadas com o desenvolvedor, antes da contratação ou ativação dos serviços correspondentes.

No entanto, os requisitos de segurança, disponibilidade e recuperação deverão permanecer explícitos.

---

# 6. RECUPERAÇÃO E CONTINUIDADE

Preservar RR-2 como objetivo candidato:

- RPO de até 1 hora.
- RTO de até 4 horas.

Apresentar à Direção a possibilidade de aprovar esses parâmetros como **metas de projeto**, não como capacidades já comprovadas.

A confirmação dependerá de:

- Infraestrutura escolhida.
- Procedimentos de backup.
- Restauração testada.
- Ensaios cronometrados.
- Responsabilidades operacionais definidas.

Não declarar metas cumpridas antes de sua verificação.

---

# 7. DEPENDÊNCIAS DO EMUSYS

A Direção informou que aguarda resposta do Emusys.

Não solicitar novo envio automaticamente.

Registrar o estado da comunicação conforme as evidências disponíveis.

Caso o envio ainda não esteja documentado, solicitar somente a confirmação administrativa necessária.

Enquanto aguardamos:

- Preservar o Emusys como fonte administrativa.
- Preservar o Portal como fonte pedagógica.
- Manter identificadores internos estáveis.
- Planejar a sincronização isolada.
- Preservar a operação pedagógica durante indisponibilidade.
- Não presumir capacidades não confirmadas pela API.
- Não utilizar credenciais ou dados reais nesta etapa.

A arquitetura deverá permitir continuidade do desenvolvimento dos módulos independentes da integração.

---

# 8. RETORNO JURÍDICO

A Direção informou que o advogado da escola apresentou manifestação favorável à continuidade do projeto.

Preservar esse registro.

Não solicitar novamente uma consulta jurídica completa sem necessidade identificada.

As questões jurídicas específicas que não possuem resposta documentada deverão continuar assinaladas como pendentes de comprovação quando influenciarem decisões concretas sobre tratamento de dados, fornecedores ou implantação.

Não tratar a manifestação geral como validação automática de todas as VJ.

---

# 9. PENDÊNCIAS FUNCIONAIS E INSTITUCIONAIS

Consolidar um quadro objetivo das decisões ainda abertas:

- D-PD-04.
- D-PD-08.
- D-PD-09.
- D-PD-15.
- D-PD-16.
- D-PD-18.
- D-PD-19.
- PDV-03.
- PDV-04.
- PDV-06.
- PS-06 C1 e C2.
- Canais institucionais da R5.
- Demais dependências já identificadas.

Para cada pendência, informar:

1. O que precisa ser decidido.
2. Quem possui competência.
3. Qual módulo é afetado.
4. Se impede o desenho lógico, a implementação de um módulo, a integração ou a implantação.
5. Qual é a próxima ação objetiva.

**Não transformar toda pendência em impedimento global do projeto.**

Priorizar o que efetivamente bloqueia a implementação de cada componente.

---

# 10. PREPARAÇÃO PARA IMPLEMENTAÇÃO

Produzir um plano técnico progressivo de execução, sem escrever código.

Preservar as fases:

**Fase 0 — Preparação e testes.**

**Fase 1 — Fundações da plataforma.**

**Fase 2 — Pessoas, Jornadas e titularidade.**

**Fase 3 — Núcleo pedagógico.**

**Fase 4 — Experiências e governança.**

**Fase 5 — Integração, ensaios e homologação técnica.**

Para cada fase, apresentar:

- Objetivo.
- Entregas.
- Dependências indispensáveis.
- Critérios de aceite.
- Testes necessários.
- Evidências a produzir.
- Decisões institucionais exigidas.
- Condições para autorização de implementação.

Não iniciar nenhuma fase automaticamente.

---

# 11. PRESERVAÇÃO DO TRABALHO EXISTENTE

Manter:

- Marco funcional `71796a1`.
- As 38 entidades preliminares.
- As 62 operações inventariadas.
- Matriz das 24 D-PD.
- Governança Oficial v1.1.
- Requisitos de backend v1.1.
- MIL.
- Telas Stitch aprovadas.
- B28-S01 e B28-CON em P2.
- Inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12.
- Parecer B da B2.8.
- Marcos H1 a H5 não homologados.

Distinguir claramente requisitos funcionais aprovados de propostas técnicas ainda condicionadas.

---

# 12. ENTREGÁVEIS DA ETAPA 5

Produzir um pacote enxuto e sem redundâncias contendo:

### E1 — Consolidação arquitetural

Registrar a arquitetura A+C, seus componentes, limites e condicionantes.

### E2 — Registro das decisões institucionais

Consolidar exclusivamente as decisões expressamente aprovadas pela Direção nesta etapa.

### E3 — Pendências priorizadas

Organizar as pendências por impacto real no desenvolvimento.

### E4 — Plano progressivo de implementação

Apresentar fases, dependências, critérios de aceite e evidências.

### E5 — Relatório executivo

Responder objetivamente:

1. O que já está definido?
2. O que permanece pendente?
3. O que pode começar a ser desenvolvido?
4. O que precisa ser decidido antes de cada fase?
5. O que ainda depende do Emusys?
6. O que precisa ser definido com o desenvolvedor sobre infraestrutura?
7. Qual é a próxima autorização necessária?

Não produzir novamente um estudo financeiro completo.

---

# 13. LIMITES DA AUTORIZAÇÃO

Permitido:

- Consolidar documentos.
- Preparar deliberações.
- Registrar decisões expressas.
- Organizar requisitos.
- Atualizar matrizes documentais.
- Preparar plano técnico.
- Consultar código em modo de leitura.

Não permitido:

- Modificar código.
- Implementar serviços.
- Criar banco físico.
- Executar migrations.
- Gerar SQL definitivo.
- Alterar telas.
- Utilizar dados reais.
- Conectar à API com credenciais.
- Contratar hospedagem.
- Autorizar despesas.
- Implantar.
- Homologar.
- Enviar comunicações externas.

---

# 14. CONDUÇÃO DA ETAPA

Executar a Etapa 5 com objetividade.

Primeiro, apresentar à Direção as deliberações D1 a D5, além da proposta de metas de recuperação.

Aguardar as manifestações expressas necessárias.

Depois, consolidar os registros e produzir o pacote final.

Não repetir perguntas já respondidas.

Não reabrir decisões aprovadas sem motivo concreto.

Não introduzir novas rodadas de planejamento financeiro.

**Encerrar a Etapa 5 com um plano de implementação pronto para autorização específica, preservadas as dependências de segurança e integração.**

---

# DIRETRIZ FINAL

A Larmonia já possui desenvolvedores contratados e reconhece que terá despesas mensais com a infraestrutura do Portal.

Essas questões não devem impedir o avanço do planejamento técnico.

A prioridade agora é transformar a arquitetura estudada em um plano de execução seguro, progressivo e institucionalmente coerente.

Queremos sair da etapa de planejamento e nos aproximar da implementação, sem comprometer as decisões pedagógicas, a segurança ou a identidade da escola.

**A música é o meio. O desenvolvimento humano é o propósito.**
