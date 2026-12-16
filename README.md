# Painel de Medicação — Atividade B

IFPI · Programação para Internet II (TEC.1052) · 2026.2 · Prof. Rogério Silva
Aluno: Luiz Felipe de Lima Silva Tavares da Costa ([@luizfelipettavares](https://github.com/luizfelipettavares))

CRUD reativo de **MedicationOrder**, o quadro de medicação ao lado do leito. A arquitetura é a mesma da Semana 01: Express + TypeScript + SQLite com SQL parametrizado, sem ORM, e um frontend em JS puro separado em estado → renderização → comunicação.

## Como rodar

```bash
node -v            # 22 ou maior
npm install
npm run db:reset   # cria database/prontuario.db com 3 prescrições fictícias
npm run dev        # http://localhost:3000
```

Em outro terminal, com o servidor de pé:

```bash
npm run check      # TypeScript sem erros
npm run checklist  # confere a API e a regra do fetch (scripts/checklist.sh)
```

O `requests.http` (extensão REST Client) traz os mesmos casos para rodar um por um.

## Contrato da API

| Rota | Sucesso | Falha | Significado clínico |
|---|---|---|---|
| `GET /api/medications` | 200 `[MedicationOrder]` | — | ver o quadro inteiro |
| `POST /api/medications` | 201 `MedicationOrder` | 400 `{ error }` | médico prescreveu |
| `GET /api/medications/:id` | 200 `MedicationOrder` | 404 `{ error }` | abrir uma prescrição |
| `DELETE /api/medications/:id` | 204 sem corpo | 404 `{ error }` | suspender a prescrição |

Validação no `POST`: `patientName`, `medicationName`, `dosage`, `route` e `scheduledAt` são obrigatórios. `route` precisa ser Oral, Intravenosa ou Intramuscular, e `scheduledAt` precisa estar em `AAAA-MM-DDTHH:MM`. `notes` é opcional: string vazia é gravada como `NULL`, porque vazio não é a mesma coisa que ausência de dado.

## O que foi implementado, passo a passo

| Passo | Backend (`src/server.ts`) | Frontend (`public/js`) |
|---|---|---|
| 1 — Listar | `GET /api/medications` e `toMedicationJson` (snake_case → camelCase) | — |
| 2 — Listar | — | `listMedications` (api) · `setMedications` (state) · `renderMedicationList` (render) · `start()` com o primeiro render antes do `await` (app) |
| 3 — Criar | `POST` com `validateMedicationInput`, `INSERT` parametrizado e busca pelo `lastInsertRowid` → 201 | `createMedication` · `addMedication` (imutável) · botão desabilitado durante o envio · erro do backend mostrado no formulário |
| 4 — Obter um | `GET /:id` → `.get()` devolve `undefined` → 404 | delegação de clique no `<ul>` · `selectMedication` · **nova chamada** `getMedication(id)` · `setMedicationDetail` · `clearSelection` · `renderDetail` com o botão Fechar e o 404 tratado |
| 5 — Remover | `DELETE /:id` confere a existência antes (404) e responde `204` com `.send()` | `removeMedication` (sem `.json()` no 204) · `removeMedicationFromState` · delegação no `#detail-panel` |

Decisões que valem explicar:

- **O detalhe vem de uma nova chamada à API.** O registro devolvido por `GET /:id` substitui a versão da lista em `setMedicationDetail`. Assim o painel mostra o dado do servidor e o registro continua guardado num lugar só, já que `selectedMedication` é derivado de `selectedId`.
- **Delegação de evento.** A lista e o painel são redesenhados a cada render, então existe um listener no contêiner, e não um por cartão. Os cartões também abrem com Enter ou Espaço, porque têm `tabindex`.
- **Uma lista de colunas (`SELECT_COLUMNS`).** As três consultas usam a mesma lista de colunas, e mudar a tabela significa mudar um lugar só.

## Checklist final (slide 33)

| # | Item | Situação |
|---|---|---|
| 1 | GET /api/medications devolve os registros do banco | ✅ |
| 2 | A lista aparece na tela, vinda da API | ✅ |
| 3 | Cadastrar pelo formulário grava no banco e atualiza a lista | ✅ |
| 4 | Clicar num cartão mostra o detalhe, buscado por nova chamada | ✅ |
| 5 | GET .../9999 devolve 404, e a tela trata esse caso | ✅ |
| 6 | Suspender remove do banco, atualiza a lista, servidor responde 204 | ✅ |
| 7 | Nenhum fetch fora de api.js | ✅ |
| 8 | Reiniciar o servidor (Ctrl+C + npm run dev): os dados continuam lá | ✅ |

Evidência: saída de `npm run checklist` com o servidor recém-resetado.

```
ok     GET  /api/health  (HTTP 200)
ok     GET  /api/medications (lista)  (HTTP 200)
ok     lista em camelCase (patientName)
ok     GET  /api/medications/1  (HTTP 200)
ok     GET  /api/medications/9999 -> 404  (HTTP 404)
ok     POST /api/medications criou id 4
ok     POST sem patientName -> 400  (HTTP 400)
ok     POST horário fora do formato -> 400  (HTTP 400)
ok     POST via inválida -> 400  (HTTP 400)
ok     DELETE /api/medications/4 -> 204  (HTTP 204)
ok     204 sem corpo
ok     DELETE de novo o mesmo id -> 404  (HTTP 404)
ok     GET  /api/medications/4 depois -> 404  (HTTP 404)
ok     Bônus: ?patientName=Ana  (HTTP 200)
ok     filtro devolveu só a paciente Ana
ok     nenhum fetch fora de api.js

CHECKLIST VERDE
```

A parte da tela (itens 2 a 6) foi testada no navegador. Com a página aberta, carregam 3 cartões e o contador mostra 3. Cadastrar com o formulário vazio mostra "patientName é obrigatório.", e cadastrar com tudo preenchido leva o contador para 4 sem recarregar a página. Clicar num cartão dispara `GET /api/medications/4` e abre o painel, e o botão Fechar esconde o painel de novo. Um id removido por fora mostra "Prescrição não encontrada." no painel. Suspender dispara `DELETE` e recebe 204, o contador volta para 3 e o painel fecha. Não houve nenhum erro no console. Para o item 8, o servidor foi reiniciado e a lista voltou igual.

## Desafios bônus

**Bônus 1, filtro por paciente.** `GET /api/medications?patientName=Ana` filtra no SQL com `WHERE patient_name LIKE ?`, passando `%Ana%` como parâmetro. A entrada do usuário nunca é concatenada no SQL.

**Bônus 2, por que ordenar no SQL e não no JavaScript.** Ordenamos com `ORDER BY scheduled_at ASC` no SQL porque o banco é a fonte da verdade e já entrega os dados prontos. Qualquer cliente da API recebe a mesma ordem, o banco pode usar índice e o frontend continua sem decidir nada.

## Autoavaliação e pergunta de saída

Ver [AUTOAVALIACAO.md](AUTOAVALIACAO.md). O uso de IA está declarado em [IA.md](IA.md).
