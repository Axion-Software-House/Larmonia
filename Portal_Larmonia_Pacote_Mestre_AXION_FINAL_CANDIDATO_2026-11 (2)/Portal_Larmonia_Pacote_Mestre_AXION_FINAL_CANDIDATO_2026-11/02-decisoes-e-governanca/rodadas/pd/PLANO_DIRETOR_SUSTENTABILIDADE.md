# Plano Diretor · Sustentabilidade da plataforma

Data: 16/11/2026. **Nenhum custo específico é apresentado.** Não há orçamento nem fonte verificável nesta fase. Os valores devem vir do levantamento da fase 3, com fonte registrada.

**Objetivo.** A plataforma não pode ter manutenção desproporcional à estrutura da Larmonia.

## 1. Componentes de custo e esforço recorrentes

| Componente | O que gera custo ou esforço | Perguntas para o levantamento |
| --- | --- | --- |
| Infraestrutura e hospedagem | Servidor ou plataforma; domínio; certificados | Serviço gerenciado ou administrado pela equipe? Quem aplica atualizações de segurança? |
| Banco de dados | Instância, armazenamento, cópias | Gerenciado ou próprio? Crescimento esperado do volume? |
| Armazenamento | Arquivos (se houver anexos no futuro) | Há previsão de anexos? Hoje não há |
| Backup | Espaço, retenção, testes de restauração | Frequência e retenção exigidas pela política de dados (pendência complementar 6)? |
| Monitoramento | Ferramentas e alertas | Quem recebe e responde aos alertas? |
| Atualizações | Dependências, framework, sistema | Qual frequência de manutenção a equipe consegue sustentar? |
| Segurança | Revisões, correções, eventual avaliação independente | Haverá avaliação de segurança antes da produção? |
| Suporte | Atendimento a professores, Coordenação e Direção | Quem dá o primeiro atendimento? (S-11 e A-01 já existem como telas) |
| Documentação | Guias, decisões, contratos | Quem mantém? A prática da B2 (documento por etapa) é sustentável? |
| Treinamento | Material e sessões por perfil | Quantos usuários? Rotatividade de professores? |
| Dependência tecnológica | Serviços externos (identidade, banco, hospedagem, Emusys) | Os dados podem ser exportados e migrados se um fornecedor mudar? |

## 2. Critérios de sustentabilidade para a escolha de arquitetura

1. **Proporcionalidade:** o custo recorrente total, levantado com fontes, deve ser aprovado pela Direção diante do orçamento da escola.
2. **Capacidade de manutenção:** a solução deve ser mantível pela equipe que a Larmonia efetivamente terá, não por uma equipe hipotética.
3. **Portabilidade:** os dados devem poder ser exportados num formato aberto.
4. **Simplicidade:** menos peças independentes; preferir serviços que reduzam a administração de infraestrutura, desde que não criem dependência excessiva.
5. **Segurança contínua:** atualizações e backups devem ter responsável definido.
6. **Documentação como ativo:** manter a prática de pacotes reconstruíveis e decisões registradas.

## 3. O que já reduz o custo futuro

- **Regras de domínio** separadas da interface e cobertas por testes: reduzem retrabalho.
- **Telas aprovadas e documentadas:** a composição Stitch não precisa ser redesenhada.
- **Requisitos de backend já escritos** (Governança v1.1): reduzem o tempo de análise.
- **Critérios de aceite prontos** (QA do protótipo).

## 4. Decisões financeiras necessárias (sem valores)

- Teto de custo recorrente aceitável.
- Modelo de contratação: desenvolvimento, hospedagem e suporte.
- Investimento em avaliação de segurança e assessoria de proteção de dados.

Ver `PLANO_DIRETOR_DECISOES_DIRECAO.md`, grupo financeiro.
