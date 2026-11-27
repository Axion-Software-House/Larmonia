# MMA-01 · Extrator de dados rastreáveis do Mapa Mestre.
# Lê só fontes existentes (repositório no commit do pacote e documentos do pacote FINAL_CANDIDATO).
# Cada item gerado carrega a fonte de onde veio. Nada é inferido sem marcação.
import json, re, os, sys, subprocess
REPO = '/home/claude/reconst28adm/codigo'
PKG = '/home/claude/mestre/Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11'
AFI = REPO + '/docs/afi-01'
OUT = '/home/claude/mapa/gen/data.json'

def rd(p): return open(p, encoding='utf-8').read()
def table(path, start_pat=None, stop_pat=None):
    """Linhas de tabela markdown (lista de listas), opcionalmente entre dois títulos."""
    t = rd(path).split('\n'); on = start_pat is None; rows = []; hdr = None
    for l in t:
        if start_pat and re.search(start_pat, l): on = True; continue
        if on and stop_pat and re.search(stop_pat, l): break
        if on and l.startswith('|'):
            c = [x.strip() for x in l.strip().strip('|').split('|')]
            if set(''.join(c)) <= set('-: '): continue
            if hdr is None: hdr = c; continue
            rows.append(c)
        elif on and hdr is not None and not l.strip().startswith('|') and rows and l.startswith('#'):
            pass
    return hdr, rows

SRC = {}  # catálogo das fontes citadas
def src(key, path, desc):
    SRC[key] = {'id': key, 'path': path, 'desc': desc}
    return key

S_CAT = src('CAT', 'codigo/src/data/screen-catalog.json', 'Catálogo funcional das 66 telas do protótipo')
S_NAV = src('NAV', 'codigo/src/domain/navigation.ts', 'Rotas das telas (screenRoutes); basePath /nova')
S_SP = src('SP', 'codigo/src/components/templates/screen-page.tsx', 'Despacho das telas no protótipo')
S_SHELL = src('SHELL', 'codigo/src/components/templates/portal-shell.tsx', 'Menus de navegação por perfil')
S_TR = src('TR01', 'codigo/docs/transferencia/01-MAPA-DE-ROTAS-E-TELAS.md', 'Mapa de rotas e telas do perfil Professor (entradas e saídas)')
S_E3 = src('E3v12', 'docs/afi-01/v1.2/E3_INVENTARIO_FUNCIONALIDADES_V1.md', 'Inventário integral das telas e serviços (classe, operações, referência visual, implementação, cor)')
S_E3b = src('E3v13', 'docs/afi-01/v1.3/E3_TELAS_AFETADAS_V1.3.md', 'Reclassificação de telas v1.3')
S_E3c = src('E3v14', 'docs/afi-01/v1.4/E3_TELAS_V1.4.md', 'Reclassificação de telas v1.4 e condições das telas amarelas')
S_E9 = src('E9v16', 'docs/afi-01/v1.6/E9_RELATORIO_PRONTIDAO_V1.6.md', 'Relatório de prontidão v1.6 (totais de telas; condições de implementação e ativação)')
S_E5 = src('E5v16', 'docs/afi-01/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md', 'Matriz de permissões v1.6 (prevalece)')
S_CT = src('CTv16', 'docs/afi-01/v1.6/CT_CONTRATOS_FUNCIONAIS_V1.6.md', 'Contratos funcionais v1.6 (CT-01 a CT-21, PROC-01, INT-01)')
S_OPS = src('DPD20E2', 'rodadas/r10/DPD20_E2_INVENTARIO_ESCRITAS.md', 'Inventário das 62 operações de escrita do protótipo (ESC-01 a ESC-62)')
S_VIS = src('VISv16', 'docs/afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md', 'Inventário visual e tarefas VT-01 a VT-20')
S_E8 = src('E8v16', 'docs/afi-01/v1.6/E8_PENDENCIAS_V1.6.md', 'Classificação final das pendências v1.6')
S_E7A = src('E7Av16', 'docs/afi-01/v1.6/E7A_MODELO_DADOS_ESTADOS_V1.6.md', 'Modelo de dados e estados v1.6')
S_ML = src('R11ML', 'rodadas/r11/DPD20_E3_MODELO_LOGICO.md', 'Modelo lógico (EN-01 a EN-38)')
S_E1v12 = src('E1v12', 'docs/afi-01/v1.2/E1_REGISTRO_CONSOLIDADO_DECISOES.md', 'Registro consolidado de decisões v1.2 (entidades propostas EN-39 a EN-42)')
S_PLAN = src('R13PL', 'rodadas/r13/DPD20_E5_PLANO_IMPLEMENTACAO.md', 'Plano progressivo de implementação (Fases 0 a 5)')
S_DM = src('DMv5', 'docs/continuidade/DOCUMENTO_MESTRE_CONTINUIDADE.md', 'Documento Mestre de Continuidade v5 (estado atual, decisões vigentes, ordem recomendada)')
S_EMR = src('EMUSYS-R', 'docs/afi-01/v1.6/INT_EMUSYS_RESPOSTA_OFICIAL.md', 'Registro documental da resposta oficial do Emusys')
S_EMA = src('EMUSYS-A', 'docs/afi-01/v1.6/INT_EMUSYS_ADENDO_TECNICO_V1.6.md', 'Adendo técnico de integração Emusys v1.6')
S_ARQ = src('R11ARQ', 'rodadas/r11/DPD20_E3_ARQUITETURA_PROPOSTA.md', 'Arquitetura proposta (A+C)')
S_F12 = src('F12VAL', 'rodadas/fase1/validacao-f12-axion/01_TRANSFERENCIA_E_SITUACAO_F12.md', 'Situação da F1.2 e transferência da validação à AXION')
S_DIV = src('F1DIV', 'rodadas/fase1/F1_CONTROLE_DIVERGENCIAS_PENDENTES.md', 'Controle das divergências pendentes da Fase 1 (etapas F1.3 a F1.5)')
S_CK = src('CKv5', 'docs/continuidade/CHECKLIST_RECEBIMENTO_AXION.md', 'Checklist de recebimento da AXION v5')
S_CA = src('CAv16', 'docs/afi-01/v1.6/CA_CRITERIOS_ACEITE_V1.6.md', 'Critérios de aceite v1.6')
S_E1v16 = src('E1v16', 'docs/afi-01/v1.6/E1_REGISTRO_DECISOES_V1.6.md', 'Registro de decisões v1.6 (Singular final, MISA, Emusys, CT-20, VIS-AX)')
S_TESTES = src('TESTES', 'codigo/tests e codigo/tools', 'Testes do repositório: 145 de base, 54 da Fase 0 e 14 pendentes (todo), executados com npm test')

# ---------------------------------------------------------------- telas
cat = json.load(open(REPO + '/src/data/screen-catalog.json', encoding='utf-8'))
routes = dict(re.findall(r'"([A-Z]-\d{2})":\s*"([^"]+)"', rd(REPO + '/src/domain/navigation.ts').split('export const screenRoutes')[1].split('};')[0]))
hdr, e3 = table(AFI + '/v1.2/E3_INVENTARIO_FUNCIONALIDADES_V1.md', None, r'^## Serviços')
E3 = {r[0]: dict(zip(hdr, r)) for r in e3 if re.match(r'[A-Z]-\d{2}$', r[0])}
assert len(E3) == 65, len(E3)
color = {k: v['Cor'] for k, v in E3.items()}
# v1.3 e v1.4: reclassificações (aplicadas na ordem)
_, r13 = table(AFI + '/v1.3/E3_TELAS_AFETADAS_V1.3.md', r'^## 1\. Telas', r'^## 2')
for r in r13: color[r[0]] = r[2].replace('*', '').strip()
_, r14 = table(AFI + '/v1.4/E3_TELAS_V1.4.md', r'^## 1\.', r'^## 2')
for r in r14:
    for t in re.findall(r'[A-Z]-\d{2}', r[0]): color[t] = r[2].replace('*', '').strip()
def norm_color(c):
    c = c.upper()
    if 'VERDE' in c: return 'VERDE'
    if 'AMARELO' in c: return 'AMARELO'
    if 'VERMELHO' in c: return 'VERMELHO'
    return 'FORA'
cnt = {}
for k, c in color.items(): cnt[norm_color(c)] = cnt.get(norm_color(c), 0) + 1
assert cnt == {'VERDE': 17, 'AMARELO': 29, 'FORA': 19}, cnt   # confere com E9 v1.6
_, cond14 = table(AFI + '/v1.4/E3_TELAS_V1.4.md', r'^## 2\.', r'^## 3')
cond = {}
for r in cond14:
    ids = re.findall(r'[A-Z]-\d{2}', r[1])
    if 'S-01 a S-10' in r[1]: ids = ['S-%02d' % i for i in range(1, 11)]
    for i in ids: cond[i] = r[2]
# E3 v1.4 condição por grupo; detalhamento da C-11 etc. fica no texto do grupo

# Tarefas visuais
_, vt = table(AFI + '/v1.6/VIS_TAREFAS_AXION_V1.6.md', r'^## 2\. Tarefas', r'^O VC-07')
VT = []
for r in vt:
    scr = re.findall(r'[A-Z]-\d{2}', r[1])
    if 'Telas P, C e D' in r[1]: scr = []
    VT.append({'id': r[0], 'tela': r[1], 'telas': scr, 'tarefa': r[2], 'fonte': r[3], 'ref': r[4], 'src': S_VIS})
approved_visual = ['P-%02d' % i for i in list(range(1, 17)) + [18, 19]] + ['C-%02d' % i for i in range(1, 15)] + ['D-%02d' % i for i in range(1, 5)]

# Operações ESC (protótipo)
sys.path.insert(0, '/home/claude/afi/gen')
ns = {}; exec(rd('/home/claude/afi/gen/ops.py'), ns); F = ns['F']
KEYS = ['id', 'tela', 'local', 'funcao', 'acao', 'dados', 'ator', 'competencia', 'validacao', 'dependencias', 'auditoria', 'concorrencia', 'testes', 'destino', 'situacao', 'classe']
OPS = []
for f in F:
    o = dict(zip(KEYS, f)); o['telas'] = re.findall(r'[A-Z]-\d{2}', o['tela'])
    if o['id'] == 'ESC-48': o['telas'] = ['F-%02d' % i for i in range(1, 13)]
    o['src'] = S_OPS; o['origem'] = 'Inventário do protótipo'
    OPS.append(o)

# Contratos v1.6
cwd = os.getcwd(); os.chdir('/home/claude/afi/gen')
ns2 = {}; exec(rd('/home/claude/afi/gen/ct_v16.py').split('print(gerar16(')[0], ns2)
os.chdir(cwd)
Q = ['ini', 'tela', 'dados', 'valid', 'res', 'est', 'cons', 'alt', 'prot', 'hist', 'proib', 'erro', 'aceite', 'hom']
CT = []
for c in ns2['C']:
    d = {'id': c[0], 'titulo': c[1], 'decisao': c[2], 'ops': c[3], **dict(zip(Q, c[4])), 'src': S_CT}
    d['telas'] = sorted(set(re.findall(r'[A-Z]-\d{2}', d['tela'])))
    d['esc'] = sorted(set(re.findall(r'ESC-\d+', d['ops'])))
    d['substituido'] = 'SUBSTITUÍDO' in c[1]
    if d['substituido']: d['telas'] = []
    CT.append(d)
assert len(CT) == 23
# Operações propostas nos contratos (ESC-63 a ESC-84), com as retiradas
PROP = {}
for c in CT:
    for m in re.finditer(r'ESC-(\d+)', c['ops']):
        n = int(m.group(1))
        if n >= 63: PROP.setdefault('ESC-%d' % n, set()).add(c['id'])
RETIRADAS = {'ESC-67': 'Retirada (CT-08 substituído, E1 v1.6)', 'ESC-68': 'Retirada (CT-08 substituído, E1 v1.6)', 'ESC-69': 'Retirada (RFD-01; REGISTRO_CORRECOES_RFD01)'}
OPS_PROP = []
for i in range(63, 85):
    k = 'ESC-%d' % i
    cts = sorted(PROP.get(k, []))
    telas = sorted({t for c in CT if c['id'] in cts for t in c['telas']})
    OPS_PROP.append({'id': k, 'contratos': cts, 'telas': telas, 'situacao': RETIRADAS.get(k, 'Proposta (identificador proposto no CT; a confirmar pela AXION)'), 'retirada': k in RETIRADAS, 'src': S_CT})

# Permissões E5 v1.6
hdr5, e5 = table(AFI + '/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md', r'^## 2\. Matriz', r'^## 3')
PERFIS_E5 = hdr5[1:]
PERM = []
CATS = {'A': 'A · Visão institucional', 'B': 'B · Operacional e pedagógica', 'C1': 'C1 · Interna da Coordenação', 'C2': 'C2 · Institucional restrita', 'C3': 'C3 · Pessoais sensíveis', 'D': 'D · Pessoal de formação', 'E': 'E · Planejamento privado'}
def verbs(cell):
    """Ações do Mapa derivadas literalmente do texto da célula do E5 v1.6 (a célula original prevalece e é sempre exibida)."""
    t0 = cell.replace('**', '').strip()
    if t0.lower().startswith('não se aplica') or t0.lower() in ('não',): return []
    # descarta trechos negados ("não decide", "Não (só o encaminhamento)") antes de procurar verbos
    t = re.sub(r'(?i)\bnão\b[^;.,]*', ' ', t0)
    v = []
    W = r'(?<![A-Za-zÀ-ú/])'; Z = r'(?![A-Za-zÀ-ú])'
    if re.search(W + r'(L|LR|LF)' + Z, t) or re.search(r'L/E', t) or re.search(r'(?i)\bvê\b|acompanha|identifica|consulta', t): v.append('visualizar')
    if re.search(r'L/E|LR/E', t) or re.search(W + 'E' + Z, t) or re.search(r'(?i)registra|propõe|\bcria|abrir|sinaliza|solicita', t): v.append('criar')
    if re.search(r'L/E|LR/E', t) or re.search(W + 'E' + Z, t) or re.search(r'(?i)altera|corrige|edita|mantém|revisa', t): v.append('editar')
    if re.search(r'(?i)\b(aprova|decide|autoriza|valida|confirma|escolhe)\b', t): v.append('aprovar')
    if re.search(r'(?i)encaminha|transfer|devolv|reatribui|assume', t): v.append('encaminhar')
    if re.search(r'(?i)export|listas operacionais', t): v.append('exportar')
    if re.search(r'(?i)\b(encerra|cancela|conclui)\b', t): v.append('encerrar')
    return v
PERM_TELAS = [  # telas por linha da matriz: tela citada na própria linha ou tela do contrato citado (CT v1.6)
 ('C1 ·', ['C-09'], 'linha cita a C-09'), ('C2 ·', ['D-02'], 'ESC-41 (fundamentação C2) na D-02'), ('E ·', ['P-19'], 'ESC-09 (planejamento privado) na P-19'),
 ('Contatos de responsáveis', ['C-05'], 'E3 v1.2 (C-05, PDV-03)'), ('Conector Emusys', ['C-10'], 'linha cita a C-10'), ('Exportação', ['C-12'], 'ESC-62 (única exportação do protótipo)'),
 ('Decisão de indicação: justificativa', ['C-09'], 'CT-01'), ('Decisão de indicação: devolutiva', ['C-09', 'P-07'], 'CT-01'),
 ('Oferta de Encontro', ['C-13'], 'CT-02'), ('Disponibilidade para Encontro', ['P-07', 'C-13'], 'CT-03, CT-04'), ('Confirmação de participação', ['C-13', 'P-07'], 'CT-05'),
 ('Resposta de núcleo', ['C-13'], 'CT-16'), ('Decisão sobre sinalização', ['C-13', 'P-07'], 'CT-17'), ('Fila de demandas', ['C-02', 'D-01'], 'CT-06; E3 v1.3 (D-01)'),
 ('Demanda pendente', ['D-01'], 'E3 v1.3 (D-01)'), ('Transferir ou devolver', ['C-03'], 'CT-07'), ('Acompanhar demanda', ['C-02', 'C-03'], 'CT-06, CT-07'),
 ('Registro no Nível 3', ['P-04', 'C-11'], 'CT-09'), ('Troca efetiva', ['C-14'], 'CT-10'), ('Edição do Recital', ['C-12'], 'CT-11'), ('Retificação de edição', ['C-12'], 'CT-11'),
 ('Retificação de relatório', ['P-09', 'C-07'], 'CT-19'), ('Marco consolidado', ['C-08', 'P-13'], 'CT-12'), ('Observação MISA', ['P-16'], 'CT-13'),
 ('Categoria de ocorrência', ['D-02'], 'CT-14'), ('Comunicação sensível', ['D-02', 'C-03'], 'E3 v1.3 e v1.4 (D-02, C-03)'), ('Identidade de quem comunicou', ['D-02', 'C-03'], 'E3 v1.3 (D-02, C-03, P-06)'),
 ('Impedimento', ['D-02', 'D-03'], 'CT-15'), ('Designação excepcional: registrar', ['D-03'], 'CT-21'), ('Designação excepcional: acionar', ['D-02'], 'CT-21'),
 ('Conselho Singular', ['C-11'], 'CT-20'), ('Concessões e designações', ['D-03'], 'ESC-42 (D-03)'),
]
for r in e5:
    obj = r[0]
    cat_ = next((k for k in ['C1', 'C2', 'C3', 'A', 'B', 'D', 'E'] if obj.startswith(k + ' ·')), '')
    hit = next((x for x in PERM_TELAS if obj.replace('**', '').startswith(x[0])), None)
    telas = hit[1] if hit else []
    ref = re.findall(r'\(([^)]*)\)', obj)
    PERM.append({'objeto': obj.replace('**', ''), 'categoria': cat_, 'telas': telas, 'fundamento': ref[-1] if ref else '', 'telas_fonte': hit[2] if hit else 'Sem tela própria ou transversal (não documentada na linha)',
                 'substituido': obj.startswith('[Substituído]'),
                 'celulas': {PERFIS_E5[i]: r[i + 1].replace('**', '') for i in range(len(PERFIS_E5))},
                 'acoes': {PERFIS_E5[i]: verbs(r[i + 1]) for i in range(len(PERFIS_E5))}, 'src': S_E5})
_, perfis5 = table(AFI + '/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md', r'^## 1\. Perfis', r'^## 2')
PERFIS = [{'perfil': p[0].replace('**', ''), 'origem': p[1].replace('**', ''), 'vigencia': p[2].replace('**', ''), 'substituido': 'especializado' in p[0].lower()} for p in perfis5]

# Entidades
_, ml = table(PKG + '/02-decisoes-e-governanca/rodadas/r11/DPD20_E3_MODELO_LOGICO.md')
ENT = []
for r in ml:
    if re.match(r'EN-\d+$', r[0]) and not any(e['id'] == r[0] for e in ENT) and len(r) >= 3:
        ENT.append({'id': r[0], 'nome': r[1], 'finalidade': r[2], 'situacao': 'Modelo lógico (r11)', 'src': S_ML})
ENT = ENT[:38]
assert [e['id'] for e in ENT] == ['EN-%02d' % i for i in range(1, 39)], [e['id'] for e in ENT]
ENT += [{'id': 'EN-39', 'nome': 'Núcleo de formação', 'finalidade': 'Proposta de ajuste (a confirmar pela AXION na modelagem)', 'situacao': 'Proposta', 'src': S_E1v12},
        {'id': 'EN-40', 'nome': 'Disponibilidade e confirmação de participação em Encontro', 'finalidade': 'Proposta de ajuste (a confirmar pela AXION na modelagem)', 'situacao': 'Proposta', 'src': S_E1v12},
        {'id': 'EN-41', 'nome': 'Edição do Recital', 'finalidade': 'Proposta de ajuste (a confirmar pela AXION na modelagem)', 'situacao': 'Proposta', 'src': S_E1v12},
        {'id': 'EN-42', 'nome': 'Vínculo do professor especializado', 'finalidade': 'Retirada: D4 substituída (Nível 3 com troca pela C-14)', 'situacao': 'Retirada', 'src': S_E7A}]
_, st = table(AFI + '/v1.6/E7A_MODELO_DADOS_ESTADOS_V1.6.md', r'^## 3\. Estados', r'^## 4')
ESTADOS = [{'objeto': r[0], 'estados': r[1], 'src': S_E7A} for r in st]

# Pendências E8
E8 = []
for sec, cls in [('B', 'Validação formal da Coordenação'), ('C', 'Jurídica e de dados'), ('E', 'Emusys e fornecedores'), ('F', 'Técnica da AXION'), ('G', 'Ato da Larmonia')]:
    _, rows = table(AFI + '/v1.6/E8_PENDENCIAS_V1.6.md', r'^## %s ·' % sec, r'^## [A-H] ·|^## Totais')
    for r in rows:
        if re.match(r'[A-G]-\d+', r[0]):
            E8.append({'id': r[0], 'classe': cls, 'texto': r[1].replace('**', ''), 'detalhe': ' '.join(r[2:]).replace('**', ''), 'src': S_E8})

# Navegação: menus por perfil
shell = rd(REPO + '/src/components/templates/portal-shell.tsx')
MENU = {'Professor': re.findall(r'\["(P-\d{2}|F-\d{2})", "([^"]+)"', shell.split('const professor')[1].split('] as const')[0]),
        'Coordenação': re.findall(r'\["(C-\d{2})", "([^"]+)"', shell.split('const coordinationNav')[1].split('] as const')[0])}

# Navegação Professor documentada (TR01)
_, tr = table(REPO + '/docs/transferencia/01-MAPA-DE-ROTAS-E-TELAS.md', None, r'^## Outras')
EDGES = []
def add_edge(o, d, acao, fonte, tipo, det=''):
    if o == d: return
    EDGES.append({'origem': o, 'destino': d, 'acao': acao, 'fonte': fonte, 'tipo': tipo, 'detalhe': det})
TRSCR = {}
for r in tr:
    sid = r[0]
    if not re.match(r'P-\d{2}', sid): continue
    TRSCR[sid] = {'entrada': r[4], 'saidas': r[5], 'codigo': r[6], 'css': r[7]}
    for d in dict.fromkeys(re.findall(r'[A-Z]-\d{2}', r[5])):
        add_edge(sid, d, 'Saída documentada: ' + r[5], S_TR, 'documentada')
    for o in dict.fromkeys(re.findall(r'[A-Z]-\d{2}', r[4])):
        add_edge(o, sid, 'Entrada documentada: ' + r[4], S_TR, 'documentada')

# Navegação pelo código do protótipo (links diretos nos arquivos de cada tela)
ROOTS = {
 'C-01': ['coordenacao/home-view.tsx'], 'C-02': ['coordenacao/overview.tsx'], 'C-03': ['coordenacao/support-detail.tsx', 'coordenacao/forwarding-card.tsx'],
 'C-04': ['coordenacao/teachers-view.tsx'], 'C-05': ['coordenacao/students-view.tsx', 'coordenacao/management.tsx'], 'C-06': ['coordenacao/cycles-view.tsx'],
 'C-07': ['coordenacao/reports-view.tsx'], 'C-08': ['coordenacao/levelings-view.tsx'], 'C-09': ['coordenacao/experiences-view.tsx'],
 'C-10': ['coordenacao/inconsistencies-view.tsx'], 'C-11': ['coordenacao/singular-view.tsx'], 'C-12': ['coordenacao/recital-view.tsx'],
 'C-13': ['coordenacao/encounters-view.tsx'], 'C-14': ['coordenacao/transitions-view.tsx'],
 'D-01': ['institutional/direction-home.tsx'], 'D-02': ['institutional/direction-sensitive.tsx', 'institutional/direction-forwarding.tsx'],
 'D-03': ['institutional/direction-access.tsx'], 'D-04': ['institutional/direction-audit.tsx'], 'S-11': ['institutional/technical-support.tsx'],
}
LINK = re.compile(r'(?:screen=\{?"|hrefFor\(\s*"|screen:\s*")([A-Z]-\d{2})"')
for scr, files in ROOTS.items():
    for f in files:
        p = REPO + '/src/features/' + f
        if not os.path.exists(p): continue
        for ln, line in enumerate(rd(p).split('\n'), 1):
            for d in LINK.findall(line):
                add_edge(scr, d, 'Link no protótipo', 'codigo/src/features/%s:%d' % (f, ln), 'codigo')
# telas S em screens.tsx e access.tsx: atribuição pelo bloco "if (screen === ...)"
for f in ['institutional/screens.tsx']:
    cur = None
    for ln, line in enumerate(rd(REPO + '/src/features/' + f).split('\n'), 1):
        m = re.search(r'if \(screen === "(S-\d{2})"', line)
        if m: cur = m.group(1)
        if cur:
            for d in LINK.findall(line): add_edge(cur, d, 'Link no protótipo', 'codigo/src/features/%s:%d' % (f, ln), 'codigo')
acc = rd(REPO + '/src/features/access/access.tsx').split('\n'); cur = None
for ln, line in enumerate(acc, 1):
    if 'function LoginScreen' in line: cur = 'S-01'
    if 'function RecoveryScreen' in line: cur = 'S-04'
    if cur:
        for d in LINK.findall(line): add_edge(cur, d, 'Link no protótipo', 'codigo/src/features/access/access.tsx:%d' % ln, 'codigo')
# deduplicar mantendo a primeira fonte e contando as demais
ded = {}
for e in EDGES:
    k = (e['origem'], e['destino'], e['tipo'])
    if k in ded: ded[k]['fontes'].append(e['fonte'])
    else: ded[k] = {**e, 'fontes': [e['fonte']]}
EDGES = list(ded.values())

# Fases e módulo
MOD_FASE = {'M2': 'Fase 2', 'M3': 'Fase 3', 'M4': 'Fase 3', 'M5': 'Fase 3', 'M6': 'Fase 3', 'M7': 'Fase 4', 'M8': 'Fase 4', 'M9': 'Fase 4', 'M10': 'Fase 4'}
FASE_TELAS = {'Fase 2': ['P-02', 'P-10', 'C-04', 'C-05', 'C-14'], 'Fase 4': ['D-01', 'D-04', 'S-02']}

# ---------------------------------------------------------------- montar telas
def grp(sid): return {'P': 'Professor', 'C': 'Coordenação', 'D': 'Direção', 'S': 'Compartilhada'}.get(sid[0], 'Fora da V1.0')
SCREENS = []
for s in cat:
    sid = s['id']; e = E3.get(sid)
    c = norm_color(color[sid]) if sid in color else 'NAO_INVENTARIADA'
    inV1 = e is not None and e['Classe'].startswith('A')
    ops = [o['id'] for o in OPS if sid in o['telas']]
    cts = [x['id'] for x in CT if sid in x['telas']]
    props = [x['id'] for x in OPS_PROP if sid in x['telas'] and not x['retirada']]
    vts = [v['id'] for v in VT if sid in v['telas']] + (['VT-16'] if sid[0] in 'PCD' and inV1 else [])
    mod = e['Módulo'] if e else ''
    fase = ''
    for fz, ts in FASE_TELAS.items():
        if sid in ts: fase = fz + ' (tela listada no plano r13)'
    if not fase and mod in MOD_FASE and inV1: fase = MOD_FASE[mod] + ' (derivada do módulo %s no E3 v1.2 e das entregas do plano r13)' % mod
    if not fase and sid[0] == 'S' and inV1: fase = 'Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4)'
    if not inV1: fase = 'Fora da V1.0' if e else 'Não documentada'
    # indicadores separados
    doc = {'VERDE': 'Sim: especificação, regras, contratos e referência visual suficientes (verde)', 'AMARELO': 'Sim, com condições: especificação com dependência identificada (amarelo)', 'FORA': 'Fora da V1.0', 'NAO_INVENTARIADA': 'Não inventariada no E3'}[c]
    proto = 'Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor)'
    if sid == 'P-17': proto = 'Sem tela própria: rota antiga só redireciona para a P-03'
    if e and 'fora da V1.0' in e['Implementação']: proto = 'Protótipo existente, fora da V1.0'
    serv = 'Não'
    if sid == 'C-14': serv = 'Não operacional: operação de referência ESC-36 na camada de serviços da F1.2, tecnicamente pendente de validação da AXION'
    test_proto = sorted({o['testes'] for o in OPS if sid in o['telas']})
    testado = 'Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela'
    if sid == 'C-14': testado = 'Pendente de validação: testes de servidor da F1.2 para a ESC-36 entregues; validação da AXION pendente'
    if not inV1: testado = 'Não se aplica à V1.0'
    vis = 'Aprovada e incorporada (VIS v1.6, seção 1)' if sid in approved_visual else (e['Referência visual'] if e else 'Não documentada')
    if sid in ('S-01', 'S-04'): vis = 'A01 a A03: arquivos não localizados no pacote nem nas fontes (VT-09)'
    elif sid[0] == 'S' and inV1: vis = 'Sem referência; criar no padrão aprovado (VIS v1.6)'
    pend = []
    if c == 'AMARELO': pend.append({'texto': cond.get(sid, ''), 'src': S_E3c})
    for p in E8:
        if inV1 and re.search(r'(?<![A-Z0-9-])' + sid + r'(?!\d)', p['texto'] + ' ' + p['detalhe']): pend.append({'texto': p['id'] + ': ' + p['texto'], 'src': S_E8})
    SCREENS.append({
        'id': sid, 'titulo': s['title'], 'perfil': s['role'], 'grupo': grp(sid) if inV1 else 'Fora da V1.0', 'modulo_catalogo': s['module'], 'modulo_e3': mod,
        'codigo_fluxo_catalogo': s['flow'], 'finalidade': s['purpose'], 'funcionalidades': s['features'], 'regras': s['rules'],
        'rota': routes.get(sid, ''), 'rota_completa': ('/nova' + routes[sid]) if sid in routes else '', 'classe': e['Classe'] if e else 'Não inventariada',
        'v1': inV1, 'cor': c, 'condicao': cond.get(sid, ''), 'ops': ops, 'ops_propostas': props, 'contratos': cts, 'vt': vts,
        'visual': vis, 'impl_e3': e['Implementação'] if e else '', 'fase': fase,
        'status': {'documentado': doc, 'prototipado': proto, 'servidor': serv, 'testado': testado, 'homologado': 'Não: homologação não declarada (só a Direção homologa)'},
        'testes_prototipo': test_proto, 'pendencias': pend,
        'transferencia': TRSCR.get(sid),
        'src': [S_CAT, S_NAV, S_E3] + ([S_TR] if sid in TRSCR else []),
    })
# P-19 consta no catálogo; conferência
assert any(x['id'] == 'P-19' for x in SCREENS) and len(SCREENS) == 66
assert sum(1 for x in SCREENS if x['v1']) == 46

# ---------------------------------------------------------------- serviços compartilhados (sem tela)
_, sv = table(AFI + '/v1.2/E3_INVENTARIO_FUNCIONALIDADES_V1.md', r'^## Serviços indispensáveis', r'^## Totais')
upd = {}
for r in table(AFI + '/v1.3/E3_TELAS_AFETADAS_V1.3.md', r'^## 2\. Serviços', r'^## 3')[1]: upd[r[0]] = r[2]
for r in r14: upd[r[0]] = r[2]
SERV = []
for r in sv:
    nome = r[0]; cor = r[2]
    sub = 'especializado' in nome.lower()
    key = next((k for k in upd if k.lower()[:18] in nome.lower()), None)
    if key: cor = upd[key] + ' (reclassificado)'
    SERV.append({'nome': nome, 'base': r[1], 'cor_e3': cor.replace('**', ''), 'implementacao': r[3], 'substituido': sub, 'src': S_E3 + (', E3v13, E3v14' if key else '')})

# ---------------------------------------------------------------- fluxos (só passos documentados)
LANES = ['Professor', 'Coordenação', 'Direção', 'Serviços do Portal', 'Emusys']
def P(l, t, a, ref): return {'lane': l, 'tela': t, 'acao': a, 'ref': ref}
FLOWS = [
 {'id': 'FX-01', 'nome': 'Jornada Musical', 'resumo': 'Da matrícula vigente no Emusys à Jornada acompanhada por professor, Coordenação e Direção.', 'passos': [
   P('Emusys', '', 'Matrícula vigente, disciplina e modalidade lidas pelo conector (somente leitura)', 'INT-01; EMUSYS-A §2'),
   P('Serviços do Portal', '', 'Núcleo e etapa da Jornada pelo mapeamento institucional disciplina → núcleo e etapa (nunca por idade ou nome)', 'EMUSYS-A §2; E7A v1.6 (EN-02); PDV-06'),
   P('Serviços do Portal', '', 'Titularidade oficial do Portal: carga inicial conferida ou C-14', 'EMUSYS-A §3; E7A v1.6 (EN-08)'),
   P('Professor', 'P-02', 'Encontra os vínculos sob sua responsabilidade', 'CAT P-02; TR01'),
   P('Professor', 'P-03', 'Abre a Jornada do aluno e registra a leitura de orientação', 'TR01; ESC-13'),
   P('Coordenação', 'C-05', 'Consulta a Jornada e publica orientação geral (vista Jornada completa)', 'ESC-37; VT-14'),
   P('Professor', 'P-13', 'Linha do tempo reúne os eventos da Jornada', 'ESC-60; TR01'),
   P('Direção', 'D-01', 'Visão institucional de todos os núcleos', 'CAT D-01; E5 v1.6 (A)')]},
 {'id': 'FX-02', 'nome': 'Registro pedagógico da aula', 'resumo': 'Planejamento privado, registro da aula, Momento Atual e linha do tempo.', 'passos': [
   P('Emusys', '', 'Ocorrência de aula na agenda; o professor da aula não define titularidade', 'EMUSYS-A §2 (EN-10)'),
   P('Professor', 'P-18', 'Abre a aula pela Agenda (ou pela P-01)', 'TR01'),
   P('Professor', 'P-19', 'Planejamento privado, opcional, visível só ao autor', 'ESC-09; E5 v1.6 (E)'),
   P('Professor', 'P-04', 'Registra a aula com participação por aluno (titular)', 'ESC-01'),
   P('Professor', 'P-10', 'Substituto registra a aula do período, sem transferir titularidade', 'ESC-02; EN-09'),
   P('Professor', 'P-05', 'Nova versão do Momento Atual', 'ESC-03'),
   P('Serviços do Portal', 'P-13', 'Evento de atividade acrescentado à linha do tempo', 'ESC-60'),
   P('Coordenação', 'C-05', 'Leitura da informação pedagógica da Jornada nos seus núcleos', 'E5 v1.6 (B)')]},
 {'id': 'FX-03', 'nome': 'Pedido de apoio', 'resumo': 'Pedido do professor, fila compartilhada do núcleo e condução pela Coordenação.', 'passos': [
   P('Professor', 'P-06', 'Cria o pedido de apoio', 'ESC-10'),
   P('Coordenação', 'C-02', 'Fila compartilhada do núcleo; coordenador com o núcleo assume', 'CT-06; ESC-64 (proposta); D3'),
   P('Coordenação', 'C-03', 'Conduz: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir', 'ESC-23; ESC-24'),
   P('Coordenação', 'C-03', 'Transfere ou devolve à fila (responsável atual, com justificativa)', 'CT-07; ESC-65 (proposta)'),
   P('Direção', 'D-02', 'Reatribui a demanda quando necessário', 'CT-07; ESC-66 (proposta)'),
   P('Professor', 'P-12', 'Recebe a orientação e responde pelo fluxo da P-06', 'TR01; ESC-11; ESC-12'),
   P('Serviços do Portal', '', 'Perda de atribuição devolve as demandas à fila na mesma transação', 'CT-18; P-R4'),
   P('Direção', 'D-01', 'Identifica demandas pendentes de atribuição institucional', 'E5 v1.6 (P-R4); E3 v1.3 (D-01)')],
   'nota': 'Fluxo S4 com menção a diretora: ativação só depois da validação jurídica (E8 v1.6, C-01).'},
 {'id': 'FX-04', 'nome': 'Nivelamento e MISA', 'resumo': 'Ciclo de nivelamento, revisão pelo professor, validação pela Coordenação e marco consolidado.', 'passos': [
   P('Coordenação', 'C-06', 'Abre o ciclo e cria tarefas por Jornada elegível', 'ESC-26'),
   P('Professor', 'P-08', 'Revisa o mapa de nivelamento por critério', 'ESC-07'),
   P('Coordenação', 'C-08', 'Valida ou devolve a leitura (com dimensão) e orienta', 'ESC-28; ESC-25'),
   P('Coordenação', 'C-08', 'Valida ou devolve exceção "Não aplicável"', 'ESC-29'),
   P('Serviços do Portal', 'P-13', 'Marco consolidado gerado pela validação formal (um por validação)', 'CT-12; CF-23; VT-13'),
   P('Professor', 'P-16', 'Jornadas IM1 a IM3: observação MISA (único local de criação)', 'CT-13; ESC-08'),
   P('Coordenação', 'C-08', 'Consulta a leitura MISA da P-16', 'CAT C-08; CT-13'),
   P('Coordenação', 'C-06', 'Atualiza prazo, encerra ou reabre o ciclo', 'ESC-27')],
   'nota': 'MISA: uso definitivo depois da homologação formal da Coordenação (E8 v1.6, B-02).'},
 {'id': 'FX-05', 'nome': 'Relatório semestral', 'resumo': 'Elaboração, revisão por bloco, aprovação, entrega e retificação.', 'passos': [
   P('Coordenação', 'C-06', 'Ciclo de relatórios', 'CAT C-06; ESC-26'),
   P('Professor', 'P-09', 'Salva ou reenvia a versão do relatório', 'ESC-04'),
   P('Coordenação', 'C-07', 'Aprova a versão ou solicita ajuste por bloco', 'ESC-05; ESC-58'),
   P('Coordenação', 'C-07', 'Registra a entrega à família (falha registrada como falha)', 'ESC-06'),
   P('Professor', 'P-09', 'Solicita retificação de relatório aprovado, com justificativa', 'CT-19; ESC-77 (proposta)'),
   P('Coordenação', 'C-07', 'Decide a solicitação e revisa a nova versão', 'CT-19; ESC-78 (proposta); VT-20')]},
 {'id': 'FX-06', 'nome': 'Núcleo Singular', 'resumo': 'Acompanhamento transversal em três níveis; troca efetiva no Nível 3.', 'passos': [
   P('Coordenação', 'C-11', 'Abre e mantém o acompanhamento Singular e registra o nível de suporte', 'ESC-35; E7A v1.6 (EN-21)'),
   P('Coordenação', 'C-11', 'Nível 1: a Coordenação organiza; o aluno segue com o professor regular', 'DMv5 §4; E1 v1.6'),
   P('Coordenação', 'C-11', 'Nível 2: Conselho abre a discussão e disponibiliza o recorte', 'CT-20; ESC-79 (proposta); GOV-04'),
   P('Coordenação', 'C-11', 'Participantes registram contribuições no recorte', 'CT-20; ESC-80 (proposta)'),
   P('Coordenação', 'C-11', 'Coordenador responsável registra síntese e encaminhamentos e encerra', 'CT-20; ESC-81 (proposta); A-02'),
   P('Direção', 'C-11', 'Acompanha o Conselho (leitura)', 'E5 v1.6'),
   P('Coordenação', 'C-14', 'Nível 3: troca efetiva do professor formalizada pela Coordenação', 'CT-10; ESC-36'),
   P('Professor', 'P-04', 'Novo titular registra com natureza "Atendimento Singular" e nível de suporte', 'CT-09; VT-15'),
   P('Coordenação', 'C-11', 'Continua acompanhando o caso depois da troca', 'CT-10; VT-11')],
   'nota': 'Nível 3: uso definitivo depois da homologação formal da Coordenação (E8 v1.6, B-01). Reabertura da discussão: fora da V1.0.'},
 {'id': 'FX-07', 'nome': 'Experiências musicais (indicações)', 'resumo': 'Indicação pelo professor e decisão com justificativa interna separada da devolutiva.', 'passos': [
   P('Professor', 'P-07', 'Indica o aluno para uma experiência musical ou para o Recital', 'ESC-14'),
   P('Coordenação', 'C-09', 'Decide: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar', 'ESC-30; CT-01'),
   P('Coordenação', 'C-09', 'Justificativa interna (C1) e devolutiva em campos distintos', 'CT-01; D1'),
   P('Professor', 'P-07', 'Vê só a devolutiva', 'CT-01'),
   P('Direção', 'C-09', 'Lê e escreve justificativa e devolutiva', 'E5 v1.6 (D1)')]},
 {'id': 'FX-08', 'nome': 'Recital Larmonia', 'resumo': 'Edição, apresentações, realização, exportação, encerramento e retificação.', 'passos': [
   P('Coordenação', 'C-12', 'Cria a edição do Recital', 'CT-11; ESC-70 (proposta); D5'),
   P('Professor', 'P-07', 'Indica e registra apresentação (repertório)', 'ESC-14; ESC-16'),
   P('Coordenação', 'C-12', 'Decide a indicação e organiza apresentações', 'ESC-30; ESC-16; CT-01'),
   P('Coordenação', 'C-12', 'Registra a realização da apresentação', 'ESC-17'),
   P('Coordenação', 'C-12', 'Exporta listas do Recital', 'ESC-62; D-PD-15'),
   P('Coordenação', 'C-12', 'Encerra a edição', 'CT-11; ESC-71 (proposta)'),
   P('Coordenação', 'C-12', 'Retifica edição encerrada, com justificativa, sem reabrir', 'CT-11; ESC-72 (proposta); P-R1'),
   P('Direção', 'C-12', 'Visão institucional da edição (leitura)', 'E5 v1.6 (D5)')]},
 {'id': 'FX-09', 'nome': 'Encontros e Sessões Musicais', 'resumo': 'Proposta entre núcleos, confirmação por núcleo, disponibilidade e confirmação dos professores.', 'passos': [
   P('Coordenação', 'C-13', 'Propõe oferta para um, vários ou todos os núcleos', 'CT-02; ESC-31; D6'),
   P('Coordenação', 'C-13', 'Coordenadores dos núcleos convidados confirmam ou recusam', 'CT-16; ESC-75 (proposta); P-R2'),
   P('Coordenação', 'C-13', 'Publica para os núcleos confirmados', 'CT-02'),
   P('Professor', 'P-07', 'Informa e altera a disponibilidade por data', 'CT-03; ESC-15'),
   P('Coordenação', 'C-13', 'Acompanha as respostas dos professores', 'CT-04'),
   P('Coordenação', 'C-13', 'Confirma a participação; retorno ao professor na P-07', 'CT-05; ESC-63 (proposta)'),
   P('Professor', 'P-07', 'Depois da confirmação, só sinaliza mudança', 'CT-17; P-R3'),
   P('Coordenação', 'C-13', 'Decide sobre a sinalização', 'CT-17; ESC-76 (proposta)'),
   P('Coordenação', 'C-13', 'Registra presença e altera situação, vagas ou data', 'ESC-33; ESC-32')]},
 {'id': 'FX-10', 'nome': 'Ocorrências e situações sensíveis', 'resumo': 'Histórico de Ocorrências Institucionais, decisão restrita, encaminhamento, impedimento e designação excepcional.', 'passos': [
   P('Direção', 'D-02', 'Registra ocorrência no Histórico de Ocorrências Institucionais, com categoria', 'CT-14; ESC-73 (proposta); 3.3'),
   P('Direção', 'D-02', 'Registra decisão institucional versionada (fundamentação C2)', 'ESC-41'),
   P('Direção', 'D-02', 'Encaminha à Coordenação, reenvia ou encerra com justificativa', 'ESC-40'),
   P('Coordenação', 'C-03', 'Confirma recebimento, registra providência, conclui ou devolve', 'ESC-39'),
   P('Direção', 'D-02', 'Registra impedimento ou autodeclaração; impedimento simultâneo', 'CT-15; ESC-74 (proposta); PS-06; A-01'),
   P('Direção', 'D-02', 'Aciona a designação excepcional e registra o desfecho', 'CT-21; ESC-83; ESC-84 (propostas)')],
   'nota': 'Fluxos sensíveis preparados com a chave desligada; ativação só depois da validação jurídica (E8 v1.6, C-01). Uso real da designação depois do A-01 assinado e do anexo A-01.1.'},
 {'id': 'FX-11', 'nome': 'Governança de acessos', 'resumo': 'Atribuições de núcleo, contas, concessões, designações, auditoria e configurações.', 'passos': [
   P('Direção', '', 'Autoriza inclusão, alteração e encerramento de núcleo de coordenador', 'PROC-01; D7; E5 v1.6'),
   P('Serviços do Portal', '', 'Gestão técnica executa o procedimento autorizado e devolve demandas no encerramento', 'PROC-01; CT-18'),
   P('Direção', '', 'Decide e registra pedido de conta; técnica executa sem atribuir competência', 'E5 v1.6 (LF-01B)'),
   P('Direção', 'D-03', 'Registra concessão extraordinária', 'ESC-42 (diverge do modelo aprovado); D14'),
   P('Direção', 'D-03', 'Registra o instrumento de designação excepcional', 'CT-21; ESC-82 (proposta)'),
   P('Direção', 'D-04', 'Consulta a auditoria central (inclui eventos do Singular e da C-03)', 'EN-32; VT-19; D-PD-06'),
   P('Direção', '', 'Autoriza configurações institucionais; técnica executa', 'E5 v1.6 (PDV-06)')]},
 {'id': 'FX-12', 'nome': 'Integração Emusys (somente leitura)', 'resumo': 'Conector isolado, minimização, reconciliação e tratamento de divergências.', 'passos': [
   P('Emusys', '', 'API v1 com cabeçalho token; 120 requisições por minuto; sem consulta incremental', 'EMUSYS-R §5'),
   P('Serviços do Portal', '', 'Conector isolado no servidor, só consultas, credencial em cofre', 'INT-01; EMUSYS-A §1'),
   P('Serviços do Portal', '', 'Minimiza antes de persistir: descarta CPF, endereço e dados financeiros', 'EMUSYS-A §2'),
   P('Emusys', '', 'Webhooks como gatilho; a consulta é a verdade de reconciliação', 'EMUSYS-A §4'),
   P('Serviços do Portal', 'C-10', 'Divergências aparecem na C-10 para conferência', 'INT-01; E5 v1.6'),
   P('Professor', 'P-14', 'Professor informa inconsistência cadastral', 'ESC-18'),
   P('Coordenação', 'C-10', 'Encaminha, confere, encerra ou reabre inconsistência', 'ESC-34'),
   P('Coordenação', 'C-14', 'Professor da disciplina no Emusys é só indício; titularidade oficial pela C-14', 'EMUSYS-A §2; PDV-02')],
   'nota': 'Integração não implementada. Nenhuma escrita no Emusys. Uso operacional depois de C-03, E-01 a E-03 e de procedimento autorizado (E9 v1.6, seção 2).'},
]
# conferência: telas citadas existem; refs ESC/CT existem
ids = {s['id'] for s in SCREENS}; escs = {o['id'] for o in OPS} | {o['id'] for o in OPS_PROP}; cts = {c['id'] for c in CT}
for fl in FLOWS:
    for p in fl['passos']:
        assert not p['tela'] or p['tela'] in ids, p
        for r in re.findall(r'(ESC-\d+|CT-\d+|PROC-01|INT-01)', p['ref']):
            assert r in escs or r in cts, (fl['id'], r)

# ---------------------------------------------------------------- arquitetura e Emusys
ARQ = {
 'componentes': [
   {'nome': 'Interface (Next.js, telas Stitch)', 'estado': 'Protótipo no navegador (sessionStorage); sem servidor', 'src': 'E3v12; DMv5 §3'},
   {'nome': 'Camada de serviços (src/server)', 'estado': 'F1.2 entregue: transação, erros padronizados, operação de referência ESC-36, consultas de escopo por núcleo. Validação da AXION pendente', 'src': 'F12VAL §3'},
   {'nome': 'Persistência (PostgreSQL, Prisma)', 'estado': 'Schema com 8 modelos e 2 migrações; não validados pelo Prisma no ambiente isolado', 'src': 'F12VAL §3'},
   {'nome': 'Identidade, MFA, contas (AU-1, LF-01B)', 'estado': 'Não implementada (F1.3, não autorizada)', 'src': 'E3v12 (serviços); DMv5 §3'},
   {'nome': 'Política central de acesso', 'estado': 'Não implementada (F1.4)', 'src': 'E3v12 (serviços); E3v14'},
   {'nome': 'Auditoria referencial', 'estado': 'Estrutura na F1.2 (validação pendente)', 'src': 'E3v12 (serviços)'},
   {'nome': 'Conector Emusys (INT-01)', 'estado': 'Não implementado. Somente leitura por restrição da aplicação', 'src': 'E3v12 (serviços); EMUSYS-A'},
   {'nome': 'Emusys (sistema administrativo externo)', 'estado': 'Externo. Fonte de matrícula, agenda e cadastro; nenhuma escrita a partir do Portal', 'src': 'EMUSYS-R; D-PD-18'},
 ],
 'limites_emusys': [
   ('Token único por escola, com acesso a todos os endpoints; não existe token só de leitura', 'EMUSYS-R §5'),
   ('Sem consulta incremental (sem filtro por data de alteração)', 'EMUSYS-R §5'),
   ('Sem histórico estruturado de vínculos; só os vigentes', 'EMUSYS-R §4'),
   ('Sem ambiente de homologação com dados fictícios', 'EMUSYS-R §5'),
   ('Limite de 120 requisições por minuto por escola e por IP; excesso devolve HTTP 429', 'EMUSYS-R §5'),
   ('Responsável da matrícula é o contratante (financeiro), não o responsável legal', 'EMUSYS-R §3; PDV-03'),
   ('Instrumento da disciplina não exposto pela API (futuro, indisponível)', 'EMUSYS-R §2'),
   ('GET /matriculas retorna o objeto completo, inclusive CPF, endereço e dados financeiros', 'EMUSYS-R §5'),
   ('Autenticação ou assinatura dos webhooks não informada', 'EMUSYS-R §5; E-01'),
   ('Registro de chamadas no fornecedor sem rotina de expurgo; mascaramento não informado', 'EMUSYS-R §5; E-02'),
 ],
}

# ---------------------------------------------------------------- plano de implementação
FASES = []
pl = rd(PKG + '/02-decisoes-e-governanca/rodadas/r13/DPD20_E5_PLANO_IMPLEMENTACAO.md')
for m in re.finditer(r'## (Fase \d) · ([^\n]+)\n\n(.*?)(?=\n## )', pl, re.S):
    rows = {r[0]: r[1] for r in [[x.strip() for x in l.strip('|').split('|')] for l in m.group(3).split('\n') if l.startswith('|')] if len(r) == 2 and r[0] not in ('Item', '---')}
    FASES.append({'fase': m.group(1), 'nome': m.group(2), **{k.lower().replace(' ', '_'): v for k, v in rows.items()}, 'src': S_PLAN})
ESTADO_FASES = {
 'Fase 0': ('Concluída (marco 592f6ad)', 'CKv5 item 5; F12VAL §2'),
 'Fase 1': ('F1.1 encerrada; F1.2 entregue e tecnicamente pendente de validação da AXION; F1.3 não autorizada', 'F12VAL; DMv5 §3'),
 'Fase 2': ('Não iniciada', 'DMv5 §3 e §7'), 'Fase 3': ('Não iniciada', 'DMv5 §3 e §7'),
 'Fase 4': ('Não iniciada', 'DMv5 §3 e §7'), 'Fase 5': ('Não iniciada', 'DMv5 §3 e §7')}
for f in FASES: f['estado'], f['estado_src'] = ESTADO_FASES[f['fase']]
SUB_F1 = [
 {'id': 'F1.1', 'nome': 'Ambiente e decisões técnicas mínimas', 'estado': 'Encerrada', 'src': 'F12VAL §2 (marcos da F1.1)'},
 {'id': 'F1.2', 'nome': 'Servidor e persistência básica', 'estado': 'Entregue; tecnicamente pendente de validação da AXION', 'src': 'F12VAL §1'},
 {'id': 'F1.3', 'nome': 'Identidade e sessões', 'estado': 'Não autorizada', 'src': 'F1DIV; DMv5 §3'},
 {'id': 'F1.4', 'nome': 'Política de acesso, impedimento e designação excepcional', 'estado': 'Não iniciada', 'src': 'DMv5 §7; F1DIV'},
 {'id': 'F1.5', 'nome': 'Nome não documentado; divergências atribuídas: DV-02, DV-03, DV-08, DV-13', 'estado': 'Não iniciada', 'src': 'F1DIV'},
]
ORDEM = [('Direção', 'Conferir e aprovar ou não o pacote; assinar o A-01'), ('AXION', 'Recebimento (Checklist v5) e validação da F1.2'), ('Direção', 'Autorizar a F1.3'),
         ('AXION', 'F1.3; F1.4 (política de acesso, impedimento, designação excepcional); F2; Fase 3 (Singular e Conselho) depois da validação pedagógica'),
         ('Em paralelo', 'Validações jurídica, pedagógica e visual; Emusys; anexo A-01.1 quando a Direção decidir'), ('Homologação', 'Só a Direção homologa')]

DATA = {'meta': {'titulo': 'Mapa Mestre da Aplicação · Portal Larmonia', 'codigo': 'MMA-01', 'data': '23/11/2026',
                 'base': 'Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11', 'commit': subprocess.check_output(['git', '-C', REPO, 'rev-parse', '--short', 'HEAD']).decode().strip(),
                 'ramo': 'fase1-fundacoes'},
        'fontes': list(SRC.values()), 'telas': SCREENS, 'servicos': SERV, 'ops': OPS, 'ops_propostas': OPS_PROP, 'contratos': CT,
        'perfis_e5': PERFIS, 'perfis_colunas': PERFIS_E5, 'permissoes': PERM, 'categorias': CATS, 'entidades': ENT, 'estados': ESTADOS, 'pendencias': E8,
        'vt': VT, 'menus': MENU, 'arestas': EDGES, 'fluxos': FLOWS, 'lanes': LANES, 'arquitetura': {**ARQ, 'limites_emusys': [{'texto': a, 'src': b} for a, b in ARQ['limites_emusys']]},
        'fases': FASES, 'sub_f1': SUB_F1, 'ordem': [{'quem': a, 'o_que': b} for a, b in ORDEM], 'totais_cor': cnt}
txt = json.dumps(DATA, ensure_ascii=False, indent=1)
# Regra do projeto: sem travessões nos textos produzidos. Duas ocorrências nas fontes (C-05 no catálogo; CSS da P-17 no TR01) são normalizadas.
TRAV = txt.count('\u2014')
txt = txt.replace(' \u2014 ', ': ').replace('\u2014', 'Não se aplica')
open(OUT, 'w', encoding='utf-8').write(txt)
print('travessoes normalizados', TRAV)
print('telas', len(SCREENS), 'v1', sum(s['v1'] for s in SCREENS), 'ops', len(OPS), 'prop', len(OPS_PROP), 'ct', len(CT), 'perm', len(PERM), 'arestas', len(EDGES),
      'doc', sum(e['tipo'] == 'documentada' for e in EDGES), 'cod', sum(e['tipo'] == 'codigo' for e in EDGES), 'fluxos', len(FLOWS), 'passos', sum(len(f['passos']) for f in FLOWS), 'fases', len(FASES), 'E8', len(E8), 'serv', len(SERV), cnt)
