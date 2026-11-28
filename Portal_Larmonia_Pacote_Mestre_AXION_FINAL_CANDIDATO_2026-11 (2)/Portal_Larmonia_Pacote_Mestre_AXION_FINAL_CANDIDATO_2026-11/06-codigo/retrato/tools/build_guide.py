import json
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'
OUT.mkdir(exist_ok=True)
screens=json.loads((ROOT/'tools/screens.json').read_text())
site=''
manifest=ROOT/'tools/site_url.txt'
if manifest.exists():site=manifest.read_text().strip()

intro='O Portal Larmonia reúne a Jornada Musical dos alunos e o Desenvolvimento Docente MIL em uma aplicação responsiva. A proposta organiza as telas por perfil, preserva os dez fluxos institucionais e apresenta separadamente o funcionamento de cada área. O professor encontra o aluno e realiza a ação necessária; a Coordenação acompanha prioridades; a Direção decide exceções e cuida da governança.'
scope='As telas de expansão da Jornada e de Desenvolvimento Docente mostram o desenho previsto para fases posteriores. Esta proposta de interface não representa liberação operacional do sistema existente. Nomes, horários, contagens, presenças e situações são ilustrativos; os envios e decisões do protótipo são simulados.'
principles=[
('Acesso pelo navegador','A decisão posterior de aplicação web responsiva prevalece sobre a hipótese inicial de PWA. Não se promete instalação nem trabalho offline completo nesta fase.'),
('Uma jornada por modalidade','A pessoa pode ter matrículas e jornadas diferentes. Os níveis não são reunidos em um nível geral do aluno.'),
('Emusys como origem administrativa','Cadastro, matrícula, situação, modalidade, agenda e vínculos vêm do Emusys. O Portal sinaliza divergências e preserva sua própria memória pedagógica.'),
('Leitura pedagógica fiel','Na Iniciação Musical, MISA orienta a aula; evolução individual usa referências descritivas sem níveis. Instrumentos usam Conteúdo Musical e Conteúdo Técnico. A Base preserva os cinco níveis por instrumento com mediação lúdica.'),
('Histórico e decisão humana','Revisões e decisões preservam autoria, vigência e versões. O sistema organiza informação; professores, Coordenação e Direção realizam as leituras e decisões conforme seus papéis.'),
('Professor no celular','A navegação principal possui Início, Alunos, Agenda, Pendências e Menu completo. Registrar aula é a ação principal da jornada; os fluxos institucionais não viram dez formulários no menu.')]
flows=[
('F01','Carteira e inconsistência','P-01, P-02, P-03, P-14, C-04, C-05, C-10, A-01, T-02'),
('F02','Momento Atual e versões','P-03, P-05, P-13, S-09'),
('F03','Registros observáveis','P-04, P-13, S-10'),
('F04','MISA e Nivelamento MIL','P-08, P-16, P-17, C-06, C-08, T-03'),
('F05','Relatório semestral','P-09, C-06, C-07'),
('F06','Continuidade e substituição','P-10, P-13, C-14, D-03, T-02'),
('F07','Apoio e intercorrências','P-06, P-12, C-02, C-03, C-11, D-02'),
('F08','Experiências musicais','P-07, C-09, C-12, C-13'),
('F09','Central e acompanhamento','P-01, P-11, P-12, C-01, C-02, C-06, D-01, S-02'),
('F10','Governança e recuperação','D-02 a D-05, S-01 a S-10, A-01, T-01 a T-04'),
('M02','Desenvolvimento Docente MIL','F-01 a F-12')]
sources=[
'Portal Larmonia — Arquitetura Funcional Completa, disponibilizada em 03/08/2026. Base dos IDs P, C, D e S, da navegação, das quatro ações e dos estados.',
'Planejamento dos dois grandes módulos pedagógicos — Jornada Musical e Desenvolvimento Docente MIL, versão de 26/07/2026. Base das expansões, do módulo formativo e da distinção entre presença, aprendizagem e aplicação.',
'Guia Passo a Passo de Retomada do Portal Larmonia, 14/08/2026. Referência posterior para domínio de matrícula e jornada, MISA, duas dimensões, Base, Não aplicável, autoria, integração e limites da fase.',
'README Módulo 01 Jornada Musical, atualizado em 13/08/2026. Confirma a opção por aplicação web responsiva, sem PWA nesta fase. Não foi usado para declarar o estado atual do repositório.',
'Portal Larmonia — Rotas da API Emusys, documento recuperado em 28/08/2026. Referência para a integração administrativa em somente leitura. Não houve conexão à API nesta proposta.',
'Promessa, Missão, Visão e Valores; Posicionamento da Marca Larmonia 2026; Fundamentos da Experiência Larmonia; Diretrizes de Tom de Voz; MIL Parte 1. Referências de identidade e experiência.',
'VIOLINO — Níveis Corrigidos; BASE MUSICAL — Níveis Corrigidos; GUITARRA — Níveis Corrigidos. Referências das amostras visuais. A tela não substitui a carga completa das matrizes de todas as modalidades.',
'Orientação institucional recente do Recital: 9, 10 e 11 de outubro de 2026, Sesc Cajuína, e duração de até três minutos por canção. Os participantes e repertórios da interface são ilustrativos.'
]

md=['# Portal Larmonia — Guia das telas e funcionalidades','',intro,'',scope,'','## Como navegar','',
'Abra o protótipo, selecione o perfil no topo e use **63 telas** para abrir o catálogo completo. Cada tela tem um código que corresponde à explicação deste guia. A opção **Guia funcional** mostra as explicações fora da interface. Os ícones de celular e computador alternam a composição.','',
'## Decisões preservadas','']
for title,text in principles:md+=['### '+title,'',text,'']
md+=['## Cobertura dos fluxos','', '| Fluxo | Finalidade | Telas |','|---|---|---|']
for row in flows:md+=['| '+' | '.join(row)+' |']
md+=['','## Explicações por tela','']
for s in screens:md += [f"### {s['id']} — {s['title']}",'',f"**Perfil:** {s['role']} · **Área:** {s['module']} · **Fluxo:** {s['flow']}",'',f"**Finalidade.** {s['purpose']}",'',f"**Funcionalidades.** {s['features']}",'',f"**Regras e limites.** {s['rules']}",'']
md+=['## Fontes e precedência','']+sources+['','As orientações posteriores de retomada prevalecem quando corrigem hipóteses anteriores. O escopo visual completo não significa que as fases posteriores já estejam em operação.','',
'## O que está disponível nesta proposta','',
'Navegação entre as 63 telas; alternância de perfis de demonstração; composição móvel e desktop; busca em alunos, situações e guia; filtros; fluxos guiados; campos condicionais; revisão antes da confirmação; exemplos de histórico e de rascunhos na sessão.','',
'Autenticação real, permissões no servidor, sincronização com Emusys, mensagens, anexos reais, geração oficial de relatórios, auditoria persistente e recuperação operacional dependem da implementação do produto. As ações do protótipo não executam essas operações.','',
'A paleta usa Azul Larmonia #5F7FBA, Laranja #DE993C, Amarelo #EDCC5B e Vermelho #CE5556, com tons derivados para legibilidade. O nome tipográfico na interface é uma composição de protótipo e pode receber o arquivo oficial da marca na implementação.']
mdtext='\n'.join(md)
(ROOT/'dist/Guia_Funcional_Portal_Larmonia.md').write_text(mdtext)
(OUT/'Guia_Funcional_Portal_Larmonia.md').write_text(mdtext)

d=Document();sec=d.sections[0];sec.page_height=Inches(11.69);sec.page_width=Inches(8.27)
sec.top_margin=Inches(.67);sec.bottom_margin=Inches(.62);sec.left_margin=Inches(.76);sec.right_margin=Inches(.76)
for style in ['Normal','Title','Subtitle','Heading 1','Heading 2','Heading 3']:
 st=d.styles[style];st.font.name='Calibri';st.font.color.rgb=RGBColor(0,0,0)
normal=d.styles['Normal'];normal.font.size=Pt(10.5);normal.paragraph_format.space_after=Pt(7);normal.paragraph_format.line_spacing=1.08
d.styles['Title'].font.size=Pt(29);d.styles['Title'].paragraph_format.space_after=Pt(13)
d.styles['Heading 1'].font.size=Pt(20);d.styles['Heading 1'].paragraph_format.space_after=Pt(12)
d.styles['Heading 2'].font.size=Pt(14);d.styles['Heading 2'].paragraph_format.space_before=Pt(12);d.styles['Heading 2'].paragraph_format.space_after=Pt(7)
d.styles['Heading 3'].font.size=Pt(11)
d.core_properties.title='Portal Larmonia Guia das telas e funcionalidades'
d.core_properties.subject='63 telas e explicações funcionais dos módulos pedagógicos'
d.core_properties.author='Larmonia'
# Footer makes a long reference guide easier to navigate.
footer=sec.footer.paragraphs[0];footer.paragraph_format.space_before=Pt(0)
run=footer.add_run('PORTAL LARMONIA  |  GUIA FUNCIONAL                                      ');run.font.size=Pt(8);run.font.color.rgb=RGBColor.from_string('64748B')
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)
def p(text,boldlead=None):
 para=d.add_paragraph()
 if boldlead:para.add_run(boldlead+' ').bold=True
 para.add_run(text);return para
def newpage(title):d.add_page_break();d.add_heading(title,1)
def tabular(headers,rows,widths):
 t=d.add_table(rows=1,cols=len(headers));t.autofit=False
 for c,w in zip(t.columns,widths):c.width=Inches(w)
 for i,h in enumerate(headers):t.rows[0].cells[i].text=h
 for row in rows:
  for c,text in zip(t.add_row().cells,row):c.text=text
 for ri,row in enumerate(t.rows):
  for ci,cell in enumerate(row.cells):
   cell.width=Inches(widths[ci]);pr=cell._tc.get_or_add_tcPr();b=OxmlElement('w:tcBorders')
   for edge in ['top','left','bottom','right']:
    el=OxmlElement('w:'+edge);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');b.append(el)
   pr.append(b);shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'233956' if ri==0 else ('F1F4F8' if ri%2==0 else 'FFFFFF'));pr.append(shade)
   for para in cell.paragraphs:
    para.paragraph_format.space_after=Pt(6);para.paragraph_format.space_before=Pt(6)
    for r in para.runs:r.font.size=Pt(9);r.font.color.rgb=RGBColor.from_string('FFFFFF' if ri==0 else '000000');r.bold=ri==0
  trpr=row._tr.get_or_add_trPr();cant=OxmlElement('w:cantSplit');trpr.append(cant)
 t.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
 return t

d.add_paragraph('Portal Larmonia',style='Title')
d.add_paragraph('Guia das telas e funcionalidades',style='Subtitle')
p('63 telas  •  Jornada Musical  •  Desenvolvimento Docente MIL')
p(intro);p(scope)
d.add_heading('Como usar este guia',2)
p('Escolha um perfil no topo do protótipo. Abra o catálogo 63 telas para consultar qualquer interface. Cada código do catálogo corresponde a uma explicação neste documento. O guia funcional também fica disponível em uma área separada do protótipo.')
p('Na área do professor, comece por Início, abra a ficha e percorra as quatro ações. Na Coordenação, comece pela Central. Use Direção para conferir decisões sensíveis, acessos, auditoria e regras.')
d.add_heading('Organização da proposta',2)
tabular(['Área','Quantidade'],[['Professor e variações pedagógicas','17'],['Coordenação e expansões','14'],['Direção','5'],['Acesso e estados compartilhados','10'],['Atendimento e administração técnica','5'],['Desenvolvimento Docente MIL','12']],[5.2,1.5])

newpage('Decisões que orientam as telas')
for t,txt in principles:d.add_heading(t,2);p(txt)
newpage('Mapa de cobertura funcional')
p('Os dez fluxos aprovados aparecem distribuídos por tarefas e contextos. Eles não ocupam o menu do professor como dez formulários independentes. M02 identifica o segundo módulo pedagógico previsto.')
tabular(['Fluxo','Finalidade','Telas relacionadas'],flows,[.52,1.85,4.35])
p('As telas C11 a C14 detalham expansões da Jornada. As telas F01 a F12 detalham o Desenvolvimento Docente. Os IDs da arquitetura original foram preservados; os códigos adicionais organizam os desdobramentos necessários à proposta.',boldlead='Leitura das fases')

for start in range(0,len(screens),3):
 newpage('Telas e funcionalidades')
 for s in screens[start:start+3]:
  d.add_heading(s['id'].replace('-','')+' '+s['title'],2)
  meta=p(f"Perfil {s['role']}  |  {s['module']}  |  {s['flow']}")
  for r in meta.runs:r.font.size=Pt(9);r.font.color.rgb=RGBColor.from_string('596579')
  p(s['purpose'],boldlead='Finalidade')
  p(s['features'],boldlead='Funcionalidades')
  p(s['rules'],boldlead='Regras e limites')

newpage('Roteiros para revisar a experiência')
for t,txt in [
 ('Rotina do professor','P01 → P02 → P03 → P04. Registre uma observação, revise e confirme. Consulte o resultado no histórico P13. Experimente Dificuldade recorrente para chegar ao pedido de apoio com o conteúdo reaproveitado.'),
 ('Apoio com continuidade','P06 → C02 → C03 → P12. Confira o pedido, assuma o acompanhamento, oriente com prazo e registre o retorno do professor. A mesma situação deve preservar o contexto e a responsabilidade.'),
 ('Relatório semestral','P09 → C07 → P09 → C07. Confira a revisão por cinco blocos, a devolução contextual, a aprovação da versão e a entrega autorizada.'),
 ('Diferenças pedagógicas','Compare P16, P17 e P08. MISA não exibe nível. Base mantém mediação lúdica e progressão do instrumento. Nivelamento separa Conteúdo Musical de Conteúdo Técnico.'),
 ('Troca de professor','C14 → P10 → D03 → P13. Confira período e escopo do substituto, resumo reaproveitado, distribuição de pendências e autoria do histórico.'),
 ('Formação que chega à prática','F01 → F06 → F07 → F08 → F09 → F10. Observe a distinção entre concluir um material, demonstrar aprendizagem e aplicar uma estratégia com revisão humana.')]:d.add_heading(t,2);p(txt)
p('Nas ações demonstrativas, a confirmação altera somente o estado da proposta. A implementação real precisa comprovar esses comportamentos com autorização no servidor, persistência, integração, versionamento e testes próprios.',boldlead='Limite operacional')

newpage('Fontes e escopo de implementação')
for src in sources:p(src)
d.add_heading('Precedência e limites',2)
p('As orientações posteriores do Guia de Retomada prevalecem quando corrigem hipóteses anteriores, especialmente PWA, MISA, dimensões, Base e origem administrativa. O protótipo não audita nem altera o código ou o banco do Portal existente.')
p('As matrizes visuais são amostras de estrutura, com referência consultada para Violino, Base e Guitarra. A carga integral dos itens, todas as modalidades e a homologação curricular permanecem requisitos da implementação. Não há diagnóstico, classificação automática, ranking ou promoção automática de nível.')
p('Login, permissões no servidor, integração Emusys, envio de mensagens, anexos reais, auditoria persistente, relatórios oficiais e recuperação operacional não são executados nesta proposta. Datas e contagens configuráveis não constituem novos compromissos da escola.')

for el in d.element.xpath('//w:pBdr'):
 el.getparent().remove(el)
for el in d.styles.element.xpath('//w:pBdr'):
 el.getparent().remove(el)
path=OUT/'Guia_Funcional_Portal_Larmonia.docx';d.save(path)
(ROOT/'dist'/path.name).write_bytes(path.read_bytes())
print(json.dumps({'docx':str(path),'screens':len(screens),'words':len(mdtext.split())},ensure_ascii=False))
