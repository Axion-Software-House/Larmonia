# MMA-01B · Gera o mapa documental (Markdown), as matrizes CSV, as fontes Mermaid e o relatório de validação.
import json, re, csv, os, collections
D = json.load(open('/home/claude/mapa/gen/data.json', encoding='utf-8'))
OUT = '/home/claude/mapa/out/MAPA_MESTRE_PORTAL_LARMONIA'
IT = json.load(open('/home/claude/mapa/gen/itest_result.json', encoding='utf-8'))
SCR = {s['id']: s for s in D['telas']}; OPS = {o['id']: o for o in D['ops']}; PROP = {o['id']: o for o in D['ops_propostas']}; CT = {c['id']: c for c in D['contratos']}
COR = {'VERDE': 'Verde', 'AMARELO': 'Amarelo', 'FORA': 'Fora da V1.0', 'NAO_INVENTARIADA': 'Não inventariada'}
V1 = [s for s in D['telas'] if s['v1']]
def cell(t): return str(t or '').replace('|', '\\|').replace('\n', ' ').replace('**', '')
def tbl(h, rows): return '| ' + ' | '.join(h) + ' |\n| ' + ' | '.join('---' for _ in h) + ' |\n' + ''.join('| ' + ' | '.join(cell(c) for c in r) + ' |\n' for r in rows)
def w(path, txt):
    p = OUT + '/' + path; os.makedirs(os.path.dirname(p), exist_ok=True)
    assert '\u2014' not in txt, path
    open(p, 'w', encoding='utf-8').write(txt.rstrip() + '\n')
HDR = f"Data: {D['meta']['data']}. Base: `{D['meta']['base']}` (ramo `{D['meta']['ramo']}`, commit `{D['meta']['commit']}`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.\n"

# ---------------------------------------------------------------- estatísticas
feat_items = sum(len([x for x in re.split(r';\s*', s['funcionalidades']) if x.strip()]) for s in V1)
ops_v1 = [o for o in D['ops'] if any(SCR.get(t, {}).get('v1') for t in o['telas'])]
prop_ativas = [o for o in D['ops_propostas'] if not o['retirada']]
deg = collections.Counter()
for e in D['arestas']: deg[e['origem']] += 1; deg[e['destino']] += 1
inter = collections.Counter()
for s in V1:
    inter[s['id']] = deg[s['id']] + len(s['contratos']) + len(s['ops']) + len(s['ops_propostas']) + sum(1 for p in D['permissoes'] if s['id'] in p['telas']) + sum(1 for f in D['fluxos'] for p in f['passos'] if p['tela'] == s['id'])
top_inter = inter.most_common(10)
refs = set()
for f in D['fluxos']:
    for p in f['passos']: refs |= set(re.findall(r'(ESC-\d+|CT-\d+|PROC-01|INT-01)', p['ref']))
STATS = {
 'telas_v1': len(V1), 'telas_total': len(D['telas']), 'fora': sum(1 for s in D['telas'] if s['cor'] == 'FORA'), 'nao_inv': sum(1 for s in D['telas'] if s['cor'] == 'NAO_INVENTARIADA'),
 'feat_items': feat_items, 'ops': len(D['ops']), 'ops_v1': len(ops_v1), 'prop_ativas': len(prop_ativas), 'prop_ret': sum(1 for o in D['ops_propostas'] if o['retirada']),
 'contratos': len(D['contratos']), 'fluxos': len(D['fluxos']), 'passos': sum(len(f['passos']) for f in D['fluxos']),
 'arestas': len(D['arestas']), 'arestas_doc': sum(1 for e in D['arestas'] if e['tipo'] == 'documentada'), 'arestas_cod': sum(1 for e in D['arestas'] if e['tipo'] == 'codigo'),
 'perm': len(D['permissoes']), 'ent': len(D['entidades']), 'vt': len(D['vt']), 'pend': len(D['pendencias']), 'fontes': len(D['fontes']),
 'servicos': len(D['servicos']), 'menus': sum(len(v) for v in D['menus'].values()), 'itest_ok': sum(1 for r in IT if r['ok']), 'itest_total': len(IT), 'top_inter': top_inter,
 'estados': len(D['estados'])}
json.dump(STATS, open('/home/claude/mapa/gen/stats.json', 'w'), ensure_ascii=False, indent=1, default=str)

# ---------------------------------------------------------------- 02 · mapa documental
def ficha(s):
    ops = [OPS[o] for o in s['ops']]; cts = [CT[c] for c in s['contratos']]
    entr = [e for e in D['arestas'] if e['destino'] == s['id']]; said = [e for e in D['arestas'] if e['origem'] == s['id']]
    flows = [f for f in D['fluxos'] if any(p['tela'] == s['id'] for p in f['passos'])]
    vts = [v for v in D['vt'] if v['id'] in s['vt']]
    ents = sorted(set(re.findall(r'EN-\d{2}', ' '.join([o['dados'] for o in ops] + [c['dados'] for c in cts]))))
    L = lambda items, empty='Não documentado nas fontes desta tela.': ''.join(f'- {cell(i)}\n' for i in items) if items else f'- {empty}\n'
    st = s['status']
    o = [f"### {s['id']} · {s['titulo']}\n",
         f"**Cor documental:** {COR[s['cor']]}. **Finalidade:** {s['finalidade']}\n",
         tbl(['Documentado', 'Prototipado', 'Implementado no servidor', 'Testado', 'Homologado'], [[st['documentado'], st['prototipado'], st['servidor'], st['testado'], st['homologado']]]),
         '\n**1. Identificação**\n\n' + tbl(['Campo', 'Valor'], [['Perfil', s['perfil']], ['Módulo', s['modulo_catalogo'] + (' · ' + s['modulo_e3'] if s['modulo_e3'] else '')], ['Rota no protótipo', s['rota_completa'] or 'Não documentada'], ['Classe', s['classe']], ['Condição (amarelas)', s['condicao'] or 'Não se aplica'], ['Referência visual', s['visual']], ['Código de fluxo do catálogo', s['codigo_fluxo_catalogo'] + ' (sem definição documental localizada)']] + ([['Código da tela', s['transferencia']['codigo']]] if s['transferencia'] else [])),
         '\n**2. Funcionalidades, ações, estados e validações**\n\n', f"Funcionalidades (catálogo do protótipo): {s['funcionalidades']}\n\nRegras exibidas no catálogo: {s['regras']}\n\n",
         'Ações (operações do protótipo):\n\n' + L([f"{o_['id']}: {o_['acao']} ({o_['situacao']})" for o_ in ops], 'Sem operação de escrita registrada (E3 v1.2).'),
         ('\nAções propostas nos contratos:\n\n' + L([f"{p}: {', '.join(PROP[p]['contratos'])}" for p in s['ops_propostas']]) if s['ops_propostas'] else ''),
         '\nEstados:\n\n' + L([f"{c['id']}: {c['est']}" for c in cts if c['est']], 'Estados não documentados nos contratos desta tela.'),
         '\nValidações:\n\n' + L([f"{o_['id']}: {o_['validacao']}" for o_ in ops] + [f"{c['id']}: {c['valid']}" for c in cts]),
         '\n**3. Navegação**\n\n' + (f"Entrada principal (TR01): {s['transferencia']['entrada']}. Saídas principais (TR01): {s['transferencia']['saidas']}.\n\n" if s['transferencia'] else '') +
         'Entradas: ' + (', '.join(f"{e['origem']} ({'TR01' if e['tipo'] == 'documentada' else e['fontes'][0]})" for e in entr) or 'nenhuma além do menu') + '.\n\n' +
         'Saídas: ' + (', '.join(f"{e['destino']} ({'TR01' if e['tipo'] == 'documentada' else e['fontes'][0]})" for e in said) or 'nenhuma documentada') + '.\n\n' +
         ('Fluxos: ' + ', '.join(f"{f['id']} {f['nome']}" for f in flows) + '.\n' if flows else ''),
         '\n**4. Governança**\n\n' + tbl(['Aspecto', 'Conteúdo documentado'], [
            ['Visualiza', '; '.join(f"{c['id']}: {c['cons']}" for c in cts if c['cons']) or 'Não documentado nos contratos desta tela'],
            ['Executa', '; '.join([f"{o_['id']}: {o_['ator']} ({o_['competencia']})" for o_ in ops] + [f"{c['id']}: {c['ini']}" for c in cts if c['ini']]) or 'Não documentado'],
            ['Aprova ou decide', '; '.join(f"{o_['id']}: {o_['ator']}" for o_ in ops if re.search(r'aprovar|validar|decidir|autoriz', o_['acao'], re.I)) or 'Sem operação de aprovação'],
            ['Altera depois', '; '.join(f"{c['id']}: {c['alt']}" for c in cts if c['alt']) or 'Não documentado'],
            ['Encerra', '; '.join(f"{o_['id']}: {o_['ator']}" for o_ in ops if re.search(r'encerr|conclu|cancel', o_['acao'], re.I)) or 'Sem operação de encerramento'],
            ['Restrições', '; '.join([f"{c['id']} (protegido): {c['prot']}" for c in cts if c['prot']] + [f"{c['id']} (proibido): {c['proib']}" for c in cts if c['proib']]) or 'Não documentadas nos contratos desta tela']]),
         '\n**5. Dados e entidades:** ' + (', '.join(f"{e} {next((x['nome'] for x in D['entidades'] if x['id'] == e), 'não identificada')}" for e in ents) or 'nenhuma entidade citada nas operações e contratos') + '.\n',
         '\n**6. Implementação**\n\n' + tbl(['Item', 'Situação'], [['Protótipo', s['impl_e3'] or st['prototipado']], ['Servidor', st['servidor']], ['Fase prevista', s['fase']], ['Testes do protótipo', '; '.join(s['testes_prototipo']) or 'Sem teste registrado'],
            ['Pendências', '; '.join(f"{p['texto']} ({p['src']})" for p in s['pendencias']) or 'Nenhuma pendência documental registrada'], ['Tarefas visuais', '; '.join(f"{v['id']}: {v['tarefa']}" for v in vts) or 'Nenhuma'],
            ['Aceite', '; '.join(f"{c['id']}: {c['aceite']}" for c in cts if c['aceite']) or 'Critérios gerais do CA v1.6 e matriz negativa da Fase 0']]),
         '\n**7. Referências:** contratos ' + (', '.join(s['contratos']) or 'nenhum') + '; fontes ' + ', '.join(s['src']) + '.\n\n---\n']
    return ''.join(o)

grp_files = [('Professor', '02-TELAS-PROFESSOR.md'), ('Coordenação', '03-TELAS-COORDENACAO.md'), ('Direção', '04-TELAS-DIRECAO.md'), ('Compartilhada', '05-TELAS-COMPARTILHADAS.md'), ('Fora da V1.0', '06-TELAS-FORA-DA-V1.md')]
for g, fn in grp_files:
    ls = [s for s in D['telas'] if s['grupo'] == g]
    intro = f"# MMA-01B · Fichas das telas · {g}\n\n{HDR}\n{len(ls)} tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.\n\n"
    if g == 'Compartilhada': intro += "**Referências A01 a A03:** arquivos não localizados no pacote nem nas fontes desta consolidação (VT-09). Não declarar recuperado o que não estiver presente.\n\n"
    if g == 'Fora da V1.0': intro += "Telas fora da V1.0 (classe C, posterior) e a S-11, que existe no protótipo e não consta no inventário E3. Não fazem parte da V1.0.\n\n"
    w('02-MAPA-DOCUMENTAL/' + fn, intro + '\n'.join(ficha(s) for s in ls))

by = lambda g, c: sum(1 for s in V1 if s['grupo'] == g and s['cor'] == c)
visao = f"""# MMA-01B · Mapa documental · Visão geral

{HDR}
## 1. Estado real

A V1.0 existe só como protótipo no navegador. Nenhuma funcionalidade da V1.0 está implementada operacionalmente. A F1.2 está entregue e tecnicamente pendente de validação da AXION; a F1.3 não está autorizada; a homologação não foi declarada (Documento Mestre v5, seção 3).

## 2. Áreas

{tbl(['Área', 'Telas da V1.0', 'Verdes', 'Amarelas', 'Arquivo'], [
 ['Professor', 'P-01 a P-16, P-18, P-19 (18 telas; P-17 sem tela própria, fora da V1.0)', by('Professor', 'VERDE'), by('Professor', 'AMARELO'), '02-TELAS-PROFESSOR.md'],
 ['Coordenação', 'C-01 a C-14', by('Coordenação', 'VERDE'), by('Coordenação', 'AMARELO'), '03-TELAS-COORDENACAO.md'],
 ['Direção', 'D-01 a D-04 (D-05 fora da V1.0)', by('Direção', 'VERDE'), by('Direção', 'AMARELO'), '04-TELAS-DIRECAO.md'],
 ['Compartilhadas', 'S-01 a S-10', by('Compartilhada', 'VERDE'), by('Compartilhada', 'AMARELO'), '05-TELAS-COMPARTILHADAS.md'],
 ['Fora da V1.0', '19 telas fora e a S-11 não inventariada', 'Não se aplica', 'Não se aplica', '06-TELAS-FORA-DA-V1.md']])}
Totais documentais (E9 v1.6, conferidos): 17 verdes, 29 amarelas, 0 vermelhas, 19 fora da V1.0. Cor = completude documental, não implementação.

## 3. Acesso

S-01 (Acesso ao Portal) e S-04 (Recuperar acesso). As referências visuais A01 a A03 **não foram localizadas** no pacote nem nas fontes (VIS v1.6, VT-09). A AXION verifica, recupera se existirem ou reconstrói identificando expressamente a reconstrução.

## 4. Serviços compartilhados (sem tela própria)

{tbl(['Serviço', 'Base', 'Cor documental', 'Implementação'], [[('[Substituído] ' if s['substituido'] else '') + s['nome'], s['base'], s['cor_e3'], s['implementacao']] for s in D['servicos']])}
Fonte: E3 v1.2 (serviços), reclassificações do E3 v1.3 e v1.4. O vínculo do professor especializado foi substituído (Nível 3 com troca pela C-14; CT-08).

## 5. Serviços e regras

{STATS['contratos']} contratos funcionais (CT v1.6: CT-01 a CT-21, PROC-01, INT-01; CT-08 substituído); {STATS['ops']} operações de escrita do protótipo (ESC-01 a ESC-62); {STATS['prop_ativas']} operações propostas nos contratos (ESC-63 a ESC-84, sem ESC-67, ESC-68 e ESC-69, retiradas). Contratos das 42 operações originais: `rodadas/r11` e `rodadas/fase0/F6`.

## 6. Banco de dados

Modelo lógico EN-01 a EN-38 (r11); propostas EN-39 Núcleo de formação, EN-40 Disponibilidade e confirmação em Encontro, EN-41 Edição do Recital (a confirmar pela AXION); EN-42 retirada. Persistência atual: 8 modelos e 2 migrações da F1.2, não validados pelo Prisma no ambiente isolado. Detalhe em `05-ARQUITETURA`.

## 7. Emusys

Integração somente leitura (INT-01) **não implementada**. Detalhe e limitações em `05-ARQUITETURA/ARQUITETURA_A+C_E_EMUSYS.md`.

## 8. Menus laterais do protótipo

{chr(10).join(f"- **{p}:** " + ', '.join(f"{i[0]} {i[1]}" for i in it) for p, it in D['menus'].items())}
- **Direção:** D-01 a D-05 (D-05 no menu, sem incorporação visual).

Fonte: `codigo/src/components/templates/portal-shell.tsx`.
"""
w('02-MAPA-DOCUMENTAL/01-VISAO-GERAL.md', visao)
w('02-MAPA-DOCUMENTAL/00-INDICE.md', f"""# MMA-01B · Mapa documental · Índice

{HDR}
| Arquivo | Conteúdo |
| --- | --- |
| 01-VISAO-GERAL.md | Estado real, áreas, acesso, serviços compartilhados, regras, banco, Emusys, menus |
| 02-TELAS-PROFESSOR.md | 18 fichas (P-01 a P-16, P-18, P-19) |
| 03-TELAS-COORDENACAO.md | 14 fichas (C-01 a C-14) |
| 04-TELAS-DIRECAO.md | 4 fichas (D-01 a D-04) |
| 05-TELAS-COMPARTILHADAS.md | 10 fichas (S-01 a S-10) e a situação das referências A01 a A03 |
| 06-TELAS-FORA-DA-V1.md | 19 telas fora da V1.0 e a S-11 não inventariada |

Os fluxos estão em `03-FLUXOS`; as matrizes de navegação, permissões e operações em `04-PERMISSOES`; a arquitetura em `05-ARQUITETURA`; o estado e o plano em `06-IMPLEMENTACAO`; as fontes e o relatório de validação em `07-REFERENCIAS`.
""")

# ---------------------------------------------------------------- 03 · fluxos
fx = [f"# MMA-01 · E3 · Fluxos entre perfis\n\n{HDR}\n{STATS['fluxos']} fluxos e {STATS['passos']} passos. Raias: {', '.join(D['lanes'])}. Só passos documentados; cada passo cita a fonte. As setas seguem a ordem dos passos e não representam automação. Diagramas: `FX-nn.svg` (abre no navegador) e `FX-nn.mmd` (fonte Mermaid).\n"]
for f in D['fluxos']:
    fx.append(f"\n## {f['id']} · {f['nome']}\n\n{f['resumo']}\n\n" + (f"> {f['nota']}\n\n" if f.get('nota') else '') + tbl(['#', 'Raia', 'Tela', 'Ação', 'Fundamento'], [[i + 1, p['lane'], p['tela'] or 'Sem tela', p['acao'], p['ref']] for i, p in enumerate(f['passos'])]) + f"\nDiagrama: `{f['id']}.svg`.\n")
    mm = ['flowchart LR']
    for l in [x for x in D['lanes'] if any(p['lane'] == x for p in f['passos'])]:
        mm.append(f'  subgraph {re.sub(r"[^A-Za-z]", "", l)}["{l}"]')
        for i, p in enumerate(f['passos']):
            if p['lane'] == l: mm.append(f'    s{i + 1}["{i + 1}{" · " + p["tela"] if p["tela"] else ""}<br/>{p["acao"].replace(chr(34), "")}"]')
        mm.append('  end')
    mm += [f'  s{i} --> s{i + 1}' for i in range(1, len(f['passos']))]
    w(f"03-FLUXOS/{f['id']}.mmd", '%% ' + f['id'] + ' · ' + f['nome'] + ' (MMA-01). Fonte dos passos: 03-FLUXOS/FLUXOS.md\n' + '\n'.join(mm))
w('03-FLUXOS/FLUXOS.md', ''.join(fx))

# ---------------------------------------------------------------- 04 · navegação (E4), permissões e operações
nav_rows = [[e['origem'], SCR.get(e['origem'], {}).get('titulo', ''), e['destino'], SCR.get(e['destino'], {}).get('titulo', ''), e['acao'], 'Documentada' if e['tipo'] == 'documentada' else 'Link no código do protótipo', '; '.join(e['fontes'])] for e in D['arestas']]
w('04-PERMISSOES/E4_MATRIZ_NAVEGACAO_E_RELACOES.md', f"""# MMA-01 · E4 · Matriz de navegação e relações

{HDR}
{STATS['arestas']} relações origem → destino: {STATS['arestas_doc']} documentadas no mapa de rotas do Professor (TR01) e {STATS['arestas_cod']} extraídas de links do protótipo nas telas C, D e S (arquivo e linha). Para as telas C, D e S não há documento de navegação equivalente ao TR01: as ligações indicam navegação existente no protótipo, não regra funcional. Versão filtrável no mapa interativo (Navegação e relações) e em `E4_MATRIZ_NAVEGACAO.csv`.

## 1. Relações entre telas

{tbl(['Origem', 'Nome', 'Destino', 'Nome', 'Ação', 'Tipo', 'Fundamento'], nav_rows)}
## 2. Relações entre fluxos e telas

{tbl(['Fluxo', 'Telas na ordem dos passos'], [[f"{f['id']} {f['nome']}", ' → '.join(p['tela'] or '(sem tela)' for p in f['passos'])] for f in D['fluxos']])}
## 3. Relações entre telas, contratos e operações

{tbl(['Tela', 'Contratos', 'Operações do protótipo', 'Operações propostas'], [[s['id'], ', '.join(s['contratos']) or 'Nenhum', ', '.join(s['ops']) or 'Nenhuma', ', '.join(s['ops_propostas']) or 'Nenhuma'] for s in V1])}
## 4. Áreas mais interligadas

Soma de relações de navegação, contratos, operações, linhas da matriz de permissões e passos de fluxo por tela.

{tbl(['Tela', 'Nome', 'Ligações'], [[k, SCR[k]['titulo'], v] for k, v in top_inter])}
""")
with open(OUT + '/04-PERMISSOES/E4_MATRIZ_NAVEGACAO.csv', 'w', encoding='utf-8-sig', newline='') as fh:
    cw = csv.writer(fh, delimiter=';'); cw.writerow(['origem', 'nome_origem', 'destino', 'nome_destino', 'acao', 'tipo', 'fundamento']); cw.writerows(nav_rows)
cols = D['perfis_colunas']
perm_rows = [[('[Substituído] ' if p['substituido'] else '') + p['objeto'], p['categoria'] or 'Não se aplica', ', '.join(p['telas']) or 'Transversal'] + [p['celulas'][c] + ((' [' + ', '.join(p['acoes'][c]) + ']') if p['acoes'][c] and 'especializado' not in c.lower() else '') for c in cols] for p in D['permissoes']]
w('04-PERMISSOES/MATRIZ_PERMISSOES.md', f"""# MMA-01 · Matriz de permissões

{HDR}
Reprodução filtrável da matriz consolidada do **E5 v1.6** (prevalece). O texto de cada célula é o original. Entre colchetes, as ações do Mapa (visualizar, criar, editar, aprovar, encaminhar, exportar, encerrar) **derivadas literalmente** das palavras da célula para permitir filtros; em caso de dúvida vale a célula. A coluna "Professor especializado" está **substituída** (Nível 3 com troca efetiva pela C-14) e não recebe rótulos.

Legenda do E5: L leitura; E escrita conforme a competência; LR leitura com registro técnico; LF leitura com finalidade declarada; "Não" sem acesso. Toda permissão é verificada no servidor, negando por padrão.

**Núcleos:** a matriz não diferencia KIDS, Base Musical e Formação Musical 7+; a mesma regra vale para qualquer núcleo, aplicada pela atribuição vigente (GOV-03). O Núcleo Singular é transversal.

**Telas por linha:** tela citada na própria linha ou tela do contrato citado (coluna Telas). Linhas sem tela própria aparecem como transversais.

{tbl(['Objeto ou operação', 'Categoria', 'Telas'] + cols, perm_rows)}
## Perfis e vigência (E5 v1.6, seção 1)

{tbl(['Perfil', 'Origem do acesso', 'Vigência'], [[('[Substituído] ' if p['substituido'] else '') + p['perfil'], p['origem'], p['vigencia']] for p in D['perfis_e5']])}
**Observação:** o E5 v1.6 conserva nas seções 3 e 4 textos anteriores sobre o professor especializado e o "atendimento adicional". Vale a definição final do Nível 3 (E1 v1.6; Documento Mestre v5, seção 4).
""")
with open(OUT + '/04-PERMISSOES/MATRIZ_PERMISSOES.csv', 'w', encoding='utf-8-sig', newline='') as fh:
    cw = csv.writer(fh, delimiter=';'); cw.writerow(['objeto', 'categoria', 'telas'] + cols); cw.writerows(perm_rows)
op_rows = [[o['id'], ', '.join(o['telas']) or o['tela'], o['acao'], o['ator'], o['competencia'], o['situacao'].replace('**', ''), o['classe'], o['local']] for o in D['ops']]
op_rows += [[o['id'], ', '.join(o['telas']) or 'Sem tela', 'Contratos: ' + (', '.join(o['contratos']) or 'nenhum'), '', '', o['situacao'], '', 'Não implementada'] for o in D['ops_propostas']]
w('04-PERMISSOES/OPERACOES.md', f"""# MMA-01 · Operações (funcionalidades de escrita)

{HDR}
{STATS['ops']} operações de escrita inventariadas no protótipo (DPD20 E2, ESC-01 a ESC-62) e {len(D['ops_propostas'])} identificadores propostos nos contratos (ESC-63 a ESC-84), dos quais {STATS['prop_ret']} retirados. "Comprovada" significa que a operação existe no protótipo, **não** que está implementada no servidor.

{tbl(['Id', 'Telas', 'Ação', 'Ator', 'Competência', 'Situação', 'Classe', 'Local no código'], op_rows)}""")
with open(OUT + '/04-PERMISSOES/OPERACOES.csv', 'w', encoding='utf-8-sig', newline='') as fh:
    cw = csv.writer(fh, delimiter=';'); cw.writerow(['id', 'telas', 'acao', 'ator', 'competencia', 'situacao', 'classe', 'local']); cw.writerows(op_rows)

# ---------------------------------------------------------------- 05 · arquitetura
a = D['arquitetura']
w('05-ARQUITETURA/ARQUITETURA_A+C_E_EMUSYS.md', f"""# MMA-01 · Arquitetura A+C e Emusys

{HDR}
Arquitetura proposta A+C (`rodadas/r11/DPD20_E3_ARQUITETURA_PROPOSTA.md`): o Portal tem servidor próprio, persistência relacional, política de acesso única e auditoria; o Emusys continua sendo o sistema administrativo e é lido por um conector isolado. Diagramas: `DIAGRAMA_GERAL.svg` e `ARQUITETURA_A+C.svg`.

> **Integração Emusys não implementada.** O conector INT-01 está especificado; testes com simulador e dados sintéticos. Nenhuma escrita no Emusys. Nenhuma credencial real no pacote.

## 1. Componentes e situação

{tbl(['Componente', 'Situação documentada', 'Fonte'], [[c['nome'], c['estado'], c['src']] for c in a['componentes']])}
## 2. Limitações do Emusys (resposta oficial)

{tbl(['Limitação', 'Fonte'], [[l['texto'], l['src']] for l in a['limites_emusys']])}
## 3. Requisitos do conector (adendo técnico v1.6)

- Serviço isolado no servidor, único ponto de contato com a API; só consultas expostas; nenhuma função de escrita no código do conector.
- Credencial em cofre do servidor, enviada no cabeçalho `token`; nunca no navegador, em código, em log ou em pacote. Rotação planejada com procedimento autorizado.
- Minimização antes de persistir: CPF, endereço e dados financeiros descartados, salvo o mínimo autorizado (contatos de responsáveis, PDV-03).
- Sem consulta incremental: reconciliação por releitura agendada dentro de 120 requisições por minuto; webhooks como gatilho; idempotência; HTTP 429 com espera pelo `X-RateLimit-Reset`.
- Divergências para conferência na C-10. O professor da disciplina no Emusys é só indício; titularidade oficial pela C-14 e pela carga inicial conferida.
- Esses controles **não equivalem** a um token limitado pelo fornecedor: o risco residual fica registrado (E8 v1.6, C-03).

## 4. Pontos a confirmar com o fornecedor

{tbl(['Id', 'Ponto', 'Tratamento'], [[p['id'], p['texto'], p['detalhe']] for p in D['pendencias'] if p['id'].startswith('E-')])}
## 5. Dados e estados

{tbl(['Id', 'Entidade', 'Finalidade', 'Situação'], [[e['id'], e['nome'], e['finalidade'], e['situacao']] for e in D['entidades']])}
{tbl(['Objeto', 'Estados e transições (E7A v1.6)'], [[s['objeto'], s['estados']] for s in D['estados']])}""")

# ---------------------------------------------------------------- 06 · implementação (E5)
est_rows = [[s['id'], s['titulo'], COR[s['cor']], *[s['status'][k] for k in ['documentado', 'prototipado', 'servidor', 'testado', 'homologado']], s['fase']] for s in V1]
fases_md = ''
for f in D['fases']:
    fases_md += f"\n### {f['fase']} · {f['nome']}\n\n" + tbl(['Item', 'Conteúdo'], [['Situação', f"{f['estado']} ({f['estado_src']})"], ['Objetivo', f.get('objetivo', '')], ['Entregas', f.get('entregas', '')], ['Dependências', f.get('dependências_indispensáveis', '')], ['Critérios de aceite', f.get('critérios_de_aceite', '')], ['Decisões institucionais', f.get('decisões_institucionais', '')], ['Condição para autorizar', f.get('condição_para_autorizar', '')], ['Referência de esforço (r13)', f.get('referência_de_esforço', '')], ['Telas previstas', ', '.join(s['id'] for s in V1 if s['fase'].startswith(f['fase'])) or 'Nenhuma tela associada']])
    if f['fase'] == 'Fase 1': fases_md += '\n' + tbl(['Etapa', 'Conteúdo', 'Situação', 'Fonte'], [[x['id'], x['nome'], x['estado'], x['src']] for x in D['sub_f1']])
w('06-IMPLEMENTACAO/E5_VISAO_IMPLEMENTACAO.md', f"""# MMA-01 · E5 · Visão de implementação

{HDR}
## 1. Indicadores separados por tela

Cinco indicadores independentes. Documentado não significa implementado; prototipado não significa operacional. Nenhuma tela está homologada.

{tbl(['Tela', 'Nome', 'Cor', 'Documentado', 'Prototipado', 'Implementado no servidor', 'Testado', 'Homologado', 'Fase prevista'], est_rows)}
Testes: o repositório tem 145 testes de base, 54 da Fase 0 e 14 pendentes (todo), todos passando com `npm test`; eles verificam regras do protótipo e a especificação, não telas ligadas a servidor. Os testes históricos de navegador são referência, não executados nesta entrega.

## 2. Ordem recomendada (Documento Mestre v5, seção 7)

{chr(10).join(f"{i + 1}. **{o['quem']}:** {o['o_que']}" for i, o in enumerate(D['ordem']))}

## 3. Fases (plano progressivo r13)

A associação de telas às Fases 3 e 4 é derivada do módulo da tela (E3 v1.2) e das entregas do plano; P-02, P-10, C-04, C-05, C-14, D-01, D-04 e S-02 estão listadas nominalmente. Os valores de esforço são referência de 17/11/2026, não recalculados.
{fases_md}
## 4. Tarefas visuais da AXION (VT-01 a VT-20)

{tbl(['Nº', 'Tela', 'Tarefa', 'Fonte funcional', 'Situação da referência'], [[v['id'], v['tela'], v['tarefa'], v['fonte'], v['ref']] for v in D['vt']])}
Critério de aceite visual: VIS v1.6, seção 3 (tokens do DS-LARMONIA, todos os estados do contrato, acessibilidade, 1280 px e 390 px, identificação de reconstrução).

## 5. Pendências (E8 v1.6)

{tbl(['Id', 'Classe', 'Pendência', 'Detalhe'], [[p['id'], p['classe'], p['texto'], p['detalhe'][:500]] for p in D['pendencias']])}
E8 v1.6: 0 decisões funcionais pendentes; as 20 tarefas visuais (classe D) estão na seção 4.

## 6. Condições para implementação e ativação (E9 v1.6, seção 2)

| Situação | Itens |
| --- | --- |
| Implementar, na fase autorizada | Regras dos contratos das 42 operações e do CT v1.6 |
| Uso definitivo depois da homologação formal da Coordenação | Nível 3 (B-01) e MISA (B-02) |
| Ativar só depois da validação jurídica | Fluxos sensíveis (C-01) |
| Uso operacional da integração | Depois de C-03, E-01 a E-03 e de procedimento autorizado com o ambiente real |
| Uso real da designação excepcional | Depois do A-01 assinado e do anexo A-01.1 |
| Homologação de cada tela | Conferência visual e funcional |
""")

# ---------------------------------------------------------------- 07 · fontes
w('07-REFERENCIAS/FONTES.md', f"""# MMA-01 · Fontes e rastreabilidade

{HDR}
Todas as informações do Mapa vêm destas fontes. Caminhos `codigo/...` estão em `06-codigo/retrato` do Pacote Mestre; caminhos `docs/...` estão no código e na pasta `01-auditoria-afi-01`; caminhos `rodadas/...` estão em `02-decisoes-e-governanca/rodadas`.

{tbl(['Sigla', 'Fonte', 'Conteúdo usado'], [[f['id'], f['path'], f['desc']] for f in D['fontes']])}
## Dados extraídos

`dados/mapa-dados.json` contém os dados exatos usados pelo mapa interativo e pelo mapa documental. `gerador/` contém os scripts de extração e montagem, para conferência; eles leem o repositório e o pacote nos caminhos do ambiente onde foram executados.
""")
print(json.dumps({k: v for k, v in STATS.items() if k != 'top_inter'}, ensure_ascii=False)); print(top_inter)
