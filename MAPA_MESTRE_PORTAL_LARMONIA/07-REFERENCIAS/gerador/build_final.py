import json, os, shutil
OUT='/home/claude/mapa/out/MAPA_MESTRE_PORTAL_LARMONIA'
D=json.load(open('data.json')); S=json.load(open('stats.json')); IT=json.load(open('itest_result.json'))
M=D['meta']
HDR=f"Data: {M['data']}. Base: `{M['base']}` (ramo `{M['ramo']}`, commit `{M['commit']}`)."
def cell(t): return str(t).replace('|','\\|')
top=', '.join(f"{k} ({v})" for k,v in S['top_inter'][:7])
e6=f"""# MMA-01 · E6 · Relatório de validação

{HDR} Situação: **candidato**, para conferência da Direção. Este relatório não aprova nem homologa nada.

## 1. Cobertura

| Camada pedida | Cobertura | Observação |
| --- | --- | --- |
| 1. Visão geral (Professor, Coordenação, Direção, serviços compartilhados, acesso, serviços e regras, banco, Emusys) | Completa | Diagrama geral e cartões; `02-MAPA-DOCUMENTAL/01-VISAO-GERAL.md` |
| 2. Perfis P-01 a P-19, C-01 a C-14, D-01 a D-04, S-01 a S-10, A01 a A03 | 46 telas da V1.0 com ficha; P-17 sem tela própria (fora da V1.0); A01 a A03 **não localizados** | A ausência de A01 a A03 está sinalizada no mapa e nas fichas S-01 e S-04 |
| 3. Ficha de cada tela (7 partes) | 66 fichas (46 da V1.0, 19 fora, S-11 não inventariada) | Campo sem fonte aparece como "não documentado" |
| 4. Fluxos com raias (12 temas pedidos) | 12 fluxos, {S['passos']} passos, 5 raias | Só passos com fonte; cada passo cita contrato, operação ou documento |
| 5. Matriz de permissões filtrável | {S['perm']} linhas do E5 v1.6; filtros por perfil, núcleo, tela, operação ou contrato, categoria, ação, funcionalidade ou competência; operações filtráveis por vínculo | Ações derivadas do texto das células; a célula original prevalece |
| 6. Arquitetura A+C e Emusys | Completa | Integração mostrada como **não implementada**, somente leitura |
| 7. Estado de desenvolvimento | 5 indicadores separados por tela | Nenhuma tela homologada; nenhuma implementada no servidor (C-14: operação de referência da F1.2 não validada) |
| 8. Plano de implementação | Fases 0 a 5, etapas F1.1 a F1.5, ordem recomendada, VT-01 a VT-20, pendências E8 | Telas das Fases 3 e 4 associadas por derivação do módulo, indicada |
| E4 Matriz de navegação e relações | {S['arestas']} relações ({S['arestas_doc']} documentadas, {S['arestas_cod']} do código), menus, fluxo × tela, tela × contrato × operação | CSV em `04-PERMISSOES` |

## 2. Verificações automáticas de rastreabilidade (no gerador)

| Verificação | Resultado |
| --- | --- |
| Totais de cor recalculados das fontes (E3 v1.2, v1.3, v1.4) iguais ao E9 v1.6 (17, 29, 0, 19) | Conferido |
| 65 telas no inventário E3; 66 no catálogo; 46 da V1.0 | Conferido |
| 23 contratos no CT v1.6 | Conferido |
| Entidades EN-01 a EN-38 lidas em sequência do modelo lógico | Conferido |
| Toda tela citada num fluxo existe no catálogo | Conferido |
| Toda operação ou contrato citado num fluxo existe no inventário ou no CT v1.6 | Conferido |
| Fontes Mermaid dos 12 fluxos compilam (mmdc) | Conferido |
| Nenhum travessão nos arquivos produzidos | Conferido (2 ocorrências nas fontes normalizadas: C-05 no catálogo e o CSS da P-17 no TR01) |
| Código do Portal inalterado (`git status` sem mudanças) | Conferido |
| Amostra de ligações do código conferida linha a linha (D-01 → C-06, C-10 → A-01, C-11 → C-14, S-01 → S-04) | Conferido |

## 3. Testes de interatividade

Executados com Playwright (Chromium) sobre o `index.html`, com o navegador **em modo sem rede**: {S['itest_ok']} de {S['itest_total']} aprovados.

| Teste | Resultado | Detalhe |
| --- | --- | --- |
""" + ''.join(f"| {cell(r['n'])} | {'Aprovado' if r['ok'] else 'Falhou'} | {cell(r['d'])} |\n" for r in IT) + f"""
Também conferido: 22 rotas sem erro; nenhuma requisição externa; largura de 390 px sem rolagem horizontal nas 15 vistas principais; leitura visual de capturas em 1280 px e 390 px.

## 4. Limitações

1. **Navegação das telas C, D e S:** não há documento equivalente ao mapa de rotas do Professor (TR01). As {S['arestas_cod']} ligações vêm dos links do protótipo (arquivo e linha) e indicam navegação existente, não regra funcional. Links do Professor no código não foram reextraídos: vale o TR01.
2. **Códigos de fluxo F01 a F10** do catálogo funcional: sem definição documental localizada. Exibidos como estão, com a ressalva.
3. **Catálogo funcional** (`screen-catalog.json`): descreve o protótipo; alguns textos podem ser anteriores às decisões v1.2 a v1.6. Exibido como "catálogo do protótipo", com a regra de prevalência do CT v1.6 e do E5 v1.6.
4. **E5 v1.6, seções 3 e 4:** conservam textos anteriores sobre o professor especializado e o "atendimento adicional". O Mapa segue a definição final do Nível 3 (E1 v1.6; Documento Mestre v5) e marca a coluna como substituída.
5. **Rótulos de ação na matriz de permissões:** derivados por palavras das células; podem simplificar a regra. A célula original sempre aparece.
6. **Permissões por núcleo:** a matriz não diferencia KIDS, Base Musical e Formação Musical 7+; o filtro de núcleo informa isso e, para o Singular, mostra as linhas do Singular, do Nível 3 e do Conselho.
7. **Fases 3 e 4:** só 8 telas são citadas nominalmente no plano r13; as demais foram associadas pelo módulo (E3 v1.2), com indicação.
8. **F1.5:** nome não documentado; só as divergências atribuídas (DV-02, DV-03, DV-08, DV-13).
9. **A01 a A03:** não localizados. **S-11:** existe no protótipo e não consta no inventário E3.
10. **Condições das telas amarelas:** o E3 v1.4 registra a condição por grupo de telas, não por tela.
11. **Fonte de interface:** a fonte Nunito Sans não é embutida (exigiria arquivo externo); o mapa usa a fonte do sistema como alternativa prevista nos tokens.
12. O mapa é uma **fotografia** do pacote FINAL_CANDIDATO e do commit {M['commit']}. Mudanças posteriores exigem nova geração (`07-REFERENCIAS/gerador`).

## 5. Informações sem evidência suficiente

- Definição dos códigos de fluxo F01 a F10.
- Documento de navegação das telas C, D e S.
- Arquivos A01 a A03.
- Nome da etapa F1.5.
- Local exato da exibição de demandas pendentes de atribuição (D-01 ou D-02): "escolha de referência visual, não regra" (E3 v1.3).
- Autenticação dos webhooks do Emusys e mascaramento no registro de chamadas do fornecedor (E-01, E-02).
- Fase específica de cada tela fora das 8 citadas no plano.

## 6. Respostas do relatório final

| Nº | Pergunta | Resposta |
| --- | --- | --- |
| 1 | Telas mapeadas | {S['telas_total']} telas do catálogo: {S['telas_v1']} da V1.0 com ficha completa (18 P, 14 C, 4 D, 10 S), {S['fora']} fora da V1.0 e a S-11 não inventariada. A01 a A03 não localizados |
| 2 | Funcionalidades identificadas | {S['feat_items']} itens funcionais descritos no catálogo para as 46 telas; {S['ops']} operações de escrita do protótipo ({S['ops_v1']} em telas da V1.0); {S['prop_ativas']} operações propostas vigentes ({S['prop_ret']} retiradas); {S['servicos']} serviços compartilhados sem tela |
| 3 | Fluxos representados | {S['fluxos']} fluxos com raias, {S['passos']} passos |
| 4 | Conexões documentadas | {S['arestas']} relações de navegação ({S['arestas_doc']} documentadas e {S['arestas_cod']} do código); {S['menus']} itens de menu; 32 ligações tela × contrato; 58 tela × operação; 30 tela × operação proposta; 46 permissão × tela; 77 passos de fluxo em telas |
| 5 | Regras e contratos referenciados | {S['contratos']} contratos; {S['perm']} linhas de permissão; {S['ent']} entidades; {S['estados']} objetos com estados (E7A v1.6); {S['vt']} tarefas visuais; {S['pend']} pendências; {S['fontes']} fontes |
| 6 | Áreas mais interligadas | {top} |
| 7 | Funcionalidades que exigem mais atenção | Nível 3 do Singular (C-11, C-14, P-04; B-01); fluxos sensíveis (D-02, C-03, P-06; C-01); Encontros entre núcleos (C-13, P-07; 5 contratos e 4 operações propostas); ESC-42 diverge do modelo aprovado; ESC-05, ESC-08, ESC-15 e ESC-51 com duas implementações; S-01 e S-04 sem A01 a A03; conector Emusys; MISA (P-16; B-02) |
| 8 | Informações sem evidência suficiente | Seção 5 |
| 9 | Como abrir | Extrair o `.zip` e abrir `01-MAPA-INTERATIVO/index.html` com dois cliques, em navegador atual. Funciona sem internet, sem instalação e sem credenciais |
| 10 | Prontidão para acompanhar o Pacote Mestre | Pronto como instrumento complementar de leitura, na condição de candidato. Não substitui nem altera os documentos de origem; depende da conferência e da aprovação da Direção |
"""
open(OUT+'/07-REFERENCIAS/E6_RELATORIO_VALIDACAO.md','w').write(e6)
leia=f"""# Mapa Mestre da Aplicação · Portal Larmonia (MMA-01)

{HDR} Situação: **candidato**, até a aprovação da Direção.

Instrumento visual e didático para entender o Portal: telas, funcionalidades, fluxos, permissões, arquitetura, estado de desenvolvimento e plano. Foi construído só com fontes existentes no Pacote Mestre FINAL_CANDIDATO e no código do ramo `{M['ramo']}`. **Não altera o Portal, não cria regras e não declara a V1.0 operacional.** Em divergência, vale o documento citado.

## Como abrir

1. Extraia o `.zip`.
2. Abra `01-MAPA-INTERATIVO/index.html` com dois cliques (Chrome, Edge, Firefox ou Safari atuais).
3. Não precisa de internet, instalação, serviço externo nem credencial.

No mapa: menu lateral por camada; busca no topo (tela, operação, contrato, fluxo, entidade, permissão, pendência); filtros em Perfis, Permissões, Operações, Contratos, Navegação e Estado; fichas com partes expansíveis; diagramas de fluxo clicáveis; legenda em "Legenda e limites".

## Conteúdo

| Pasta | Entrega | Conteúdo |
| --- | --- | --- |
| `01-MAPA-INTERATIVO` | E1 (MMA-01A) | `index.html` autocontido |
| `02-MAPA-DOCUMENTAL` | E2 (MMA-01B) | Visão geral e fichas de todas as telas, por perfil |
| `03-FLUXOS` | E3 | 12 fluxos com raias: tabela de passos, `FX-nn.svg` e fonte Mermaid `FX-nn.mmd` |
| `04-PERMISSOES` | E4 | Matriz de navegação e relações (`.md` e `.csv`), matriz de permissões, operações |
| `05-ARQUITETURA` | Camada 6 | Arquitetura A+C, Emusys, dados e estados; diagramas `.svg` |
| `06-IMPLEMENTACAO` | E5 | Indicadores por tela, fases, VT-01 a VT-20, pendências |
| `07-REFERENCIAS` | E6 | Relatório de validação, fontes, dados extraídos e gerador |
| `MANIFESTO-SHA256.txt` | E7 | Somas SHA-256 de todos os arquivos (`sha256sum -c MANIFESTO-SHA256.txt`) |

## Números

{S['telas_v1']} telas da V1.0 com ficha (de {S['telas_total']} no catálogo); {S['fluxos']} fluxos com {S['passos']} passos; {S['arestas']} relações de navegação; {S['contratos']} contratos; {S['ops']} operações do protótipo e {S['prop_ativas']} propostas; {S['perm']} linhas de permissão; {S['ent']} entidades; {S['fontes']} fontes. Testes de interatividade: {S['itest_ok']} de {S['itest_total']} aprovados.

## Limites principais

- A V1.0 existe só como protótipo; nenhuma tela está implementada no servidor ou homologada.
- A integração com o Emusys não está implementada.
- As referências A01 a A03 não foram localizadas.
- Navegação das telas C, D e S vem dos links do protótipo, não de documento.
- Lista completa: `07-REFERENCIAS/E6_RELATORIO_VALIDACAO.md`, seção 4.

Sem dados pessoais reais. Sem credenciais. Sem o Ato A-01 reservado.
"""
open(OUT+'/00-LEIA-ME.md','w').write(leia)
os.makedirs(OUT+'/07-REFERENCIAS/dados',exist_ok=True); os.makedirs(OUT+'/07-REFERENCIAS/gerador',exist_ok=True)
shutil.copy('data.json',OUT+'/07-REFERENCIAS/dados/mapa-dados.json')
for f in ['build_data.py','build_docs.py','build_final.py','assemble.py','template.html','export_svg.js','itest.js','load.py']: shutil.copy(f,OUT+'/07-REFERENCIAS/gerador/'+f)
open(OUT+'/07-REFERENCIAS/gerador/LEIA.md','w').write("# Gerador do MMA-01\n\nScripts usados para extrair os dados (`build_data.py`), montar o mapa interativo (`template.html` + `assemble.py`), gerar os documentos (`build_docs.py`, `build_final.py`), exportar os diagramas (`export_svg.js`) e testar a interatividade (`itest.js`). Os caminhos absolutos referem-se ao ambiente onde foram executados; para regenerar, ajuste `REPO`, `PKG` e os caminhos de saída. Os scripts só leem as fontes: não alteram o código do Portal.\n")
print('ok')
