# Auditoria comparativa · MIL Parte 1 · Fundamentos

Data: 11/11/2026. Base: pacote `Portal_Larmonia_Completo_Governanca_v1.1_MIL_Oficial_2026-11.zip` (SHA-256 `e73da161…40ed`), código congelado em `e099e59`.

**Esta é uma análise documental.** Nenhum documento original, código ou funcionalidade foi alterado.

## 1. Versões comparadas

| Versão | Data | Pasta no pacote | Observação |
| --- | --- | --- | --- |
| `MIL_Parte1_Final (1).docx` | 27/07/2026 | `referencia-oficial-candidata/` | Versão mais recente |
| `MIL_Parte1_Final.docx` | 11/06/2026 | `versoes-anteriores/` | Gerado por ferramenta automática (metadados "Un-named", 11/06 14:37) |
| `MIL_Parte1_Cap1a5_FINAL.docx` | 04/05/2026 | `versoes-anteriores/` | Primeira versão separada da Parte 1 |
| `MIL_Completa.docx`, `_C2`, `_Revisada` | maio/2026 | `versoes-anteriores/` | Partes 1 e 2 num único arquivo; sem Parte 3 |
| `REFORMULADA_METODOLOGIA.pdf` | 27/03/2026 | `versoes-anteriores/` | Rascunho integral anterior, com as três partes num só PDF |

**Método:**

- extração do texto integral (pandoc para `.docx`, pdftotext para `.pdf`);
- comparação palavra a palavra do texto inteiro;
- leitura das diferenças uma a uma.

**Classificação usada:** E1 editorial · E2 terminológica · E3 complementar · E4 mudança pedagógica · E5 conflito institucional · E6 conteúdo exclusivo. Ela corresponde às letras A a F da seção 4 da solicitação.

## 2. Resultado geral

| Comparação | Semelhança (palavras) | Diferenças encontradas | Natureza |
| --- | --- | --- | --- |
| 11/06 × 27/07 | 0,989 | 105 pontos | Todas E1 (editorial) |
| 04/05 × 11/06 | 0,990 | 9 pontos | E1 e E3 (três acréscimos complementares) |
| Arquivos "MIL_Completa" (maio) | Frases da Parte 1 presentes | Parte 1 + Parte 2, sem Parte 3 | Versões de transição, superadas |
| `REFORMULADA_METODOLOGIA.pdf` (março) | Outra redação | Estrutura e redação anteriores | Rascunho histórico, superado |

**Conclusão:** as três versões em `.docx` da Parte 1 têm **o mesmo conteúdo pedagógico**. Nenhuma diferença altera os fundamentos, os princípios, as tendências de resposta, a ética ou a responsabilidade institucional.

## 3. Verificação dos temas pedidos

Comparação entre as versões de 11/06 e 27/07:

| Tema | Onde está | 11/06 × 27/07 |
| --- | --- | --- |
| Fundamentos da MIL | Cap. 1, 1.4.1 a 1.4.7 | Idênticos, salvo pontuação |
| Sete princípios pedagógicos | Cap. 2, 2.2 | Idênticos, salvo pontuação |
| Desenvolvimento humano | Cap. 1, 1.3 e 1.4.1 | Idêntico |
| Expressão, criatividade e identidade musical | Cap. 1, 1.4.4 e 1.6; Cap. 2 | Idêntico |
| Ética pedagógica | Cap. 2 e 4.8 | Idêntico |
| Responsabilidade institucional | Cap. 1, 1.5 e 1.7 | Idêntico |
| Tendências de resposta (Exploradora, Observadora, Criadora) | Cap. 3, 3.3 a 3.5; 4.4 | Idênticas. A ordem dos quadros é Exploradora, Observadora, Criadora; "não são diagnósticos", "não são permanentes" |
| Integração entre abordagens (Orff, Kodály, Suzuki, Willems, Dalcroze) | Cap. 5 | Idêntica |
| Identidade pedagógica da Larmonia | Cap. 1, 1.6 e 5.5 | Idêntica |

**Observação terminológica:** a Parte 1 não usa a sigla "C.O.E." nem "COE". Fala em "tendências de resposta" e nomeia as tendências na ordem Exploradora, Observadora, Criadora.

A sigla COE aparece apenas na versão alternativa da Parte 3 (`MIL PARTE 3.docx`) e na solicitação da Direção. Ver `AUDITORIA_COMPARATIVA_MIL_PARTE_3.md`, seção 12.5.

## 4. Diferenças relevantes

| Capítulo | Seção | Versão de origem | Mudança | Classe | Consequência pedagógica | Recomendação |
| --- | --- | --- | --- | --- | --- | --- |
| Todos | Texto corrido | 27/07 | Redução dos travessões de 147 para 92 (troca por vírgula, "e", "elas") | E1 | Nenhuma | Aceitar. Corrige o registro da Fase 1, que falava em troca dos travessões: a troca foi **parcial** |
| 2 | 2.4 | 27/07 | "Como ajusta" e "Como integra" → "Como ajustar" e "Como integrar" | E1 | Nenhuma | Aceitar |
| 4 | 4.5 | 27/07 | "mais limpo" → "mais limpa" (concordância) | E1 | Nenhuma | Aceitar |
| 4 | 4.5 | 27/07 | "microações" → "micro ações" | E1 | Nenhuma | **Revisar**: a grafia correta é "microações" |
| 4 | 4.3.3 | 27/07 | A frase "Clareza organiza a compreensão. Direção organiza a ação." passa do corpo do texto para um quadro de destaque | E1 | Nenhuma | Aceitar |
| 1 a 5 | Quadros | 27/07 | Ajustes de formatação de tabelas e destaques | E1 | Nenhuma | Aceitar |
| 1 | 1.4.7 | 11/06 (ausente em 04/05) | Quadro "O tripé como validação da aula" (percebi o aluno? trabalhei algo musical? o aluno vivenciou música?) | E3 | Reforça o tripé como verificação ao fim da aula | Manter |
| 2 | 2.3 | 11/06 | "Os princípios não dizem o que fazer em cada aula. Dizem como pensar." | E3 | Explicita a função dos princípios | Manter |
| 5 | 5.5 | 11/06 | Parágrafo que liga a Parte 1 às abordagens, à leitura do momento e à Parte 3 | E3 | Liga as partes da MIL | Manter |

**Não foram encontradas diferenças das classes E2, E4, E5 ou E6** entre as versões de maio, junho e julho.

## 5. Relação com outras referências

- **Fontes de Verdade da CIM.** O arquivo `01_FONTES_DE_VERDADE.md` está no Google Drive do usuário, foi atualizado em 22/09/2026 e pertence à central de conteúdo (CIM). Ele lista "MIL_Parte1_Final.docx" como documento obrigatório.
  - O nome coincide com o arquivo de 11/06.
  - Pelo nome, não é possível saber se o conteúdo carregado era o de 11/06 ou o de 27/07.
  - Como as duas versões têm o mesmo conteúdo pedagógico, isso não muda a análise.
  - **Esse registro é de uso operacional, não de aprovação institucional.**
- **Registro de Validações da Parte III.** Coloca a "MIL Parte I · Fundamentos" logo abaixo dos Fundamentos da Experiência, em coerência com a hierarquia da Direção.

## 6. Conclusão para a Direção

- A escolha entre 11/06 e 27/07 **não muda a prática pedagógica**. A versão de 27/07 é a mesma de 11/06, com revisão editorial.
- **Pendências editoriais na versão de 27/07, sem efeito pedagógico:**
  - grafia "micro ações";
  - 92 travessões remanescentes, que importam se a Direção aplicar à MIL a regra de não usar travessões.
- **Impacto no Portal:** nenhum. O Portal não reproduz texto da Parte 1, e as regras que derivam dela (sem rótulos, sem comparação, leitura do momento) são iguais nas duas versões.

A recomendação está em `PROPOSTA_REFERENCIAS_OFICIAIS_LARMONIA.md`. Nada foi declarado oficial.
