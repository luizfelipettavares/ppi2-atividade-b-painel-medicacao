/**
 * ============================================================
 * RENDERIZAÇÃO
 * ------------------------------------------------------------
 * Desenha o estado na tela. Não decide nada. Mesmo padrão do
 * Mini-Prontuário.
 * ============================================================
 */

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDateTime(isoDateTime) {
  const [datePart, timePart] = isoDateTime.split("T");
  const [year, month, day] = datePart.split("-");
  return `${day}/${month}/${year} às ${timePart}`;
}

function medicationCardTemplate(med) {
  return `
    <li class="medication-card" data-medication-id="${med.id}" role="button" tabindex="0">
      <h2 class="medication-card__name">${escapeHtml(med.medicationName)} — ${escapeHtml(med.dosage)}</h2>
      <p class="medication-card__meta">${escapeHtml(med.patientName)}</p>
      <p class="medication-card__meta">${escapeHtml(med.route)} · ${formatDateTime(med.scheduledAt)}</p>
    </li>
  `;
}

function emptyStateTemplate() {
  return `
    <li>
      <div class="empty-state">
        <p class="empty-state__title">Nada por aqui</p>
        <p class="m-0">Nenhuma prescrição cadastrada ainda.</p>
      </div>
    </li>
  `;
}

// PASSO 2 — desenha a lista (sem filtrar, sem ordenar: só desenha)
export function renderMedicationList(medications, container) {
  if (medications.length === 0) {
    container.innerHTML = emptyStateTemplate();
    return;
  }

  container.innerHTML = medications.map(medicationCardTemplate).join("");
}

export function renderCounter(count, container) {
  container.textContent = `${count} prescrição(ões) no painel`;
}

export function renderLoading(container) {
  container.innerHTML = `<li><div class="empty-state"><p class="empty-state__title">Carregando…</p></div></li>`;
}

export function renderError(message, container) {
  container.innerHTML = `<li><div class="empty-state"><p class="empty-state__title">Algo deu errado</p><p class="m-0">${escapeHtml(message)}</p></div></li>`;
}

// PASSO 4 — desenha o painel de detalhe a partir do estado
export function renderDetail(state, container) {
  if (state.selectedId === null) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }

  container.hidden = false;
  const closeButton = `<button id="close-button" class="btn btn-outline-secondary btn-sm" type="button">Fechar</button>`;

  if (state.detailErrorMessage) {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-start gap-3">
        <div>
          <h2 class="h5 mb-1">Não foi possível abrir a prescrição</h2>
          <p class="m-0 text-danger">${escapeHtml(state.detailErrorMessage)}</p>
        </div>
        ${closeButton}
      </div>`;
    return;
  }

  if (state.isLoadingDetail || !state.selectedMedication) {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-start gap-3">
        <p class="m-0">Carregando detalhe…</p>
        ${closeButton}
      </div>`;
    return;
  }

  const med = state.selectedMedication;
  const notes = med.notes
    ? `<dt class="col-sm-3">Observações</dt><dd class="col-sm-9">${escapeHtml(med.notes)}</dd>`
    : "";

  container.innerHTML = `
    <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
      <div>
        <p class="text-muted small mb-1">Prescrição #${med.id}</p>
        <h2 class="h5 m-0">${escapeHtml(med.medicationName)} — ${escapeHtml(med.dosage)}</h2>
      </div>
      ${closeButton}
    </div>
    <dl class="row mb-3">
      <dt class="col-sm-3">Paciente</dt><dd class="col-sm-9">${escapeHtml(med.patientName)}</dd>
      <dt class="col-sm-3">Dosagem</dt><dd class="col-sm-9">${escapeHtml(med.dosage)}</dd>
      <dt class="col-sm-3">Via</dt><dd class="col-sm-9">${escapeHtml(med.route)}</dd>
      <dt class="col-sm-3">Horário</dt><dd class="col-sm-9">${formatDateTime(med.scheduledAt)}</dd>
      ${notes}
    </dl>
    <button id="remove-button" class="btn btn-danger" type="button" data-medication-id="${med.id}">Suspender</button>
  `;
}
