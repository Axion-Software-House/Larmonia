# Relatório executivo · D-PD-20 · Etapa 3 (E8)

Data: 17/11/2026. Para a Direção e a Lari. **Proposta arquitetural; nada aprovado, implementado ou contratado.** A D-PD-20 continua "Em planejamento autorizado". A Etapa 4 não foi iniciada.

## 1. Arquitetura recomendada

**A+C**:

- aplicação com servidor no mesmo projeto do protótipo;
- camada de serviços por módulo, que aplica regras, autorização, auditoria, versões e data do servidor;
- banco relacional gerenciado, acessado só pelo servidor;
- conector Emusys isolado e só de leitura;
- cópias gerenciadas e cópia externa horária (RR-2, candidata).

Componentes de segurança:

- **Autorização em duas camadas:** política central na aplicação (nega por padrão; impedimento prevalece) e banco com privilégio mínimo, versões e auditoria só por inclusão, C2 separado.
- **Autenticação:** AU-1 (própria) como referência preferencial, com segundo fator para a Direção (proposta). AU-2 (gerenciada) como alternativa, condicionada à VJ-14.

## 2. Benefícios

- Preserva telas Stitch, regras de `src/domain` e testes.
- Resolve no desenho os quatro riscos da Etapa 2:
  - auditoria em todas as operações (DV-01);
  - auditoria sem copiar conteúdo C1, C2 ou C3 (DV-02);
  - versão esperada na troca de professor (DV-03);
  - um comando por regra duplicada (DV-04).
- A integração pode mudar depois das respostas do Emusys sem mexer no núcleo pedagógico.
- A infraestrutura fica em R$ 262 a 314 por mês (renovação), dentro da referência de R$ 500, mais R$ 10 a 30 para a RR-2.

## 3. Riscos

| Risco | Tratamento |
| --- | --- |
| 28 regras sem teste | Fase 0: testar antes de migrar |
| Infraestrutura sem validação jurídica | Alternativas condicionadas; nada contratado antes da VJ-07 e da VJ-14 |
| RR-2 não comprovada | Ensaios cronometrados como critério de homologação |
| Respostas do Emusys atrasarem | Simulador baseado na documentação pública; fase 5a em paralelo se as respostas chegarem |
| Gestão de contas sem tela (LF-01) | Decisão da Direção |
| Telas S sem referência visual | Aprovação visual antes da fase 1 e da fase 3 |

## 4. Dependências

D-PD-15; PDV-03; D-PD-16; D-PD-18; D-PD-04, 08, 09 e 19; PS-06 C1 e C2; PDV-06; RPO e RTO; tetos definitivos; respostas do Emusys; VJ-07, VJ-14 e demais validações específicas; confirmações visuais (A01 a A03; S-02, S-03, S-05 a S-10). **Nenhuma resolvida por inferência.**

## 5. Decisões necessárias

| # | Decisão | Documento |
| --- | --- | --- |
| 1 | Avaliar a proposta A+C | E1 |
| 2 | Ratificar em bloco o tratamento técnico de 7 dos 14 casos pendentes; os demais entram em decisões já pendentes (PDV-06, D-PD-15, D-PD-16, PDV-04) | E6 |
| 3 | Gestão do ciclo de vida das contas (LF-01): na D-03 ou como procedimento administrativo | E2 |
| 4 | Confirmar as telas A01 a A03 como referência de S-01 e S-04 | E7 |
| 5 | Linha do tempo: derivada das versões (proposta) ou registro próprio | E3, seção 7 |
| 6 | Segundo fator para a Direção (proposta) | E4 |
| 7 | AU-1 ou AU-2, depois da VJ-14 | E4 |
| 8 | RPO e RTO (RR-2 candidata), depois da Etapa 4 | E5 |

## 6. Impactos no esforço de desenvolvimento

| Fase | Peso relativo [Inferência] | Motivo |
| --- | --- | --- |
| 0 · Preparação | Médio | 28 regras a testar; matriz de testes negativos |
| 1 · Fundações | **Alto** | Identidade, política de acesso com concessões e impedimentos, auditoria, versões, cópias |
| 2 · Pessoas e Jornadas | Médio | Titularidade por período; simulador do conector |
| 3 · Núcleo pedagógico | **Alto** | 21 operações em M3 a M6 |
| 4 · Experiências e governança | Alto | 15 operações em M7 a M10; situações sensíveis; R5 |
| 5a e 5b · Integração e homologação | Médio | Depende do fornecedor; ensaios |

## 7. Pontos a dimensionar financeiramente (Etapa 4)

1. Desenvolvimento por fase (horas por operação, com base nos contratos do E2).
2. Implantação: ambientes, segredos, monitoramento, cópias.
3. Infraestrutura IN-1 × IN-2, inclusive IP fixo, se necessário.
4. Identidade: AU-1 (envio de e-mail, manutenção) × AU-2 (assinatura).
5. Backup e recuperação: RR-1, RR-2 e RR-3, com horas de ensaio.
6. Manutenção técnica mensal no modelo combinado.
7. Serviços externos: monitoramento, armazenamento, envio de e-mail.
8. Riscos de custo: câmbio, consumo excedente, renovação.

## 8. Condições para a Etapa 4

1. Avaliação da Lari e autorização expressa da Direção.
2. Manutenção da A+C como referência, ou indicação de outra.
3. Decisão sobre IN-1 e IN-2 como alternativas a dimensionar (não é escolha).

A VJ-07 e a VJ-14 não impedem o dimensionamento, mas impedem a contratação.

## 9. Critérios de aceite da Etapa 3

| Critério | Resposta |
| --- | --- |
| Respeita as regras aprovadas? | Sim; nenhuma decisão substituída |
| Preserva a integridade da Jornada? | Sim: Jornada como centro; titularidade por período; nada se sobrescreve |
| 62 operações consideradas? | Sim: 42 com contrato (E2), 6 locais, 14 em grupos (E6) |
| Casos pendentes classificados? | Sim, em 4 grupos |
| Segurança fora da interface? | Sim, em duas camadas no servidor |
| Auditoria protege restritos? | Sim, por referência à versão |
| Versionamento preserva autoria? | Sim, autor por versão |
| Integração evolui após o Emusys? | Sim: pontos ajustáveis isolados no conector |
| Responsabilidades claras? | Sim, por camada e por módulo |
| V1.0 sem antecipar posteriores? | Sim; F, A-01, telas T, S-11 e D-05 ficam em C, com os serviços necessários em B |
| Preserva código e telas? | Sim |
| Custos e decisões externas como condicionantes? | Sim |

**Incompatibilidades registradas:**

- LF-01: a gestão de contas não tem tela definida.
- Os eventos de atividade não têm entidade entre as 38 (E3, seção 7).

Nenhum requisito ficou impossível de atender.

## 10. Escopo preservado

- Código só lido (marco `71796a1`, árvore limpa).
- Nenhuma alteração, serviço, login, banco, SQL, permissão, tela, dado real, chamada à API, contratação, implantação, homologação ou envio.
- Mantidos: 38 entidades; matriz das 24 D-PD; Governança v1.1; Requisitos de backend v1.1; MIL; B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; parecer B; H1 a H5 não homologados.
