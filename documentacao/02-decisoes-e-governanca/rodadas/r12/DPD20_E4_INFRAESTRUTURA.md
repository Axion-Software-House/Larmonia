# D-PD-20 · Etapa 4 · Infraestrutura e hospedagem: IN-1 × IN-2 (E2)

Data: 17/11/2026. **Nenhum fornecedor escolhido ou contratado.** Os fornecedores citados são referências de preço públicas, não recomendação de compra. Contratação depende da VJ-07 e da VJ-14.

## 1. Premissas de preço

| Item | Valor | Fonte e data |
| --- | --- | --- |
| Câmbio | US$ 1 = R$ 5,60 | Fechamento de R$ 5,56 em 11/11/2026 ([Brasil 61](https://brasil61.com/n/dolar-fecha-cotado-a-r-5-56-com-mercado-atento-a-inflacao-dos-estados-unidos-bras2617456)), arredondado para cima |
| IOF em pagamento internacional com cartão | 3,5% | [ARQ](https://arqfinance.com/articles/iof-cartao-de-credito-hoje), atualizado em 12/11/2026. Fonte secundária; confirmar com o banco |
| Fator aplicado a serviços em dólar | 5,60 × 1,035 = **5,796** | Não inclui variação cambial futura |
| Preços em reais (Hostinger) | Valor de **renovação**, nunca o promocional | [Hostinger](https://www.hostinger.com/br/vps/hospedagem-ubuntu), consulta em 17/11/2026 |
| Outros tributos | Não incluídos (por exemplo, retenções na contratação de pessoa jurídica) | Verificar com a contabilidade |

## 2. Composição

| Componente | IN-1 · Gerenciada | IN-2 · VPS + banco gerenciado |
| --- | --- | --- |
| Aplicação | Plataforma gerenciada (referência: Vercel Pro, US$ 20/mês com 1 assento e US$ 20 de crédito de uso) ([Vercel](https://vercel.com/docs/plans/pro-plan)) | VPS com 1 vCPU, 4 GB e 50 GB (referência: Hostinger KVM 1, **R$ 59,99/mês na renovação**; R$ 29,99 é preço promocional com 24 meses à vista) |
| Banco de produção | Banco relacional gerenciado em São Paulo (referência: Supabase Pro, US$ 25/mês, com cópias diárias por 7 dias e autenticação incluída) ([Supabase](https://supabase.com/pricing)) | Igual |
| Banco de homologação | Segundo projeto (US$ 10/mês de computação) | Igual |
| Cópia externa | Armazenamento de objetos (referência: Backblaze B2, US$ 6,95 por TB/mês; 10 GB gratuitos) | Igual |
| Conector Emusys | Na plataforma; IP compartilhado. IP fixo, se necessário: US$ 100/mês por projeto | Na VPS, com IP próprio (típico; a confirmar) |
| Monitoramento | Planos gratuitos para começar (Sentry Developer; UptimeRobot gratuito, uso comercial não confirmado) | Igual |

**Especificações mínimas [Inferência]:** dezenas de usuários internos e banco pequeno (somente texto). Uma VPS de 1 vCPU e 4 GB ou a plataforma gerenciada no nível de entrada atendem à V1.0. A instância de banco de entrada (1 GB) deve ser revista com medições na homologação.

## 3. Custos

| Item | IN-1 | IN-2 |
| --- | --- | --- |
| Custo inicial de infraestrutura | Nenhum obrigatório | Nenhum obrigatório. O pagamento antecipado de 24 meses da VPS (R$ 719,76) reduz o custo só nos 2 primeiros anos |
| Mensal (renovação, com IOF) | ≈ **R$ 325** (US$ 56) | ≈ **R$ 263** (R$ 59,99 + US$ 35) |
| Anual | ≈ R$ 3.900 | ≈ R$ 3.156 |
| Em relação à referência de R$ 500 | Dentro | Dentro |
| Consumo excedente | Uso acima do crédito da plataforma; armazenamento e tráfego do banco acima do plano | Armazenamento e tráfego do banco acima do plano |
| Acréscimos condicionais | IP fixo: ≈ R$ 580/mês, **acima da referência**; só se o limite do Emusys for por IP | Nenhum para IP |
| Itens incluídos | Certificados, publicação, escala da aplicação | Certificados com configuração; publicação a configurar |

O cenário com recuperação a um ponto no tempo (RR-3) e o monitoramento pago estão no E4 e no E6.

## 4. Operação e riscos

| Aspecto | IN-1 | IN-2 |
| --- | --- | --- |
| Monitoramento | Painéis da plataforma + externo | Externo + do servidor (disco, memória, atualizações) |
| Segurança | Atualizações da plataforma a cargo do fornecedor | Atualizações do sistema e do proxy a cargo do prestador |
| Cópias | Gerenciadas + RR escolhida | Iguais |
| Manutenção | Baixa | Média (+1 a 2 h/mês estimadas) |
| Responsabilidades | Fornecedor: execução. Prestador: aplicação, configuração. Escola: contas e decisões | Prestador: servidor, aplicação. Fornecedor: banco. Escola: contas e decisões |
| Indisponibilidade | Depende de dois fornecedores | Depende de dois fornecedores e da manutenção da VPS |
| Dependência de fornecedores | Maior | Menor |
| Portabilidade | Média | Boa |
| Localização | Banco em São Paulo; região de execução da aplicação a verificar | Banco em São Paulo; VPS em data center brasileiro declarado, sem cidade informada |

## 5. Leitura

[Inferência] As duas cabem na referência de R$ 500.

- **IN-2** é mais barata, já tem IP próprio para o Emusys e é mais portável, mas exige mais manutenção.
- **IN-1** reduz manutenção, mas pode precisar de IP fixo, o que a levaria para ≈ R$ 905/mês.

**Até a resposta do Emusys à pergunta 12, a IN-2 tem menor risco de custo.**
