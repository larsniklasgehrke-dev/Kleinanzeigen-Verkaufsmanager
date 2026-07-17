const STORAGE_KEY = "kleinanzeigenVerkaufsmanager.items.v1";
const STATUSES = ["Entwurf", "Online", "Reserviert", "Verkauft"];

const templates = [
  {
    title: "Artikel noch verfügbar",
    text: "Hallo, ja, der Artikel ist noch verfügbar. Wenn Sie möchten, können wir gern einen Termin zur Abholung oder den Versand abstimmen."
  },
  {
    title: "Preisverhandlung",
    text: "Hallo, danke für Ihr Angebot. Beim Preis habe ich schon etwas Verhandlungsspielraum eingeplant. Mein bestmöglicher Preis liegt bei [Preis] EUR."
  },
  {
    title: "Abholung in Haltern am See",
    text: "Eine Abholung ist in Haltern am See möglich. Schreiben Sie mir gern, welcher Tag und welche Uhrzeit für Sie passen würden."
  },
  {
    title: "Versand möglich",
    text: "Versand ist möglich. Die Versandkosten kommen zum Kaufpreis hinzu. Nach Zahlungseingang verschicke ich den Artikel sorgfältig verpackt."
  },
  {
    title: "Zahlungsbestätigung",
    text: "Vielen Dank, die Zahlung ist eingegangen. Ich bereite den Versand jetzt vor und melde mich, sobald das Paket unterwegs ist."
  },
  {
    title: "Freundliche Absage",
    text: "Hallo, vielen Dank für Ihre Nachricht. Ich habe mich inzwischen anderweitig entschieden beziehungsweise der Artikel ist nicht mehr verfügbar. Alles Gute für die weitere Suche."
  }
];

const form = document.querySelector("#itemForm");
const fields = {
  id: document.querySelector("#itemId"),
  title: document.querySelector("#title"),
  category: document.querySelector("#category"),
  description: document.querySelector("#description"),
  originalPrice: document.querySelector("#originalPrice"),
  askingPrice: document.querySelector("#askingPrice"),
  minimumPrice: document.querySelector("#minimumPrice"),
  shippingPrice: document.querySelector("#shippingPrice"),
  publishedDate: document.querySelector("#publishedDate"),
  notes: document.querySelector("#notes"),
  status: document.querySelector("#status"),
  soldPrice: document.querySelector("#soldPrice"),
  buyerShippingPaid: document.querySelector("#buyerShippingPaid"),
  ownShippingCost: document.querySelector("#ownShippingCost"),
  otherCosts: document.querySelector("#otherCosts"),
  soldDate: document.querySelector("#soldDate")
};

const state = {
  items: loadItems()
};

function loadItems() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
}

function toNumber(value) {
  const parsed = Number(String(value || "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(toNumber(value));
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function itemProfit(item) {
  return toNumber(item.soldPrice) + toNumber(item.buyerShippingPaid) - toNumber(item.ownShippingCost) - toNumber(item.otherCosts);
}

function activeStatuses() {
  return new Set(["Online", "Reserviert"]);
}

function readForm() {
  return {
    id: fields.id.value || makeId(),
    title: fields.title.value.trim(),
    category: fields.category.value.trim(),
    description: fields.description.value.trim(),
    originalPrice: toNumber(fields.originalPrice.value),
    askingPrice: toNumber(fields.askingPrice.value),
    minimumPrice: toNumber(fields.minimumPrice.value),
    shippingPrice: toNumber(fields.shippingPrice.value),
    publishedDate: fields.publishedDate.value,
    notes: fields.notes.value.trim(),
    status: fields.status.value,
    soldPrice: toNumber(fields.soldPrice.value),
    buyerShippingPaid: toNumber(fields.buyerShippingPaid.value),
    ownShippingCost: toNumber(fields.ownShippingCost.value),
    otherCosts: toNumber(fields.otherCosts.value),
    soldDate: fields.soldDate.value,
    updatedAt: new Date().toISOString()
  };
}

function setForm(item = null) {
  const data = item || {
    id: "",
    title: "",
    category: "",
    description: "",
    originalPrice: "",
    askingPrice: "",
    minimumPrice: "",
    shippingPrice: "",
    publishedDate: today(),
    notes: "",
    status: "Entwurf",
    soldPrice: "",
    buyerShippingPaid: "",
    ownShippingCost: "",
    otherCosts: "",
    soldDate: ""
  };

  Object.entries(fields).forEach(([key, input]) => {
    input.value = data[key] ?? "";
  });
  document.querySelector("#formTitle").textContent = item ? "Artikel bearbeiten" : "Neuen Artikel anlegen";
  updateSoldFields();
  updateProfitPreview();
}

function updateSoldFields() {
  const soldFields = document.querySelector("#soldFields");
  soldFields.classList.toggle("visible", fields.status.value === "Verkauft");
  if (fields.status.value === "Verkauft" && !fields.soldDate.value) {
    fields.soldDate.value = today();
  }
}

function updateProfitPreview() {
  const previewItem = readForm();
  document.querySelector("#profitPreview").textContent = money(itemProfit(previewItem));
}

function upsertItem(item) {
  const existingIndex = state.items.findIndex((entry) => entry.id === item.id);
  if (existingIndex >= 0) {
    state.items[existingIndex] = item;
  } else {
    state.items.unshift({ ...item, createdAt: new Date().toISOString() });
  }
  saveItems();
  render();
}

function duplicateItem(item) {
  const copy = {
    ...item,
    id: makeId(),
    title: `${item.title} Kopie`,
    status: "Entwurf",
    soldPrice: 0,
    buyerShippingPaid: 0,
    ownShippingCost: 0,
    otherCosts: 0,
    soldDate: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  state.items.unshift(copy);
  saveItems();
  render();
  setForm(copy);
  showToast("Artikel wurde dupliziert.");
}

function deleteItem(id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item || !confirm(`Artikel "${item.title}" wirklich löschen?`)) return;
  state.items = state.items.filter((entry) => entry.id !== id);
  saveItems();
  render();
  if (fields.id.value === id) setForm();
  showToast("Artikel gelöscht.");
}

function renderDashboard() {
  const active = state.items.filter((item) => activeStatuses().has(item.status));
  const sold = state.items.filter((item) => item.status === "Verkauft");
  const activeValue = active.reduce((sum, item) => sum + toNumber(item.askingPrice), 0);
  const totalRevenue = sold.reduce((sum, item) => sum + itemProfit(item), 0);
  const soldPriceSum = sold.reduce((sum, item) => sum + toNumber(item.soldPrice), 0);

  document.querySelector("#metricActiveCount").textContent = active.length;
  document.querySelector("#metricActiveValue").textContent = money(activeValue);
  document.querySelector("#metricExpectedRevenue").textContent = money(activeValue * 0.8);
  document.querySelector("#metricSoldCount").textContent = sold.length;
  document.querySelector("#metricTotalRevenue").textContent = money(totalRevenue);
  document.querySelector("#metricAveragePrice").textContent = money(sold.length ? soldPriceSum / sold.length : 0);
}

function renderCategoryControls() {
  const categories = [...new Set(state.items.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
  const categoryFilter = document.querySelector("#categoryFilter");
  const selected = categoryFilter.value;
  categoryFilter.innerHTML = `<option value="">Alle</option>${categories.map((category) => `<option>${escapeHtml(category)}</option>`).join("")}`;
  categoryFilter.value = categories.includes(selected) ? selected : "";

  document.querySelector("#categorySuggestions").innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}"></option>`).join("");
}

function filteredItems() {
  const query = document.querySelector("#searchInput").value.trim().toLowerCase();
  const status = document.querySelector("#statusFilter").value;
  const category = document.querySelector("#categoryFilter").value;
  const sort = document.querySelector("#sortSelect").value;

  return state.items
    .filter((item) => {
      const searchText = [item.title, item.category, item.description, item.notes].join(" ").toLowerCase();
      return (!query || searchText.includes(query)) && (!status || item.status === status) && (!category || item.category === category);
    })
    .sort((a, b) => compareItems(a, b, sort));
}

function compareItems(a, b, sort) {
  const [field, direction] = sort.split("-");
  const modifier = direction === "asc" ? 1 : -1;
  if (field === "status") {
    return (STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)) * modifier;
  }
  if (field === "askingPrice") {
    return (toNumber(a.askingPrice) - toNumber(b.askingPrice)) * modifier;
  }
  return String(a[field] || "").localeCompare(String(b[field] || "")) * modifier;
}

function renderList() {
  const items = filteredItems();
  const list = document.querySelector("#itemsList");
  const emptyState = document.querySelector("#emptyState");
  document.querySelector("#resultCount").textContent = `${items.length} ${items.length === 1 ? "Artikel" : "Artikel"}`;

  emptyState.classList.toggle("visible", items.length === 0);
  list.innerHTML = items.map(renderItemCard).join("");
}

function renderItemCard(item) {
  const statusClass = item.status === "Verkauft" ? "sold" : item.status === "Entwurf" ? "draft" : "";
  const displayDate = item.status === "Verkauft" ? item.soldDate : item.publishedDate;
  const revenueLine = item.status === "Verkauft" ? `<span>Erlös: ${money(itemProfit(item))}</span>` : `<span>Mindestpreis: ${money(item.minimumPrice)}</span>`;

  return `
    <article class="item-card" data-id="${item.id}">
      <div class="item-top">
        <div class="item-title">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.category || "Ohne Kategorie")}</span>
        </div>
        <div class="price-stack">
          <strong>${money(item.status === "Verkauft" ? item.soldPrice : item.askingPrice)}</strong>
          <span>${item.status === "Verkauft" ? "verkauft" : "Wunschpreis"}</span>
        </div>
      </div>
      <div class="item-meta">
        <span class="status-badge ${statusClass}">${escapeHtml(item.status)}</span>
        <span>${displayDate ? formatDate(displayDate) : "Kein Datum"}</span>
        <span>Versand: ${money(item.shippingPrice)}</span>
        ${revenueLine}
      </div>
      <div class="item-actions">
        <button class="ghost-button" type="button" data-action="edit">Bearbeiten</button>
        <button class="ghost-button" type="button" data-action="duplicate">Duplizieren</button>
        <button class="ghost-button danger-button" type="button" data-action="delete">Löschen</button>
      </div>
    </article>
  `;
}

function renderTemplates() {
  document.querySelector("#templatesGrid").innerHTML = templates.map((template, index) => `
    <article class="template-card">
      <h3>${escapeHtml(template.title)}</h3>
      <p>${escapeHtml(template.text)}</p>
      <div class="template-actions">
        <button class="ghost-button" type="button" data-template-index="${index}">Text kopieren</button>
      </div>
    </article>
  `).join("");
}

function render() {
  renderDashboard();
  renderCategoryControls();
  renderList();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return Number.isNaN(date.getTime()) ? dateString : new Intl.DateTimeFormat("de-DE").format(date);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.left = "-9999px";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
    }
    showToast("Text wurde kopiert.");
  } catch {
    showToast("Kopieren war nicht möglich. Text bitte manuell markieren.");
  }
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function exportJson(filenamePrefix = "kleinanzeigen-verkaufsmanager") {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: "Kleinanzeigen-Verkaufsmanager",
    version: 1,
    items: state.items
  };
  downloadFile(`${filenamePrefix}-${today()}.json`, JSON.stringify(payload, null, 2), "application/json");
}

function exportCsv() {
  const columns = [
    "Titel", "Kategorie", "Beschreibung", "Neupreis", "Wunschpreis", "Mindestpreis", "Versandkosten",
    "Veroeffentlichungsdatum", "Notizen", "Status", "Tatsaechlicher Verkaufspreis", "Versand vom Kaeufer",
    "Eigene Versandkosten", "Sonstige Kosten", "Verkaufsdatum", "Berechneter Erloes"
  ];
  const rows = state.items.map((item) => [
    item.title, item.category, item.description, item.originalPrice, item.askingPrice, item.minimumPrice,
    item.shippingPrice, item.publishedDate, item.notes, item.status, item.soldPrice, item.buyerShippingPaid,
    item.ownShippingCost, item.otherCosts, item.soldDate, itemProfit(item)
  ]);
  const csv = [columns, ...rows].map((row) => row.map(csvCell).join(";")).join("\n");
  downloadFile(`kleinanzeigen-verkaufsmanager-${today()}.csv`, csv, "text/csv;charset=utf-8");
}

function csvCell(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function importFile(file) {
  if (!file) return;
  const text = await file.text();
  let importedItems = [];
  try {
    if (file.name.toLowerCase().endsWith(".json")) {
      const parsed = JSON.parse(text);
      importedItems = Array.isArray(parsed) ? parsed : parsed.items;
    } else {
      importedItems = parseCsv(text);
    }
  } catch {
    showToast("Die Datei konnte nicht gelesen werden.");
    return;
  }

  if (!Array.isArray(importedItems)) {
    showToast("Die Datei enthaelt keine gueltigen Artikeldaten.");
    return;
  }

  const normalized = importedItems.map(normalizeImportedItem).filter((item) => item.title);
  if (!normalized.length) {
    showToast("Es wurden keine Artikel importiert.");
    return;
  }

  state.items = normalized;
  saveItems();
  render();
  setForm();
  showToast(`${normalized.length} Artikel importiert.`);
}

function normalizeImportedItem(item) {
  return {
    id: item.id || makeId(),
    title: item.title || item.Titel || "",
    category: item.category || item.Kategorie || "",
    description: item.description || item.Beschreibung || "",
    originalPrice: toNumber(item.originalPrice ?? item.Neupreis),
    askingPrice: toNumber(item.askingPrice ?? item.Wunschpreis),
    minimumPrice: toNumber(item.minimumPrice ?? item.Mindestpreis),
    shippingPrice: toNumber(item.shippingPrice ?? item.Versandkosten),
    publishedDate: item.publishedDate || item.Veroeffentlichungsdatum || "",
    notes: item.notes || item.Notizen || "",
    status: STATUSES.includes(item.status || item.Status) ? item.status || item.Status : "Entwurf",
    soldPrice: toNumber(item.soldPrice ?? item["Tatsaechlicher Verkaufspreis"]),
    buyerShippingPaid: toNumber(item.buyerShippingPaid ?? item["Versand vom Kaeufer"]),
    ownShippingCost: toNumber(item.ownShippingCost ?? item["Eigene Versandkosten"]),
    otherCosts: toNumber(item.otherCosts ?? item["Sonstige Kosten"]),
    soldDate: item.soldDate || item.Verkaufsdatum || "",
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || new Date().toISOString()
  };
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ";" && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some((value) => value !== "")) rows.push(row);

  const [header, ...body] = rows;
  if (!header) return [];
  return body.map((values) => Object.fromEntries(header.map((column, index) => [column, values[index] || ""])));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const item = readForm();
  if (!item.title || !item.category) {
    showToast("Bitte Titel und Kategorie ausfuellen.");
    return;
  }
  upsertItem(item);
  setForm();
  showToast("Artikel gespeichert.");
});

fields.status.addEventListener("change", () => {
  updateSoldFields();
  updateProfitPreview();
});

["soldPrice", "buyerShippingPaid", "ownShippingCost", "otherCosts"].forEach((key) => {
  fields[key].addEventListener("input", updateProfitPreview);
});

document.querySelector("#newItemButton").addEventListener("click", () => {
  setForm();
  fields.title.focus();
});

document.querySelector("#resetFormButton").addEventListener("click", () => setForm());

document.querySelector("#duplicateCurrentButton").addEventListener("click", () => {
  const current = state.items.find((item) => item.id === fields.id.value);
  if (current) {
    duplicateItem(current);
  } else {
    const draft = readForm();
    if (!draft.title) {
      showToast("Bitte zuerst einen Artikel auswaehlen oder Titel eintragen.");
      return;
    }
    duplicateItem(draft);
  }
});

document.querySelector("#itemsList").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const card = button.closest(".item-card");
  const item = state.items.find((entry) => entry.id === card.dataset.id);
  if (!item) return;

  if (button.dataset.action === "edit") {
    setForm(item);
    document.querySelector(".form-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (button.dataset.action === "duplicate") duplicateItem(item);
  if (button.dataset.action === "delete") deleteItem(item.id);
});

["searchInput", "statusFilter", "categoryFilter", "sortSelect"].forEach((id) => {
  const control = document.querySelector(`#${id}`);
  control.addEventListener("input", renderList);
  control.addEventListener("change", renderList);
});

document.querySelector("#templatesGrid").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-template-index]");
  if (!button) return;
  copyText(templates[Number(button.dataset.templateIndex)].text);
});

document.querySelector("#exportJsonButton").addEventListener("click", () => exportJson());
document.querySelector("#exportCsvButton").addEventListener("click", exportCsv);
document.querySelector("#backupButton").addEventListener("click", () => {
  exportJson("sicherung-kleinanzeigen-verkaufsmanager");
  showToast("Sicherungskopie wurde erstellt.");
});
document.querySelector("#importFile").addEventListener("change", (event) => {
  importFile(event.target.files[0]);
  event.target.value = "";
});

setForm();
renderTemplates();
render();
