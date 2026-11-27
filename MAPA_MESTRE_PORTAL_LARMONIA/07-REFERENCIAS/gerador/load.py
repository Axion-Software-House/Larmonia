import sys,json
sys.path.insert(0,'/home/claude/afi/gen')
ns={}
exec(open('/home/claude/afi/gen/ops.py').read(),ns)
F=ns['F']
src=open('/home/claude/afi/gen/ct_v16.py').read().split("print(gerar16(")[0]
ns2={}
import os; os.chdir('/home/claude/afi/gen')
exec(src,ns2)
C=ns2['C']
