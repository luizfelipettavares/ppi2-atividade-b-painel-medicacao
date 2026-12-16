/**
 * ============================================================
 * ORQUESTRAÇÃO
 * ------------------------------------------------------------
 * evento -> ação -> estado -> render -> tela. Sempre nesse sentido.
 * ============================================================
 */
import { listMedications, createMedication, getMedication, removeMedication } from "./api.js";
import {
  subscribe,
  getState,
  setMedications,
  setError,
  addMedication,
  selectMedication,
  setMedicationDetail,
  clearSelection,
  setDetailError,
  removeMedicationFromState,
} from "./state.js";
import {
  renderCounter,
  renderLoading,
  renderError,
  renderMedicationList,
  renderDetail,
} from "./render.js";

const medicationListElement = document.querySelector("#medication-list");
const resultCounterElement = document.querySelector("#result-counter");
const detailPanelElement = document.querySelector("#detail-panel");

const patientNameInput = document.querySelector("#patient-name-input");
const medicationNameInput = document.querySelector("#medication-name-input");
const dosageInput = document.querySelector("#dosage-input");
const routeInput = document.querySelector("#route-input");
const scheduledAtInput = document.querySelector("#scheduled-at-input");
const notesInput = document.querySelector("#notes-input");
const saveButton = document.querySelector("#save-button");
const formFeedbackElement = document.querySelector("#form-feedback");

/** A única função que desenha a tela inteira. */
function renderApp(state) {
  if (state.errorMessage) {
    renderError(state.errorMessage, medicationListElement);
    resultCounterElement.textContent = "";
    return;
  }
  if (state.isLoading) {
    renderLoading(medicationListElement);
    resultCounterElement.textContent = "";
    return;
  }

  renderMedicationList(state.medications, medicationListElement); // PASSO 2
  renderDetail(state, detailPanelElement); // PASSO 4

  renderCounter(state.medications.length, resultCounterElement);
}

subscribe(renderApp);

// ============================================================
// PASSO 2 — carga inicial
// ============================================================
async function start() {
  renderApp(getState()); // mostra "Carregando…" antes de esperar a rede

  try {
    const medications = await listMedications();
    setMedications(medications);
  } catch (error) {
    setError(error.message);
  }
}

// ============================================================
// PASSO 3 — clique em "Cadastrar prescrição"
// ============================================================

/** Mensagem abaixo do formulário (não faz parte do estado da lista). */
function setFormFeedback(message, kind) {
  formFeedbackElement.textContent = message;
  formFeedbackElement.className = `med-form__feedback med-form__feedback--${kind}`;
}

function clearForm() {
  patientNameInput.value = "";
  medicationNameInput.value = "";
  dosageInput.value = "";
  routeInput.value = "Oral";
  scheduledAtInput.value = "";
  notesInput.value = "";
}

saveButton.addEventListener("click", async () => {
  saveButton.disabled = true; // POST não é idempotente: evita duplo clique
  setFormFeedback("Enviando…", "success");

  try {
    const created = await createMedication({
      patientName: patientNameInput.value,
      medicationName: medicationNameInput.value,
      dosage: dosageInput.value,
      route: routeInput.value,
      scheduledAt: scheduledAtInput.value,
      notes: notesInput.value,
    });

    addMedication(created); // ação no estado -> a lista se redesenha sozinha
    clearForm();
    setFormFeedback("Prescrição cadastrada.", "success");
  } catch (error) {
    setFormFeedback(error.message, "error");
  } finally {
    saveButton.disabled = false;
  }
});

// ============================================================
// PASSO 4 — clique num cartão da lista (delegação de evento no <ul>)
// ============================================================
async function openDetail(id) {
  selectMedication(id); // ação no estado: painel abre em "carregando"

  try {
    const medication = await getMedication(id); // NOVA chamada (path param + 404)
    setMedicationDetail(medication);
  } catch (error) {
    setDetailError(error.message);
  }
}

medicationListElement.addEventListener("click", (event) => {
  const card = event.target.closest("[data-medication-id]");
  if (card) openDetail(Number(card.dataset.medicationId));
});

// Acessibilidade: os cartões têm tabindex, então Enter/Espaço também abrem.
medicationListElement.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-medication-id]");
  if (card) {
    event.preventDefault();
    openDetail(Number(card.dataset.medicationId));
  }
});

// ============================================================
// PASSO 5 — "Suspender" e "Fechar" dentro do painel de detalhe
//   (delegação no #detail-panel, porque ele é redesenhado a cada render)
// ============================================================
detailPanelElement.addEventListener("click", async (event) => {
  if (event.target.closest("#close-button")) {
    clearSelection();
    return;
  }

  const removeButton = event.target.closest("#remove-button");
  if (!removeButton) return;

  const id = Number(removeButton.dataset.medicationId);
  removeButton.disabled = true;

  try {
    await removeMedication(id);
    removeMedicationFromState(id);
    setFormFeedback("Prescrição suspensa.", "success");
  } catch (error) {
    setDetailError(error.message);
  }
});

start();
