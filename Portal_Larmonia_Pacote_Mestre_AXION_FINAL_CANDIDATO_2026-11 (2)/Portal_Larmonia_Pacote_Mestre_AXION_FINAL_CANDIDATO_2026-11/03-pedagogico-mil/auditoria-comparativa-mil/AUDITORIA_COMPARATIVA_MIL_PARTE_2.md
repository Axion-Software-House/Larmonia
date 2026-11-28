# Auditoria comparativa · MIL Parte 2 · Estrutura Curricular

Data: 11/11/2026. Base: pacote `…_MIL_Oficial_2026-11.zip` (SHA-256 `e73da161…40ed`), código em `e099e59`.

**Esta é uma análise documental.** Nenhum documento, código ou modelo de nivelamento foi alterado.

## 1. Versões comparadas

| Versão | Data | Origem | Observação |
| --- | --- | --- | --- |
| `MIL_Parte2_Completa (3).docx` | 22/09/2026 | `referencia-oficial-candidata/` | Mais recente das locais |
| Exportação do Google Drive usada pelo Portal | Drive atualizado em 27/08/2026; exportação de 17/09 | `codigo/docs/fontes-drive/mil-parte2.txt` | Fonte do conteúdo pedagógico do código |
| `MIL_Parte2_Completa (1).docx` | 27/07/2026 | `versoes-anteriores/` | Anterior |
| `MIL_Parte2_Completa.docx` | 09/05/2026 | `versoes-anteriores/` | Anterior |
| Capítulos 6-7, 8, 9 (dois arquivos do 9) | 04 a 07/05/2026 | `versoes-anteriores/` | Versões parciais |
| Versão atual no Google Drive | Não acessível | ID `1Q6TgiZRTFl8V02O1i0s4pBh26I7BVHE_` | O conector do Google Drive desta sessão responde "arquivo não encontrado" para esse ID. A busca por conteúdo também não o localiza. **Não comparada** |

**Método:**

- comparação palavra a palavra;
- **inventário de palavras**, para separar diferença de conteúdo de diferença de diagramação;
- leitura das passagens divergentes.

## 2. Correção de um registro da Fase 1

A Fase 1 registrou que a exportação do Drive "difere de todas as versões locais (semelhança 0,600)". **Esse registro está errado e fica corrigido aqui.**

**O que ocorreu:**

- a comparação usada na Fase 1 era por parágrafo;
- a exportação de texto do Drive coloca o conteúdo dos quadros e tabelas (por exemplo, os cartões dos quatro núcleos e dos três níveis do Singular) em posição diferente da do `.docx`;
- isso derrubou a semelhança, sem diferença real de conteúdo.

**Prova:**

- o inventário de palavras da versão `(3)` e o da exportação do Drive são **idênticos**: 6.997 palavras em cada um, sem nenhuma palavra a mais ou a menos;
- a única exceção são as duas linhas de cabeçalho que o código acrescentou (endereço do Drive e data de atualização);
- as frases que aparecem só em uma das versões são as mesmas frases, cortadas em pontos diferentes pelos quadros.

**Consequência:** o conteúdo da Parte 2 usado no código do Portal é **o mesmo** da versão local mais recente, `MIL_Parte2_Completa (3).docx`. A pendência D-4 da Fase 1 deixa de ser uma divergência de conteúdo. Resta apenas confirmar essa versão como oficial.

## 3. O que mudou entre as versões locais

| De → para | Semelhança | Mudança | Classe |
| --- | --- | --- | --- |
| 09/05 → 27/07 | 0,983 | Revisão de redação ("retomantes" → "que estão retornando"; "sobrecarregante" → "sobrecarregado"; "habitar" → "transicionar"); formatação dos quadros; a palavra "dimensão" no 8.3 recebe **marca de destaque** no documento | E1 |
| 27/07 → 27/08 (Drive) = 22/09 (local) | 0,996 | Em 7 trechos, o nivelamento "por dimensão" passa a ser nivelamento por "**campos do desenvolvimento musical**" (6.2, 6.3, 8.3, 8.5, 9.3) | E2 com efeito conceitual (ver seção 5) |

**Origem da mudança:** a marca de destaque em "dimensão" na versão de 27/07, resolvida na versão seguinte com a troca por "campo", indica uma **revisão deliberada**, não um acidente de edição.

## 4. Análise dos 16 temas pedidos

As referências são da versão `(3)`, idêntica à do Drive.

| # | Tema | Regra na Parte 2 | Diferença entre versões | Portal `e099e59` | Avaliação |
| --- | --- | --- | --- | --- | --- |
| 1 | Núcleo Kids | 6 meses a 4 anos; três etapas internas IM1, IM2, IM3; "sem nivelamento formal" (6.2, 7) | Nenhuma | Jornadas registradas como "Iniciação Musical · IM1/IM2/IM3"; fora dos ciclos de mapa | Coerente na regra. **Diferença de nome:** a MIL chama o núcleo de "Núcleo Kids" e as etapas de "Iniciação Musical I, II, III"; o Portal mostra o nome da etapa no lugar do núcleo (E2) |
| 2 | Base Musical | 5 e 6 anos; transição entre musicalização e formação instrumental; nivelamento com os mesmos 5 níveis da Formação (6.2, 8.3) | Nenhuma | Núcleo "Base Musical"; usa a matriz do instrumento com mediação lúdica | Coerente com a Parte 2. **Ver o tema 10:** o documento oficial "Base Musical" não traz 5 níveis |
| 3 | Formação Musical | A partir de 7 anos; casos de 5 ou 6 anos avaliados individualmente; crianças, adolescentes, adultos e terceira idade (6.2, 9.2, 9.4) | Nenhuma | Núcleo "Formação Musical" | Coerente |
| 4 | Núcleo Singular | Sistema de suporte transversal, não ambiente isolado; três níveis; decisão entre professor titular, professor do Singular e coordenação pedagógica, comunicada à família (6.6, 10.3) | Nenhuma | C-11 com níveis "Suporte consultivo", "Adaptação pedagógica integrada", "Atendimento especializado"; decisão conjunta; registro da comunicação à família; Governança v1.1 dá participação plena à Direção | Coerente. Os nomes do Portal são os mesmos do quadro do 6.6. **Ponto de governança:** ver seção 6 |
| 5 | Faixas etárias | IM1 6 meses a 2 anos e 11 meses; IM2 3 anos; IM3 4 anos; Base 5 e 6; Formação 7 ou mais; adolescência 12 a 17; adultos 18 ou mais; terceira idade 60 ou mais (7, 9.4) | Nenhuma | `pedagogy.json` com as mesmas faixas do IM | Coerente |
| 6 | Formatos de atendimento | IM1 turmas de até 4 com cuidador; IM2 e IM3 em dupla, com exceção individual para bateria e casos específicos no IM3; Base e Formação individuais (7.3 a 7.5, 8.5, 9.5) | Nenhuma | Formatos registrados nas ocorrências | Coerente |
| 7 | Transições entre núcleos | Leitura feita "entre professor e coordenação pedagógica", comunicada à família; não é promoção; não segue o calendário (6.5, 7.6, 8.6) | Nenhuma | Não há fluxo de transição entre núcleos | Ausência no Portal (M-04) |
| 8 | Organização curricular | Quatro núcleos e cinco níveis; documentos de níveis por instrumento | Nenhuma | Matrizes por instrumento | Coerente |
| 9 | Modalidades | Instrumentos da Base: violão, ukulele, teclado, piano, bateria, canto, violino. Formação: os mesmos, mais guitarra e baixo (8.5, 9.5) | Nenhuma | Nove matrizes; núcleo e modalidade em campos separados | Coerente |
| 10 | Níveis pedagógicos | Cinco níveis: Iniciante, **Iniciante em consolidação**, Intermediário, **Intermediário em consolidação**, Avançado (6.3) | Nenhuma | Títulos e conteúdos das matrizes; os nomes dos níveis não aparecem | **Divergência de nomes com os documentos oficiais de níveis**, que usam "Iniciante 2" e "Intermediário 2" (ver seção 5.3). Divergência também com o documento "Base Musical", que é uma matriz única, sem 5 níveis |
| 11 | Conteúdos musicais | Não define listas; remete às matrizes | Nenhuma | Dimensão "Conteúdo Musical" das matrizes | Coerente |
| 12 | Conteúdos técnicos | Idem | Nenhuma | Dimensão "Conteúdo Técnico" | Coerente |
| 13 | Campos do desenvolvimento | Teoria, instrumento, leitura musical, percepção rítmica (6.3); expressividade, autonomia no estudo, identidade musical (9.3); coordenação motora, leitura rítmica (8.3) | **Mudança de 27/07 para 27/08**: antes "dimensões" | Não nomeados | Ver seção 5 |
| 14 | MISA | Quatro dimensões do Núcleo Kids: Movimento, Interação, Som, Acolhimento. "Orientam todo o trabalho"; "o que muda entre as etapas é a forma como elas se manifestam conforme a criança avança" (7.2 a 7.5). A sigla "MISA" não aparece na Parte 2 | Nenhuma | Observação da criança marcada com as dimensões MISA (P-16, C-08) | Coerente com a Parte 2, que descreve as dimensões se manifestando na criança. Reavaliação do M-10 em `REAVALIACAO_COHERENCIA_MIL_PORTAL.md` |
| 15 | Nivelamento | Observacional, multidimensional, por consolidação real; sem prazo, cobrança ou comparação; "Nivelar não é classificar o aluno" (6.3) | Só o termo "campo" | Leitura por conteúdo, sem nível geral da pessoa; sem ranking | Coerente |
| 16 | Responsabilidades pedagógicas | Professor lê e nivela; transição feita por professor e coordenação; Singular decidido por titular, Singular e coordenação; família informada sempre que o Singular é acionado (6.5, 10.3, 10.5) | Nenhuma | C-11, C-14, Governança v1.1 | Coerente; ver seção 6 |

## 5. Questão prioritária: campos do desenvolvimento × Conteúdo Musical e Conteúdo Técnico

### 5.1 O que cada documento diz

- **Parte 2** (6.3, 8.3, 9.3): o nivelamento "considera diferentes campos do desenvolvimento musical". O aluno pode ter **níveis diferentes em cada campo** ("Nível 1 em leitura musical e Nível 3 no instrumento").
  - Campos citados: teoria, instrumento, leitura musical, percepção rítmica, expressividade, autonomia no estudo, identidade musical (Formação); coordenação motora e leitura rítmica (Base).
- **Documentos oficiais de níveis** (11 modalidades, 12 arquivos): cada nível tem quatro blocos, **Foco pedagógico, Conteúdos musicais, Conteúdos técnicos e Indicadores de progressão**.
- **Parte 3** (15.2, nas duas linhas): os documentos de níveis apresentam "focos pedagógicos, conteúdos musicais, conteúdos técnicos e indicadores"; a leitura é multidimensional (15.3).
- **Portal**: leitura por conteúdo, organizada nas duas dimensões dos documentos (Conteúdo Musical e Conteúdo Técnico), sem nível geral da pessoa.

### 5.2 Avaliação

Os dois conceitos são **complementares e organizados em planos diferentes**. Não são equivalentes nem incompatíveis.

| Aspecto | Campos do desenvolvimento (Parte 2) | Conteúdo Musical e Técnico (documentos de níveis) |
| --- | --- | --- |
| Pergunta que responde | Em que áreas o professor lê o aluno? | Que conteúdos cada nível reúne? |
| Natureza | Eixos de leitura do aluno | Organização do currículo de cada nível |
| Correspondência | "Instrumento" e "coordenação motora" ficam sobretudo nos Conteúdos técnicos. "Teoria", "leitura musical", "percepção rítmica" e "leitura rítmica" ficam sobretudo nos Conteúdos musicais | |
| Sem correspondência direta | "Expressividade", "autonomia no estudo" e "identidade musical" aparecem espalhadas no Foco e nos Indicadores, não em um bloco próprio | |
| Nível diferente por área | Previsto expressamente | Possível no Portal, porque a leitura é por conteúdo, e não por nível geral |

**Evidência de compatibilidade:** a regra central da Parte 2, de que o aluno pode estar em níveis diferentes conforme a área, é atendida pelo Portal com granularidade **mais fina**: por conteúdo, e não por campo. Nada no Portal contradiz a Parte 2.

**O que fica em aberto:**

- o Portal não nomeia os campos;
- os campos "expressividade", "autonomia" e "identidade" não têm lugar visível como eixo de leitura.

Isso é uma **escolha de apresentação**, não um erro funcional. **Não se recomenda alterar o modelo de nivelamento.**

### 5.3 Nomes dos níveis: divergência documental

| Fonte | Nível 2 | Nível 4 |
| --- | --- | --- |
| Parte 2 (6.3), todas as versões, inclusive a do Drive | Iniciante em consolidação | Intermediário em consolidação |
| Parte 3, `MIL_Parte3_Final_ok.docx` (15.2, 15.7) | Iniciante em Consolidação | Intermediário em Consolidação |
| Parte 3, `MIL PARTE 3.docx` (15.2, 15.7) | **Iniciante 2** | **Intermediário 2** |
| Documentos oficiais de níveis (Baixo, Bateria, Canto Adulto, Canto Infantil, Guitarra, Piano, Teclado, Ukulele, Violino, Violão) | **Iniciante 2** | **Intermediário 2** |
| Portal `e099e59` | Não exibe nomes de nível | Não exibe |

O Registro de Validações declara os documentos de níveis "fechados quanto à estrutura, progressão e conteúdos" e "fonte curricular oficial". **Há, portanto, duas nomenclaturas em documentos institucionais.** É uma divergência terminológica (E2) que pede decisão, porque afeta relatórios e qualquer exibição futura do nível. **Não afeta o Portal atual.**

### 5.4 Base Musical: estrutura do documento oficial

- A **Parte 2** (6.2, 8.3) diz que a Base Musical usa "os mesmos 5 níveis da Formação Musical".
- O documento oficial "Base Musical" é **uma matriz única**: "Base Musical, 5 e 6 anos, modalidade: todos os instrumentos", com foco, conteúdos musicais, conteúdos técnicos e indicadores, **sem divisão em níveis**.
- O Portal segue a Parte 2 e usa a matriz do instrumento com mediação lúdica.

É uma diferença de organização entre dois documentos oficiais (E3 ou E4, conforme a interpretação), registrada para decisão. **Nada foi alterado.**

## 6. Relação com a Governança Oficial v1.1

| Decisão v1.1 | Parte 2 | Avaliação |
| --- | --- | --- |
| Participação plena da Direção no Singular | A decisão de nível do Singular é tomada "entre o professor titular, o professor do Núcleo Singular e a coordenação pedagógica" (10.3) | **Compatível por complementação.** A Parte 2 descreve a decisão pedagógica e não exclui a Direção, mas também não a menciona. Recomenda-se que a Direção registre que sua participação plena não substitui a decisão colaborativa da MIL, como já consta da v1.1 |
| Privacidade dos planejamentos | No Nível 2 do Singular, o professor titular recebe "acompanhamento mais próximo e sistemático no planejamento das aulas" (10.3) | **Ponto para decisão.** A MIL prevê apoio ao planejamento no Nível 2; a v1.1 mantém o planejamento privado no Portal. É compatível se esse apoio acontecer nos registros e encontros do Singular, sem acesso ao planejamento privado. Ver `QUADRO_DECISOES_PARA_DIRECAO.md` |
| Comunicação com famílias | Transições e Singular comunicados pela coordenação pedagógica (6.5, 8.6, 10.3) | Compatível: a v1.1 permite atuação da Direção sem retirar a da coordenação |

## 7. Impacto da escolha da versão no Portal

| Escolha | Efeito no Portal |
| --- | --- |
| Versão `(3)` de 22/09 (= Drive de 27/08) | **Nenhum.** É o conteúdo que o Portal já usa |
| Versão `(1)` de 27/07 ("dimensão") | Nenhum efeito funcional; a terminologia ficaria divergente da fonte do código |
| Versões de maio | Superadas; não recomendadas |

Recomendação em `PROPOSTA_REFERENCIAS_OFICIAIS_LARMONIA.md`.
