#!/usr/bin/env bash
# ============================================================
# Checklist da API (slide 33) — roda contra o servidor de pé.
# Uso:  npm run db:reset && npm run dev   (em outro terminal)
#       bash scripts/checklist.sh
# ============================================================
set -u
HOST="${HOST:-http://localhost:3000}"
FALHAS=0

confere() { # descricao  status_esperado  status_obtido
  if [ "$2" = "$3" ]; then
    echo "ok     $1  (HTTP $3)"
  else
    echo "FALHOU $1  (esperado $2, veio $3)"
    FALHAS=$((FALHAS + 1))
  fi
}

status() { curl -s -o /tmp/checklist-corpo -w '%{http_code}' "$@"; }
JSON='Content-Type: application/json'

confere "GET  /api/health"                         200 "$(status "$HOST/api/health")"
confere "GET  /api/medications (lista)"            200 "$(status "$HOST/api/medications")"
grep -q '"patientName"' /tmp/checklist-corpo \
  && echo "ok     lista em camelCase (patientName)" \
  || { echo "FALHOU lista sem camelCase"; FALHAS=$((FALHAS + 1)); }
confere "GET  /api/medications/1"                  200 "$(status "$HOST/api/medications/1")"
confere "GET  /api/medications/9999 -> 404"        404 "$(status "$HOST/api/medications/9999")"

CRIADO=$(curl -s -H "$JSON" -d '{"patientName":"Igor Bastos Teixeira","medicationName":"Amoxicilina","dosage":"875mg","route":"Oral","scheduledAt":"2026-09-10T18:00"}' "$HOST/api/medications")
ID=$(echo "$CRIADO" | sed -E 's/.*"id":([0-9]+).*/\1/')
[ -n "$ID" ] && echo "ok     POST /api/medications criou id $ID" \
  || { echo "FALHOU POST não devolveu id"; FALHAS=$((FALHAS + 1)); }

confere "POST sem patientName -> 400"              400 "$(status -H "$JSON" -d '{"medicationName":"X","dosage":"1mg","route":"Oral","scheduledAt":"2026-09-10T18:00"}' "$HOST/api/medications")"
confere "POST horário fora do formato -> 400"      400 "$(status -H "$JSON" -d '{"patientName":"T","medicationName":"X","dosage":"1mg","route":"Oral","scheduledAt":"10/09/2026 18:00"}' "$HOST/api/medications")"
confere "POST via inválida -> 400"                 400 "$(status -H "$JSON" -d '{"patientName":"T","medicationName":"X","dosage":"1mg","route":"Nasal","scheduledAt":"2026-09-10T18:00"}' "$HOST/api/medications")"

confere "DELETE /api/medications/$ID -> 204"       204 "$(status -X DELETE "$HOST/api/medications/$ID")"
[ -s /tmp/checklist-corpo ] \
  && { echo "FALHOU 204 veio com corpo"; FALHAS=$((FALHAS + 1)); } \
  || echo "ok     204 sem corpo"
confere "DELETE de novo o mesmo id -> 404"         404 "$(status -X DELETE "$HOST/api/medications/$ID")"
confere "GET  /api/medications/$ID depois -> 404"  404 "$(status "$HOST/api/medications/$ID")"

confere "Bônus: ?patientName=Ana"                  200 "$(status "$HOST/api/medications?patientName=Ana")"
[ "$(grep -o '"id"' /tmp/checklist-corpo | wc -l | tr -d ' ')" = "1" ] \
  && echo "ok     filtro devolveu só a paciente Ana" \
  || { echo "FALHOU filtro por paciente"; FALHAS=$((FALHAS + 1)); }

if grep -rn "fetch(" public/js --include='*.js' | grep -v '^public/js/api.js' >/dev/null; then
  echo "FALHOU existe fetch fora de api.js"; FALHAS=$((FALHAS + 1))
else
  echo "ok     nenhum fetch fora de api.js"
fi

echo
[ "$FALHAS" -eq 0 ] && echo "CHECKLIST VERDE" || { echo "$FALHAS item(ns) falharam"; exit 1; }
