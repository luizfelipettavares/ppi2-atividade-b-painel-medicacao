/**
 * ============================================================
 * Painel de Medicacao - Servidor HTTP
 * ============================================================
 * Rota de saude, servidor estatico e as quatro rotas do CRUD
 * de MedicationOrder: listar, criar, obter um e remover (suspender).
 */
import express from "express";
import { db } from "./database";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

// ============================================================
// Tipos e funções auxiliares
// ============================================================

/** Formato da linha como vem do SQLite (snake_case). */
type MedicationRow = {
  id: number;
  patient_name: string;
  medication_name: string;
  dosage: string;
  route: string;
  scheduled_at: string;
  notes: string | null;
};

/** Mesmas colunas em todas as consultas: um lugar só para mudar. */
const SELECT_COLUMNS = `SELECT id, patient_name, medication_name, dosage,
                               route, scheduled_at, notes
                          FROM medication_orders`;

const ALLOWED_ROUTES = ["Oral", "Intravenosa", "Intramuscular"];
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Traduz snake_case (banco) -> camelCase (JSON da API). */
function toMedicationJson(row: MedicationRow) {
  return {
    id: row.id,
    patientName: row.patient_name,
    medicationName: row.medication_name,
    dosage: row.dosage,
    route: row.route,
    scheduledAt: row.scheduled_at,
    notes: row.notes,
  };
}

function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim() === "";
}

/** Devolve a mensagem do primeiro problema encontrado, ou null se está tudo certo. */
function validateMedicationInput(body: unknown): string | null {
  if (typeof body !== "object" || body === null) {
    return "Corpo da requisição deve ser um JSON.";
  }
  const input = body as Record<string, unknown>;

  if (isBlank(input.patientName)) return "patientName é obrigatório.";
  if (isBlank(input.medicationName)) return "medicationName é obrigatório.";
  if (isBlank(input.dosage)) return "dosage é obrigatório.";
  if (isBlank(input.route)) return "route é obrigatório.";
  if (!ALLOWED_ROUTES.includes(String(input.route).trim())) {
    return `route deve ser uma de: ${ALLOWED_ROUTES.join(", ")}.`;
  }
  if (isBlank(input.scheduledAt)) return "scheduledAt é obrigatório.";
  if (!ISO_DATE_TIME.test(String(input.scheduledAt).trim())) {
    return "scheduledAt deve estar no formato AAAA-MM-DDTHH:MM.";
  }
  if (input.notes !== undefined && input.notes !== null && typeof input.notes !== "string") {
    return "notes deve ser texto.";
  }
  return null;
}

function findMedicationById(id: string): MedicationRow | undefined {
  return db.prepare(`${SELECT_COLUMNS} WHERE id = ?`).get(id) as MedicationRow | undefined;
}

// ============================================================
// PASSO 1 — GET /api/medications
// Bônus 1: ?patientName=Ana filtra no SQL com LIKE (parametrizado).
// ============================================================
app.get("/api/medications", (request, response) => {
  const patientName = request.query.patientName;

  let rows: MedicationRow[];
  if (typeof patientName === "string" && patientName.trim() !== "") {
    rows = db
      .prepare(`${SELECT_COLUMNS} WHERE patient_name LIKE ? ORDER BY scheduled_at ASC`)
      .all(`%${patientName.trim()}%`) as MedicationRow[];
  } else {
    rows = db
      .prepare(`${SELECT_COLUMNS} ORDER BY scheduled_at ASC`)
      .all() as MedicationRow[];
  }

  response.status(200).json(rows.map(toMedicationJson));
});

// ============================================================
// PASSO 3 — POST /api/medications
// ============================================================
app.post("/api/medications", (request, response) => {
  const problem = validateMedicationInput(request.body);
  if (problem) {
    response.status(400).json({ error: problem });
    return;
  }

  const { patientName, medicationName, dosage, route, scheduledAt, notes } = request.body;

  const result = db
    .prepare(
      `INSERT INTO medication_orders
         (patient_name, medication_name, dosage, route, scheduled_at, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      patientName.trim(),
      medicationName.trim(),
      dosage.trim(),
      route.trim(),
      scheduledAt.trim(),
      isBlank(notes) ? null : notes.trim()
    );

  const created = findMedicationById(String(result.lastInsertRowid));
  response.status(201).json(toMedicationJson(created!));
});

// ============================================================
// PASSO 4 — GET /api/medications/:id
// ============================================================
app.get("/api/medications/:id", (request, response) => {
  const row = findMedicationById(request.params.id);

  if (!row) {
    response.status(404).json({ error: "Prescrição não encontrada." });
    return;
  }

  response.status(200).json(toMedicationJson(row));
});

// ============================================================
// PASSO 5 — DELETE /api/medications/:id  (suspender a prescrição)
// ============================================================
app.delete("/api/medications/:id", (request, response) => {
  const existing = db
    .prepare("SELECT id FROM medication_orders WHERE id = ?")
    .get(request.params.id);

  if (!existing) {
    response.status(404).json({ error: "Prescrição não encontrada." });
    return;
  }

  db.prepare("DELETE FROM medication_orders WHERE id = ?").run(request.params.id);
  response.status(204).send(); // 204 = sem corpo
});

app.listen(PORT, () => {
  console.log(`Painel de Medicacao no ar em http://localhost:${PORT}`);
});
