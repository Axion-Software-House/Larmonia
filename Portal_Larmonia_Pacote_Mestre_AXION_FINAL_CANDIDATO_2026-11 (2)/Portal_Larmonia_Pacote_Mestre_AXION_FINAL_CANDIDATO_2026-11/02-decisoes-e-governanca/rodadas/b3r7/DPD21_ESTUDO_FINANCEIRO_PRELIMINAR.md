# D-PD-21 · Estudo financeiro preliminar (E2)

Data: 17/11/2026. **Estudo para decisão; não define teto, não escolhe fornecedor, tecnologia ou banco de dados, não contrata.** Os fornecedores citados são referências de preço de mercado, não recomendação de compra. A escolha técnica é objeto da D-PD-20.

## 1. Requisitos considerados (já documentados)

| Tema | Requisito | Fonte |
| --- | --- | --- |
| Usuários | Professor, Coordenação e Direção (público interno) | PDV-07 |
| Autenticação | Individual; várias funções por pessoa; independente do Emusys | RQ-02 a RQ-04 |
| Autorização | No servidor, por função, operação e objeto; categorias DI-08; concessões com vigência | RQ-05 a RQ-10; D-PD-14 |
| Persistência e histórico | Identificadores estáveis; versões; nada se apaga; concorrência | RQ-13, RQ-15, RQ-18 |
| Auditoria | Trilha imutável com data do servidor; leitura registrada | RQ-11, RQ-12, RQ-14, RQ-16 |
| Proteção de dados | Minimização; proteção em trânsito e em repouso; dados de crianças e adolescentes | RQ-17, RQ-19, RQ-21 |
| Backup e recuperação | Cópias protegidas; restauração testada; **objetivos de recuperação a aprovar** | RQ-22 |
| Monitoramento e incidentes | Disponibilidade, erros e segurança; procedimento de incidentes | RQ-23, RQ-24 |
| Ambientes | Testes, homologação e produção separados | `DPD20_PREPARACAO_ARQUITETURA.md` |
| Integração Emusys | Módulo isolado, só leitura, token no servidor | D-PD-22 |
| Fornecedores | Segurança, papéis no tratamento, **localização dos dados**, portabilidade | RQ-26; VJ-07; VJ-14 |

**Hipóteses de dimensionamento (a confirmar pela Direção):** usuários internos na casa das dezenas; registros majoritariamente textuais; **nenhum envio de áudio ou vídeo na V1.0** (não há previsão documentada). Se houver mídia, armazenamento e tráfego mudam de escala. As 38 entidades não foram usadas para dimensionar.

## 2. Evidências de preço (consulta em 17/11/2026)

**Câmbio de referência:** US$ 1 = R$ 5,60 (o dólar fechou a R$ 5,56 em 11/11/2026, segundo a [Brasil 61](https://brasil61.com/n/dolar-fecha-cotado-a-r-5-56-com-mercado-atento-a-inflacao-dos-estados-unidos-bras2617456)). Valores em dólar variam com o câmbio. **Tributos e IOF sobre pagamento internacional não estão incluídos.**

| Fornecedor | Serviço e configuração | Preço | Periodicidade e condições | Limitações | Fonte |
| --- | --- | --- | --- | --- | --- |
| Hostinger | VPS KVM 1 (1 vCPU, 4 GB, 50 GB NVMe) | R$ 29,99/mês promocional; **R$ 59,99/mês na renovação** | Promoção exige 24 meses pagos à vista (R$ 719,76), parcelável em até 12 vezes | Servidor autogerenciado (acesso root); backup automático semanal | [Hostinger](https://www.hostinger.com/br/vps/hospedagem-ubuntu) |
| Hostinger | VPS KVM 2 (2 vCPU, 8 GB, 100 GB NVMe) | R$ 42,99/mês promocional; **R$ 77,99/mês na renovação** | 24 meses à vista (R$ 1.031,76) | Idem | Idem |
| Hostinger | Data center no Brasil | | | A página afirma ter data center brasileiro, sem citar cidade | [Hostinger Brasil](https://www.hostinger.com/vps/servers/brazil) |
| Supabase | Plano Pro (banco gerenciado, autenticação, armazenamento) | US$ 25/mês | Mensal | Inclui 1 instância Micro (1 GB); 8 GB de banco; backups diários guardados por 7 dias; cada projeto adicional consome computação (Micro US$ 10, Small US$ 15) | [Supabase](https://supabase.com/pricing) |
| Supabase | Recuperação a um ponto no tempo (PITR) | US$ 100/mês por 7 dias de retenção | Mensal | Complemento | Idem |
| Supabase | Região São Paulo (`sa-east-1`) | | | Disponível | [Regiões Supabase](https://supabase.com/docs/guides/platform/regions) |
| Vercel | Plano Pro (hospedagem da aplicação) | US$ 20/mês, com 1 assento e US$ 20 de crédito de uso | Mensal; assento adicional US$ 20 | Uso acima do crédito é cobrado; região de execução no Brasil **não verificada** | [Vercel](https://vercel.com/docs/plans/pro-plan) |
| Sentry | Monitoramento de erros | Developer gratuito (1 usuário, 5 mil erros); Team US$ 29/mês (US$ 26 no anual) | Mensal ou anual | | [Sentry](https://sentry.io/pricing/) |
| UptimeRobot | Monitoramento de disponibilidade | Gratuito (50 monitores, a cada 5 min); Solo a partir de € 9 a € 10/mês | Mensal ou anual | Uso comercial do plano gratuito **não confirmado** | [UptimeRobot](https://uptimerobot.com/pricing) |
| Backblaze B2 | Cópia externa de backup | US$ 6,95 por TB/mês; primeiros 10 GB gratuitos | Por uso | Fonte secundária (artigo de 12/10/2026) | [Upstash](https://upstash.com/blog/backblaze-b2-pricing-explained-2026) |
| Mercado | Hora de desenvolvedor autônomo | Pleno R$ 80 a 160/h; sênior R$ 130 a 260/h | | **Faixa de mercado, não cotação** | [Agilize](https://artigos.agilize.com.br/salario-dev-freelance-2026/) |

Domínio: considerado subdomínio de domínio já existente da escola, **sem custo adicional (hipótese a confirmar)**. Certificados TLS gratuitos estão incluídos nas plataformas consultadas.

## 3. Cenários

### Cenário A · Essencial (servidor próprio autogerenciado)

| Componente | Configuração de referência | Mensal |
| --- | --- | --- |
| Aplicação, banco e autenticação (produção) | VPS KVM 2; banco e biblioteca de autenticação instalados no servidor | R$ 42,99 (promoção) / R$ 77,99 (renovação) |
| Testes e homologação | VPS KVM 1 separado | R$ 29,99 / R$ 59,99 |
| Backup | Semanal do fornecedor + cópias diárias próprias para armazenamento externo | R$ 0 a 6 |
| Monitoramento | Planos gratuitos | R$ 0 |
| **Infraestrutura** | | **R$ 73 (promoção) / R$ 138 (renovação)** |

Pagamento antecipado de 24 meses: **R$ 1.751,52**.

### Cenário B · Equilibrado (serviços gerenciados, banco em São Paulo)

| Componente | Configuração de referência | Mensal |
| --- | --- | --- |
| Banco, autenticação e backups (produção) | Plano gerenciado, região São Paulo, backups diários (7 dias) | US$ 25 |
| Homologação | Segundo projeto gerenciado | US$ 10 |
| Aplicação | Plataforma gerenciada | US$ 20 |
| Cópia externa de backup | Armazenamento de objetos | até US$ 1 |
| Monitoramento | Planos gratuitos | US$ 0 |
| **Infraestrutura** | | **US$ 56 ≈ R$ 314** |

**Variante B-H:** aplicação no VPS KVM 1 da Hostinger, já usada pela escola, com banco gerenciado: **≈ R$ 232 (promoção) / R$ 262 (renovação)**. Exige manutenção do servidor da aplicação.

### Cenário C · Ampliado (recuperação a um ponto no tempo e monitoramento pago)

| Componente | Configuração de referência | Mensal |
| --- | --- | --- |
| Banco gerenciado com instância maior | Pro + Small | US$ 30 |
| Recuperação a um ponto no tempo (7 dias) | Complemento | US$ 100 |
| Homologação | Segundo projeto | US$ 10 |
| Aplicação | Plataforma gerenciada com 2 assentos | US$ 40 |
| Monitoramento de erros | Plano pago | US$ 29 |
| Cópia externa de backup | | até US$ 1 |
| **Infraestrutura** | | **US$ 210 ≈ R$ 1.176** |

Não foi incluído plano corporativo (por exemplo, US$ 599/mês do Supabase Team): não há justificativa técnica no porte atual.

## 4. Custos profissionais (estimativas, não cotações)

| Item | A | B | C |
| --- | --- | --- | --- |
| Implantação da infraestrutura (horas, uma vez) | 30 a 50 h | 15 a 25 h | 20 a 35 h |
| Implantação em R$ (R$ 80 a 260/h) | R$ 2.400 a 13.000 | R$ 1.200 a 6.500 | R$ 1.600 a 9.100 |
| Manutenção técnica mensal (horas) | 8 a 12 h | 4 a 6 h | 4 a 6 h |
| Manutenção mensal em R$ | R$ 640 a 3.120 | R$ 320 a 1.560 | R$ 320 a 1.560 |

**Por que A exige mais horas:** atualizações do sistema operacional e do banco, cópias, testes de restauração e segurança do servidor ficam com o responsável técnico. Em B e C, o fornecedor assume parte disso.

**Desenvolvimento da plataforma: não estimado.** É o maior custo inicial, mas depende do escopo técnico da D-PD-20. Qualquer número agora seria especulativo.

## 5. Comparação

Valor de referência para comparar: 10 h (A) ou 5 h (B e C) de manutenção a R$ 120/h; infraestrutura em preço de renovação.

| Critério | A · Essencial | B · Equilibrado | C · Ampliado |
| --- | --- | --- | --- |
| Custo inicial (sem desenvolvimento) | R$ 1.751,52 adiantados + implantação | Implantação | Implantação |
| Infraestrutura mensal | R$ 73 a 138 | ≈ R$ 314 | ≈ R$ 1.176 |
| **Total mensal de referência** | **≈ R$ 1.338** | **≈ R$ 914** | **≈ R$ 1.776** |
| **Total anual de referência** | **≈ R$ 16.056** | **≈ R$ 10.963** | **≈ R$ 21.312** |
| Perda máxima de dados (RPO) | Depende das cópias próprias (diárias, se configuradas) | Até 24 h | Minutos |
| Dados no Brasil | Data center brasileiro declarado; cidade não informada | Banco em São Paulo; região da aplicação não verificada | Igual a B |
| Câmbio | Em reais | Em dólar | Em dólar |
| Riscos | Segurança e cópias dependem de uma pessoa; reajuste de 80 a 100% após a promoção | Variação cambial; dependência de fornecedores externos | Custo alto para o porte |
| Dependências | VJ-14; pessoa técnica disponível | VJ-07, VJ-14 (fornecedores no exterior) | Igual a B |
| Vantagens | Menor infraestrutura; fornecedor conhecido | Menor custo total; backups e autenticação gerenciados; menos dependência de pessoas | Maior proteção contra perda de dados |
| Sustentabilidade | Baixa sem responsável técnico estável | Boa | Boa, se o orçamento comportar |
| Requisitos | Todos atendíveis, com mais trabalho e risco operacional | Todos atendíveis | Todos atendíveis, com folga |

## 6. Modelos de contratação

| Critério | 1 · Responsável interno | 2 · Prestador externo | 3 · Combinado |
| --- | --- | --- | --- |
| Infraestrutura, atualizações, segurança, monitoramento, cópias | Pessoa da escola | Prestador | Prestador executa; escola é titular das contas e aprova |
| Incidentes | Depende da disponibilidade da pessoa | Conforme contrato (prazo de atendimento) | Contrato + responsável interno que aciona e decide |
| Continuidade | Risco alto: a escola não tem equipe técnica permanente | Risco de dependência do prestador | Menor: contas, credenciais e documentação ficam com a escola |
| Custos recorrentes | Salário ou parte do tempo de alguém | Valor mensal contratado | Valor contratado + tempo interno reduzido |
| Documentação | Tende a ficar na cabeça da pessoa | Exigível em contrato | Exigida em contrato e guardada pela escola |

## 7. Recomendação

**Cenário B, com o modelo 3 (combinado).**

- Tem o menor custo total de referência, porque reduz horas de manutenção.
- Backups, autenticação e atualizações do banco ficam com o fornecedor, sem depender de uma pessoa específica.
- O banco fica em São Paulo.
- A escola mantém a titularidade das contas, das credenciais e da documentação; o prestador executa e responde por contrato.

**Quando escolher C:** se a Direção fixar que a perda máxima aceitável de dados é menor que 24 horas (objetivo de recuperação do RQ-22, ainda não aprovado).

**Quando considerar A ou B-H:** se o orçamento mensal de infraestrutura precisar ficar abaixo de R$ 300 e houver responsável técnico estável.

## 8. Decisões solicitadas à Direção

1. **Teto mensal de infraestrutura.** Faixas de referência: até R$ 150 (A), até R$ 350 (B) ou até R$ 1.200 (C).
2. **Teto mensal de manutenção técnica profissional.**
3. **Teto de investimento inicial**, separando implantação de infraestrutura e desenvolvimento.
4. **Modelo de contratação** (1, 2 ou 3).
5. **Perda máxima aceitável de dados** (24 horas ou menos), que decide entre B e C.
6. **Confirmação das hipóteses** do item 1 (porte e ausência de mídia na V1.0).

Antes de contratar qualquer fornecedor, serão necessárias a VJ-07 e a VJ-14 (ver E5).
