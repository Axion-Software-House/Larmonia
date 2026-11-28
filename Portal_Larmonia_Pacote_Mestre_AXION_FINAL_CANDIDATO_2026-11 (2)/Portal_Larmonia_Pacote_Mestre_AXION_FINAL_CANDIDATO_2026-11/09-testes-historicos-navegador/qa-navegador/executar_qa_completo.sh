#!/bin/bash
# Executa todo o QA de navegador contra o build servido em http://localhost:4180/nova.
# Uso (a partir desta pasta): bash executar_qa_completo.sh [pasta-de-logs]
# Pré-requisito: (cd ../codigo && npm ci && npm run build) e
#   python3 -m http.server 4180 -d ../codigo/dist &
LOG=${1:-logs-qa}; mkdir -p "$LOG" shots4 shots5 shots6
# Correção 3: qa-state-c02.json é fixa (prazos relativos a 14/09/2026, data de referência do Portal);
# o QA não regrava mais arquivos do pacote.
for q in qa_p04_06 qa_p07_09 qa_p10_12 qa_p13_15 qa_p16_19 qa_base_c qa_base_c_final qa_c01 qa_c02_c03 qa_c04_c05 \
         qa_c06_c07 qa_refino_c06_c07 qa_c08 qa_c09 qa_c10 qa_c11 qa_c12 qa_c13 qa_c14 qa_aud23 qa_titularidade qa_temporal qa_identidade qa_d01 qa_d02 qa_d03 qa_d04; do
  timeout 900 python3 $q.py > "$LOG/$q.log" 2>&1
  echo "$q: $(tail -n1 "$LOG/$q.log") falhas=$(grep -c '^FAIL' "$LOG/$q.log")"
done
