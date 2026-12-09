import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  EXPRESSION_LAYER_IDS,
  LAYERS,
  SUPPORTED_IMPORT_EXTENSIONS,
  getLayerConfig,
  sanitizeFilename,
} from "./config.js";
import { getLang, getLayerDesc, getLayerLabel, setLang, t } from "./i18n.js";
import {
  applyMagicWandToMaskCanvas,
  buildProcessedSourceCanvas,
  canvasToBlob,
  composeLayersToCanvas,
  createMaskCanvas,
  generatePresetThumbnail,
  loadDrawableImage,
  previewPointToMaskPoint,
  processImageForAsset,
  renderAlignmentPreview,
} from "./image-processor.js";
import { PROMPT_MODULE_META, buildModulePrompt } from "./prompt-builder.js";
import {
  LocalProjectStorage,
  clearSavedDirectoryHandle,
  ensureReadWritePermission,
  getSavedDirectoryHandle,
  isFileSystemAccessSupported,
  pickProjectDirectory,
} from "./storage.js";

const state = {
  storage: null,
  savedHandle: null,
  template: null,
  geminiInbox: [],
  catalog: {},
  projectData: {
    version: 1,
    presets: [],
    lastSelection: {},
    settings: { solidBlackBg: false },
  },
  activeCategoryId: "base",
  selected: {},
  activePresetId: null,
  presetFilter: "all",
  solidBlackBg: false,
  isExporting: false,
  deferredInstallPrompt: null,

  // Sessão da Mesa de Encaixe (Importador)
  importSession: {
    files: [],
    overwriteFilename: null, // quando reabre uma peça existente para ajustar
    previewDrawable: null,
    processedSource: null,
    maskCanvas: null,
    maskHistory: [],
    maskDirty: false,
    refCanvas: null,
    tool: "move", // 'move' | 'wand-erase' | 'erase' | 'restore'
    brushSize: 18,
    wandTolerance: 28,
    wandExpand: true,
    viewZoom: 1,
    viewPanX: 0,
    viewPanY: 0,
    spacePressed: false,
    showRef: true,
    refOpacity: 0.5,
    previewDarkBg: false,
    transform: {
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      rotation: 0,
      fit: "contain",
    },
    pointer: {
      active: false,
      mode: null,
      pointerId: null,
      startX: 0,
      startY: 0,
      origOffsetX: 0,
      origOffsetY: 0,
      origPanX: 0,
      origPanY: 0,
      lastMaskPt: null,
    },
  },

  // Estado do Fazedor de Prompts (padrão PT)
  promptState: {
    layerId: "base",
    mode: "new_outfit",
    lang: getLang(),
  },
};

const els = {
  // Welcome
  welcomeOverlay: document.getElementById("welcomeOverlay"),
  unsupportedBanner: document.getElementById("unsupportedBanner"),
  reopenLastBtn: document.getElementById("reopenLastBtn"),
  reopenLastLabel: document.getElementById("reopenLastLabel"),
  openFolderBtn: document.getElementById("openFolderBtn"),
  openFolderLabel: document.getElementById("openFolderLabel"),
  uiLangBtns: document.querySelectorAll("[data-ui-lang]"),

  // Shell principal
  appShell: document.getElementById("appShell"),
  projectFolderName: document.getElementById("projectFolderName"),
  reloadBtn: document.getElementById("reloadBtn"),
  switchFolderBtn: document.getElementById("switchFolderBtn"),
  openGeminiInboxBtn: document.getElementById("openGeminiInboxBtn"),
  geminiInboxBadge: document.getElementById("geminiInboxBadge"),
  openPromptBuilderBtn: document.getElementById("openPromptBuilderBtn"),
  installPwaBtn: document.getElementById("installPwaBtn"),

  // Sidebar esquerda
  categoryTabs: document.getElementById("categoryTabs"),
  activeCategoryTitle: document.getElementById("activeCategoryTitle"),
  activeCategoryInfo: document.getElementById("activeCategoryInfo"),
  categoryPromptBtn: document.getElementById("categoryPromptBtn"),
  addAssetBtn: document.getElementById("addAssetBtn"),
  itemsGrid: document.getElementById("itemsGrid"),
  assetFileInput: document.getElementById("assetFileInput"),
  templateFileInput: document.getElementById("templateFileInput"),

  // Centro
  activeLayersCount: document.getElementById("activeLayersCount"),
  bgModeBadge: document.getElementById("bgModeBadge"),
  previewStage: document.getElementById("previewStage"),
  stageLayers: document.getElementById("stageLayers"),
  emptyStageHint: document.getElementById("emptyStageHint"),
  emptyAddBaseBtn: document.getElementById("emptyAddBaseBtn"),
  randomBtn: document.getElementById("randomBtn"),
  resetBtn: document.getElementById("resetBtn"),
  solidBlackCheckbox: document.getElementById("solidBlackCheckbox"),
  downloadBtn: document.getElementById("downloadBtn"),
  downloadBtnLabel: document.getElementById("downloadBtnLabel"),

  // Sidebar direita (Presets)
  presetsCountLabel: document.getElementById("presetsCountLabel"),
  savePresetBtn: document.getElementById("savePresetBtn"),
  presetsList: document.getElementById("presetsList"),
  batchExportBtn: document.getElementById("batchExportBtn"),
  filterPills: document.querySelectorAll("[data-preset-filter]"),

  // Drag & Drop
  dropOverlay: document.getElementById("dropOverlay"),
  dropOverlayTarget: document.getElementById("dropOverlayTarget"),

  // Modal Importação + Mesa de Encaixe
  importModal: document.getElementById("importModal"),
  importFileMeta: document.getElementById("importFileMeta"),
  importToolBtns: document.querySelectorAll("[data-import-tool]"),
  importUndoBtn: document.getElementById("importUndoBtn"),
  importRestoreMaskBtn: document.getElementById("importRestoreMaskBtn"),
  viewZoomOutBtn: document.getElementById("viewZoomOutBtn"),
  viewZoomResetBtn: document.getElementById("viewZoomResetBtn"),
  viewZoomInBtn: document.getElementById("viewZoomInBtn"),
  brushBar: document.getElementById("brushBar"),
  importBrushRange: document.getElementById("importBrushRange"),
  importBrushValue: document.getElementById("importBrushValue"),
  wandBar: document.getElementById("wandBar"),
  importWandToleranceRange: document.getElementById("importWandToleranceRange"),
  importWandToleranceValue: document.getElementById("importWandToleranceValue"),
  importWandExpandCheck: document.getElementById("importWandExpandCheck"),
  importPreviewFrame: document.getElementById("importPreviewFrame"),
  importPreviewCanvas: document.getElementById("importPreviewCanvas"),
  brushCursor: document.getElementById("brushCursor"),
  importShowRefCheck: document.getElementById("importShowRefCheck"),
  importRefOpacityRange: document.getElementById("importRefOpacityRange"),
  importRefOpacityVal: document.getElementById("importRefOpacityVal"),
  toggleImportPreviewBg: document.getElementById("toggleImportPreviewBg"),
  importDimBadge: document.getElementById("importDimBadge"),
  importToolHint: document.getElementById("importToolHint"),
  importCategorySelect: document.getElementById("importCategorySelect"),
  importNameGroup: document.getElementById("importNameGroup"),
  importNameInput: document.getElementById("importNameInput"),
  importFilenameHint: document.getElementById("importFilenameHint"),
  importBatchInfo: document.getElementById("importBatchInfo"),
  importBatchCount: document.getElementById("importBatchCount"),
  baseAlignTip: document.getElementById("baseAlignTip"),
  importResetTransformBtn: document.getElementById("importResetTransformBtn"),
  importScaleMinusBtn: document.getElementById("importScaleMinusBtn"),
  importScalePlusBtn: document.getElementById("importScalePlusBtn"),
  importScaleRange: document.getElementById("importScaleRange"),
  importScaleValue: document.getElementById("importScaleValue"),
  importRotateRange: document.getElementById("importRotateRange"),
  importRotateValue: document.getElementById("importRotateValue"),
  importFitSelect: document.getElementById("importFitSelect"),
  importRemoveBgCheck: document.getElementById("importRemoveBgCheck"),
  importBgOptions: document.getElementById("importBgOptions"),
  importBgModeSelect: document.getElementById("importBgModeSelect"),
  importThresholdRange: document.getElementById("importThresholdRange"),
  importThresholdValue: document.getElementById("importThresholdValue"),
  importSoftnessRange: document.getElementById("importSoftnessRange"),
  importSoftnessValue: document.getElementById("importSoftnessValue"),
  confirmImportBtn: document.getElementById("confirmImportBtn"),
  confirmImportLabel: document.getElementById("confirmImportLabel"),

  // Modal Salvar Preset
  presetModal: document.getElementById("presetModal"),
  presetNameInput: document.getElementById("presetNameInput"),
  presetLayersSummary: document.getElementById("presetLayersSummary"),
  confirmSavePresetBtn: document.getElementById("confirmSavePresetBtn"),

  // Modal Batch Export
  batchExportModal: document.getElementById("batchExportModal"),
  batchSelectAllBtn: document.getElementById("batchSelectAllBtn"),
  batchSelectNoneBtn: document.getElementById("batchSelectNoneBtn"),
  batchSolidBlackCheck: document.getElementById("batchSolidBlackCheck"),
  batchPresetsChecklist: document.getElementById("batchPresetsChecklist"),
  batchProgressWrap: document.getElementById("batchProgressWrap"),
  batchProgressFill: document.getElementById("batchProgressFill"),
  batchProgressLabel: document.getElementById("batchProgressLabel"),
  confirmBatchExportBtn: document.getElementById("confirmBatchExportBtn"),

  // Modal Fazedor de Prompts
  promptModal: document.getElementById("promptModal"),
  promptLayerSelect: document.getElementById("promptLayerSelect"),
  promptModeGroup: document.getElementById("promptModeGroup"),
  promptModeSelect: document.getElementById("promptModeSelect"),
  templateMasterBar: document.getElementById("templateMasterBar"),
  templateThumbImg: document.getElementById("templateThumbImg"),
  templateThumbPlaceholder: document.getElementById("templateThumbPlaceholder"),
  templateStatusText: document.getElementById("templateStatusText"),
  uploadTemplateBtn: document.getElementById("uploadTemplateBtn"),
  downloadTemplateBtn: document.getElementById("downloadTemplateBtn"),
  promptLangBtns: document.querySelectorAll("[data-prompt-lang]"),
  promptDescriptionInput: document.getElementById("promptDescriptionInput"),
  promptExampleChips: document.getElementById("promptExampleChips"),
  promptTipBox: document.getElementById("promptTipBox"),
  promptOutputArea: document.getElementById("promptOutputArea"),
  copyPromptBtn: document.getElementById("copyPromptBtn"),

  // Modal Caixa de Entrada Gemini
  geminiInboxModal: document.getElementById("geminiInboxModal"),
  refreshGeminiInboxBtn: document.getElementById("refreshGeminiInboxBtn"),
  geminiInboxGrid: document.getElementById("geminiInboxGrid"),
  geminiOpenPromptBtn: document.getElementById("geminiOpenPromptBtn"),

  // Toast
  toast: document.getElementById("toast"),
};

let toastTimer = null;

function showToast(message, type = "info") {
  els.toast.textContent = message;
  els.toast.className = "toast";
  if (type === "success") els.toast.classList.add("is-success");
  if (type === "error") els.toast.classList.add("is-error");
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3400);
}

/* =========================================================================
   INTERNACIONALIZAÇÃO (PT PADRÃO / EN OPCIONAL)
   ========================================================================= */

function applyUiTranslations() {
  const lang = getLang();
  document.documentElement.lang = lang === "en" ? "en" : "pt-BR";

  els.uiLangBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.uiLang === lang);
  });

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  });

  if (state.savedHandle) {
    els.reopenLastLabel.textContent = t("reopenLast", { name: state.savedHandle.name });
    els.openFolderLabel.textContent = t("openOtherFolder");
  }

  populateLayerSelects();
  updateImportToolHintText();
  updateImportPreviewBgLabel();
  updateTemplateMasterBarUI();

  if (state.storage) {
    renderAll();
    if (!els.geminiInboxModal.hidden) {
      renderGeminiInboxGrid();
    }
    if (!els.promptModal.hidden) {
      populatePromptModesForLayer(state.promptState.layerId);
      refreshGeneratedPrompt();
    }
  }
}

function switchUiLanguage(lang) {
  setLang(lang);
  state.promptState.lang = lang;
  syncPromptLangButtons();
  applyUiTranslations();
}

function getItems(layerId) {
  return state.catalog[layerId] || [];
}

function findItemByFilename(layerId, filename) {
  if (!filename) return null;
  return getItems(layerId).find((item) => item.filename === filename) || null;
}

function serializeSelection(layerIds = LAYERS.map((l) => l.id)) {
  const out = {};
  for (const id of layerIds) {
    out[id] = state.selected[id]?.filename || null;
  }
  return out;
}

async function persistProjectData() {
  if (!state.storage) return;
  state.projectData.lastSelection = serializeSelection();
  state.projectData.settings = { solidBlackBg: state.solidBlackBg };
  try {
    await state.storage.writeProjectData(state.projectData);
  } catch (err) {
    console.error("Erro ao gravar project.json:", err);
    showToast("Erro ao salvar project.json na pasta local.", "error");
  }
}

/* =========================================================================
   ABERTURA E CONEXÃO COM A PASTA LOCAL
   ========================================================================= */

function populateLayerSelects() {
  const prevImport = els.importCategorySelect.value || state.activeCategoryId;
  const prevPrompt = els.promptLayerSelect.value || state.promptState.layerId;

  for (const select of [els.importCategorySelect, els.promptLayerSelect]) {
    select.innerHTML = "";
    for (const layer of LAYERS) {
      const opt = document.createElement("option");
      opt.value = layer.id;
      opt.textContent = `${getLayerLabel(layer.id)} (${layer.id}/)`;
      select.appendChild(opt);
    }
  }

  if (getLayerConfig(prevImport)) els.importCategorySelect.value = prevImport;
  if (getLayerConfig(prevPrompt)) els.promptLayerSelect.value = prevPrompt;
}

function buildStageElements() {
  els.stageLayers.innerHTML = "";
  for (const layer of LAYERS) {
    const img = document.createElement("img");
    img.className = "layer-img";
    img.dataset.layerId = layer.id;
    img.style.zIndex = String(layer.zIndex);
    img.alt = getLayerLabel(layer.id);
    img.decoding = "async";
    img.hidden = true;
    els.stageLayers.appendChild(img);
  }
}

function updateGeminiBadge() {
  const count = state.geminiInbox.length;
  els.geminiInboxBadge.textContent = String(count);
  els.geminiInboxBadge.classList.toggle("has-items", count > 0);
}

async function connectProjectDirectory(dirHandle) {
  if (state.storage) {
    state.storage.revokeAllUrls();
  }

  const storage = new LocalProjectStorage(dirHandle);
  await storage.ensureStructure();
  const [projectData, catalog] = await Promise.all([
    storage.readProjectData(),
    storage.scanAssets(),
  ]);
  const [template, geminiInbox] = await Promise.all([
    storage.readTemplate(),
    storage.scanGeminiInbox(),
  ]);

  state.storage = storage;
  state.projectData = projectData;
  state.catalog = catalog;
  state.template = template;
  state.geminiInbox = geminiInbox;
  state.solidBlackBg = Boolean(projectData.settings?.solidBlackBg);
  state.activePresetId = null;

  els.solidBlackCheckbox.checked = state.solidBlackBg;
  els.projectFolderName.textContent = `📁 ${storage.projectName}`;
  els.projectFolderName.title = storage.projectName;

  restoreInitialSelection();
  buildStageElements();

  els.welcomeOverlay.hidden = true;
  els.appShell.hidden = false;

  renderAll();
  showToast(t("toastFolderConnected", { name: storage.projectName }), "success");
}

function restoreInitialSelection() {
  const saved = state.projectData.lastSelection || {};
  const next = {};

  for (const layer of LAYERS) {
    const matched = findItemByFilename(layer.id, saved[layer.id]);
    if (matched) {
      next[layer.id] = matched;
    } else if (layer.required) {
      next[layer.id] = getItems(layer.id)[0] || null;
    } else {
      next[layer.id] = null;
    }
  }
  state.selected = next;
}

async function reloadCatalog({ selectAfter = null } = {}) {
  if (!state.storage) return;
  const previousFilenames = serializeSelection();

  state.catalog = await state.storage.scanAssets();
  [state.template, state.geminiInbox] = await Promise.all([
    state.storage.readTemplate(),
    state.storage.scanGeminiInbox(),
  ]);

  const next = {};
  for (const layer of LAYERS) {
    const targetName =
      selectAfter && selectAfter.layerId === layer.id
        ? selectAfter.filename
        : previousFilenames[layer.id];

    const matched = findItemByFilename(layer.id, targetName);
    if (matched) {
      next[layer.id] = matched;
    } else if (layer.required) {
      next[layer.id] = getItems(layer.id)[0] || null;
    } else {
      next[layer.id] = null;
    }
  }
  state.selected = next;
  renderAll();
}

/* =========================================================================
   CAIXA DE ENTRADA GEMINI (PASTA gemini/)
   ========================================================================= */

function renderGeminiInboxGrid() {
  els.geminiInboxGrid.innerHTML = "";

  if (state.geminiInbox.length === 0) {
    const empty = document.createElement("div");
    empty.className = "gemini-empty";
    empty.innerHTML = t("geminiEmptyHtml", {
      project: state.storage?.projectName || "projeto",
    });
    els.geminiInboxGrid.appendChild(empty);
    return;
  }

  for (const entry of state.geminiInbox) {
    const card = document.createElement("div");
    card.className = "gemini-card";

    const thumb = document.createElement("div");
    thumb.className = "gemini-card-thumb bg-checkerboard";
    const img = document.createElement("img");
    img.src = entry.url;
    img.alt = entry.name;
    img.loading = "lazy";
    thumb.appendChild(img);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "mini-action-btn is-danger gemini-card-del";
    delBtn.title = entry.filename;
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const ok = window.confirm(
        getLang() === "en"
          ? `Delete "${entry.filename}" from gemini/?`
          : `Excluir "${entry.filename}" da pasta gemini/?`
      );
      if (!ok) return;
      try {
        await state.storage.deleteGeminiInboxFile(entry.filename);
        await refreshGeminiInbox({ notify: false });
      } catch (err) {
        console.error(err);
        showToast("Erro ao excluir arquivo de gemini/.", "error");
      }
    });

    const name = document.createElement("div");
    name.className = "gemini-card-name";
    name.textContent = entry.name;
    name.title = entry.filename;

    const importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "btn btn-primary btn-xs btn-block";
    importBtn.textContent = t("geminiImportAction");
    importBtn.addEventListener("click", () => {
      closeModal("geminiInboxModal");
      openImportModal([entry.file], state.activeCategoryId);
    });

    card.appendChild(thumb);
    card.appendChild(delBtn);
    card.appendChild(name);
    card.appendChild(importBtn);
    els.geminiInboxGrid.appendChild(card);
  }
}

async function refreshGeminiInbox({ notify = false } = {}) {
  if (!state.storage) return;
  try {
    state.geminiInbox = await state.storage.scanGeminiInbox();
    updateGeminiBadge();
    renderGeminiInboxGrid();
    if (notify) showToast(t("toastReloaded"), "success");
  } catch (err) {
    console.error("Erro ao ler pasta gemini/:", err);
  }
}

async function openGeminiInboxModal() {
  if (!state.storage) return;
  openModal("geminiInboxModal");
  await refreshGeminiInbox({ notify: false });
}

/* =========================================================================
   RENDERIZAÇÃO: CATEGORIAS, PEÇAS, PALCO E PRESETS
   ========================================================================= */

function renderCategoryTabs() {
  els.categoryTabs.innerHTML = "";

  for (const layer of LAYERS) {
    const items = getItems(layer.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category-tab" + (layer.id === state.activeCategoryId ? " is-active" : "");

    if (state.selected[layer.id]) {
      const dot = document.createElement("span");
      dot.className = "tab-dot";
      dot.title = state.selected[layer.id].name;
      btn.appendChild(dot);
    }

    const label = document.createElement("span");
    label.textContent = getLayerLabel(layer.id);
    btn.appendChild(label);

    const count = document.createElement("span");
    count.className = "tab-count";
    count.textContent = String(items.length);
    btn.appendChild(count);

    btn.addEventListener("click", () => {
      state.activeCategoryId = layer.id;
      renderCategoryTabs();
      renderItemsGrid();
    });

    els.categoryTabs.appendChild(btn);
  }
}

function createNoneCard(layer, isSelected) {
  const card = document.createElement("div");
  card.role = "button";
  card.tabIndex = 0;
  card.className = "item-card" + (isSelected ? " is-selected" : "");

  card.innerHTML = `
    <div class="item-thumb item-thumb-none">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <line x1="5.6" y1="5.6" x2="18.4" y2="18.4"></line>
      </svg>
    </div>
    <span class="item-name">${t("noneItem")}</span>
  `;

  const activate = () => {
    state.selected[layer.id] = null;
    state.activePresetId = null;
    renderAll();
    persistProjectData();
  };

  card.addEventListener("click", activate);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  });

  return card;
}

function createAssetCard(layer, item, isSelected) {
  const card = document.createElement("div");
  card.role = "button";
  card.tabIndex = 0;
  card.className = "item-card" + (isSelected ? " is-selected" : "");
  card.title = `${item.name} (${item.filename})`;

  const thumb = document.createElement("div");
  thumb.className = "item-thumb bg-checkerboard";

  const img = document.createElement("img");
  img.src = item.url;
  img.alt = item.name;
  img.loading = "lazy";
  img.decoding = "async";
  thumb.appendChild(img);

  const name = document.createElement("span");
  name.className = "item-name";
  name.textContent = item.name;

  const actions = document.createElement("div");
  actions.className = "item-actions";

  // Botão rápido para reabrir e reajustar posição/tamanho na Mesa de Encaixe
  const adjustBtn = document.createElement("button");
  adjustBtn.type = "button";
  adjustBtn.className = "mini-action-btn";
  adjustBtn.title = getLang() === "en" ? "Adjust position / size" : "Ajustar tamanho / posição";
  adjustBtn.textContent = "✥";
  adjustBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleAdjustExistingAsset(layer, item);
  });

  const renameBtn = document.createElement("button");
  renameBtn.type = "button";
  renameBtn.className = "mini-action-btn";
  renameBtn.title = getLang() === "en" ? "Rename" : "Renomear";
  renameBtn.textContent = "✎";
  renameBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleRenameAsset(layer, item);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "mini-action-btn is-danger";
  deleteBtn.title = getLang() === "en" ? "Delete" : "Excluir";
  deleteBtn.textContent = "✕";
  deleteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleDeleteAsset(layer, item);
  });

  actions.appendChild(adjustBtn);
  actions.appendChild(renameBtn);
  actions.appendChild(deleteBtn);

  card.appendChild(thumb);
  card.appendChild(name);
  card.appendChild(actions);

  const activate = () => {
    state.selected[layer.id] = item;
    state.activePresetId = null;
    renderAll();
    persistProjectData();
  };

  card.addEventListener("click", activate);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  });

  return card;
}

function renderItemsGrid() {
  const layer = getLayerConfig(state.activeCategoryId);
  if (!layer) return;

  const items = getItems(layer.id);
  const current = state.selected[layer.id] || null;

  els.activeCategoryTitle.textContent = getLayerLabel(layer.id);
  els.activeCategoryInfo.textContent = current
    ? `${current.name} · ${layer.id}/`
    : getLayerDesc(layer.id);

  els.itemsGrid.innerHTML = "";

  if (!layer.required) {
    els.itemsGrid.appendChild(createNoneCard(layer, current === null));
  }

  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-category";
    empty.innerHTML = t("emptyCategoryHtml", { folder: layer.id });
    els.itemsGrid.appendChild(empty);
    return;
  }

  for (const item of items) {
    const isSelected = current !== null && current.filename === item.filename;
    els.itemsGrid.appendChild(createAssetCard(layer, item, isSelected));
  }
}

function renderStage() {
  let activeCount = 0;

  for (const layer of LAYERS) {
    const img = els.stageLayers.querySelector(`img[data-layer-id="${layer.id}"]`);
    if (!img) continue;

    const item = state.selected[layer.id];
    if (item) {
      activeCount += 1;
      if (img.getAttribute("src") !== item.url) {
        img.src = item.url;
      }
      img.hidden = false;
    } else {
      img.hidden = true;
      img.removeAttribute("src");
    }
  }

  els.emptyStageHint.hidden = activeCount > 0;
  els.activeLayersCount.textContent =
    activeCount === 1 ? t("activeLayerOne") : t("activeLayersMany", { n: activeCount });

  els.previewStage.classList.toggle("bg-solid-black", state.solidBlackBg);
  els.previewStage.classList.toggle("bg-checkerboard", !state.solidBlackBg);
  els.bgModeBadge.textContent = state.solidBlackBg ? t("bgSolidBlack") : t("bgTransparent");
}

function renderPresets() {
  const allPresets = state.projectData.presets || [];
  els.presetsCountLabel.textContent =
    allPresets.length === 1
      ? t("presetsSavedOne")
      : t("presetsSavedMany", { n: allPresets.length });

  const filtered = allPresets.filter((p) => {
    if (state.presetFilter === "all") return true;
    return p.scope === state.presetFilter;
  });

  els.presetsList.innerHTML = "";
  els.batchExportBtn.disabled = allPresets.length === 0;

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "presets-empty";
    empty.innerHTML =
      allPresets.length === 0 ? t("presetsEmptyAll") : t("presetsEmptyFiltered");
    els.presetsList.appendChild(empty);
    return;
  }

  for (const preset of filtered) {
    const card = document.createElement("div");
    card.className = "preset-card" + (preset.id === state.activePresetId ? " is-active" : "");

    const thumb = document.createElement("div");
    thumb.className = "preset-thumb bg-checkerboard";
    if (preset.thumbnail) {
      const img = document.createElement("img");
      img.src = preset.thumbnail;
      img.alt = preset.name;
      img.loading = "lazy";
      thumb.appendChild(img);
    }

    const info = document.createElement("div");
    info.className = "preset-info";

    const titleRow = document.createElement("div");
    titleRow.className = "preset-title-row";

    const nameEl = document.createElement("span");
    nameEl.className = "preset-name";
    nameEl.textContent = preset.name;
    nameEl.title = preset.name;

    const badge = document.createElement("span");
    badge.className =
      "scope-badge " + (preset.scope === "expression" ? "is-expression" : "is-full");
    badge.textContent = preset.scope === "expression" ? t("badgeExpression") : t("badgeFull");

    titleRow.appendChild(nameEl);
    titleRow.appendChild(badge);

    const actions = document.createElement("div");
    actions.className = "preset-card-actions";

    const updateBtn = document.createElement("button");
    updateBtn.type = "button";
    updateBtn.className = "preset-action-chip";
    updateBtn.textContent = t("updatePresetBtn");
    updateBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleUpdatePreset(preset);
    });

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "preset-action-chip";
    renameBtn.textContent = "✎";
    renameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleRenamePreset(preset);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "preset-action-chip is-danger";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleDeletePreset(preset);
    });

    actions.appendChild(updateBtn);
    actions.appendChild(renameBtn);
    actions.appendChild(delBtn);

    info.appendChild(titleRow);
    info.appendChild(actions);

    card.appendChild(thumb);
    card.appendChild(info);

    card.addEventListener("click", () => applyPreset(preset));
    els.presetsList.appendChild(card);
  }
}

function renderAll() {
  updateGeminiBadge();
  renderCategoryTabs();
  renderItemsGrid();
  renderStage();
  renderPresets();
}

/* =========================================================================
   GERENCIAMENTO DE PEÇAS (AJUSTAR / RENOMEAR / EXCLUIR)
   ========================================================================= */

async function handleAdjustExistingAsset(layer, item) {
  try {
    const res = await fetch(item.url);
    const blob = await res.blob();
    const file = new File([blob], item.filename, { type: "image/png" });
    await openImportModal([file], layer.id, {
      overwriteFilename: item.filename,
      defaultName: item.name,
      removeBg: false,
    });
  } catch (err) {
    console.error(err);
    showToast("Não foi possível abrir a peça para ajuste.", "error");
  }
}

async function handleRenameAsset(layer, item) {
  const promptMsg =
    getLang() === "en" ? `New name for "${item.name}":` : `Novo nome para "${item.name}":`;
  const newDisplayName = window.prompt(promptMsg, item.name);
  if (!newDisplayName || !newDisplayName.trim()) return;

  const newFilename = sanitizeFilename(newDisplayName, ".png");
  if (newFilename === item.filename) return;

  try {
    const finalName = await state.storage.renameAsset(layer.id, item.filename, newFilename);

    for (const preset of state.projectData.presets) {
      if (preset.layers && preset.layers[layer.id] === item.filename) {
        preset.layers[layer.id] = finalName;
      }
    }

    const wasSelected = state.selected[layer.id]?.filename === item.filename;
    await reloadCatalog({
      selectAfter: wasSelected ? { layerId: layer.id, filename: finalName } : null,
    });
    await persistProjectData();
    showToast(`"${finalName}"`, "success");
  } catch (err) {
    console.error(err);
    showToast("Erro ao renomear a peça.", "error");
  }
}

async function handleDeleteAsset(layer, item) {
  const msg =
    getLang() === "en"
      ? `Permanently delete "${item.filename}" from ${layer.id}/?`
      : `Excluir permanentemente "${item.filename}" da pasta ${layer.id}/?`;
  if (!window.confirm(msg)) return;

  try {
    await state.storage.deleteAsset(layer.id, item.filename);

    for (const preset of state.projectData.presets) {
      if (preset.layers && preset.layers[layer.id] === item.filename) {
        preset.layers[layer.id] = null;
      }
    }

    await reloadCatalog();
    await persistProjectData();
    showToast(`"${item.filename}"`, "info");
  } catch (err) {
    console.error(err);
    showToast("Erro ao excluir o arquivo.", "error");
  }
}

/* =========================================================================
   MESA DE ENCAIXE & IMPORTADOR VISUAL
   ========================================================================= */

function detectOpaqueWhiteCorners(drawable) {
  const canvas = document.createElement("canvas");
  const size = 48;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(drawable.source, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const corners = [0, (size - 1) * 4, (size - 1) * size * 4, (size * size - 1) * 4];
  let whiteOpaqueCount = 0;
  for (const p of corners) {
    if (data[p + 3] >= 245 && data[p] >= 235 && data[p + 1] >= 235 && data[p + 2] >= 235) {
      whiteOpaqueCount += 1;
    }
  }
  return whiteOpaqueCount >= 3;
}

function getImportBgOptions() {
  return {
    removeBg: els.importRemoveBgCheck.checked,
    mode: els.importBgModeSelect.value,
    threshold: Number(els.importThresholdRange.value),
    softness: Number(els.importSoftnessRange.value),
  };
}

function rebuildImportProcessedSource() {
  const s = state.importSession;
  if (!s.previewDrawable) return;

  const bgOpts = getImportBgOptions();
  els.importBgOptions.hidden = !bgOpts.removeBg;
  els.importThresholdValue.textContent = String(bgOpts.threshold);
  els.importSoftnessValue.textContent = String(bgOpts.softness);

  s.processedSource = buildProcessedSourceCanvas(s.previewDrawable, bgOpts, 1024);
  redrawImportStage();
}

function applyViewportTransform() {
  const s = state.importSession;
  const frameRect = els.importPreviewFrame.getBoundingClientRect();
  if (s.viewZoom <= 1.001) {
    s.viewZoom = 1;
    s.viewPanX = 0;
    s.viewPanY = 0;
  } else if (frameRect.width > 0 && frameRect.height > 0) {
    const margin = 48;
    const minX = frameRect.width * (1 - s.viewZoom) - margin;
    const maxX = margin;
    const minY = frameRect.height * (1 - s.viewZoom) - margin;
    const maxY = margin;
    s.viewPanX = Math.max(minX, Math.min(maxX, s.viewPanX));
    s.viewPanY = Math.max(minY, Math.min(maxY, s.viewPanY));
  }

  els.importPreviewCanvas.style.transform = `translate(${s.viewPanX}px, ${s.viewPanY}px) scale(${s.viewZoom})`;
  els.viewZoomResetBtn.textContent = `${Math.round(s.viewZoom * 100)}%`;
  els.viewZoomOutBtn.disabled = s.viewZoom <= 1.001;
  els.viewZoomInBtn.disabled = s.viewZoom >= 5.99;
}

function setViewportZoom(nextZoom, anchorClientX = null, anchorClientY = null) {
  const s = state.importSession;
  const clamped = Math.max(1, Math.min(6, Number(nextZoom.toFixed(2))));
  const frameRect = els.importPreviewFrame.getBoundingClientRect();

  if (frameRect.width > 0 && frameRect.height > 0) {
    const fx = anchorClientX !== null ? anchorClientX - frameRect.left : frameRect.width / 2;
    const fy = anchorClientY !== null ? anchorClientY - frameRect.top : frameRect.height / 2;
    const canvasX = (fx - s.viewPanX) / s.viewZoom;
    const canvasY = (fy - s.viewPanY) / s.viewZoom;
    s.viewZoom = clamped;
    s.viewPanX = fx - canvasX * s.viewZoom;
    s.viewPanY = fy - canvasY * s.viewZoom;
  } else {
    s.viewZoom = clamped;
  }

  applyViewportTransform();
}

function resetViewportZoom() {
  const s = state.importSession;
  s.viewZoom = 1;
  s.viewPanX = 0;
  s.viewPanY = 0;
  applyViewportTransform();
}

function redrawImportStage() {
  const s = state.importSession;
  if (!s.processedSource) return;

  renderAlignmentPreview(
    els.importPreviewCanvas,
    s.processedSource,
    s.maskCanvas,
    s.refCanvas,
    s.transform,
    {
      showRef: s.showRef,
      refOpacity: s.refOpacity,
    }
  );
}

function setPieceScalePercent(pct) {
  const clamped = Math.max(2, Math.min(250, Math.round(pct)));
  state.importSession.transform.scale = clamped / 100;
  syncTransformControlsUI();
  redrawImportStage();
}

function syncTransformControlsUI() {
  const t = state.importSession.transform;
  const scalePct = Math.max(2, Math.min(250, Math.round(t.scale * 100)));
  els.importScaleRange.value = String(scalePct);
  els.importScaleValue.textContent = `${scalePct}%`;
  els.importRotateRange.value = String(Math.round(t.rotation));
  els.importRotateValue.textContent = `${Math.round(t.rotation)}°`;
  els.importFitSelect.value = t.fit;
}

function updateImportToolHintText() {
  const tool = state.importSession.tool;
  if (tool === "move") els.importToolHint.textContent = t("hintMove");
  else if (tool === "wand-erase") els.importToolHint.textContent = t("hintWand");
  else if (tool === "erase") els.importToolHint.textContent = t("hintErase");
  else els.importToolHint.textContent = t("hintRestore");
}

function updateImportPreviewBgLabel() {
  els.toggleImportPreviewBg.textContent = state.importSession.previewDarkBg
    ? t("bgBlackLabel")
    : t("bgCheckerLabel");
}

function setImportTool(tool) {
  const s = state.importSession;
  s.tool = tool;

  els.importToolBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.importTool === tool);
  });

  const isBrush = tool === "erase" || tool === "restore";
  const isWand = tool === "wand-erase";
  els.brushBar.hidden = !isBrush;
  els.wandBar.hidden = !isWand;
  els.importPreviewFrame.classList.toggle("tool-move", tool === "move");
  els.importPreviewFrame.classList.toggle("tool-brush", isBrush);
  els.importPreviewFrame.classList.toggle("tool-wand", isWand);
  els.brushCursor.classList.toggle("is-restore", tool === "restore");
  if (!isBrush) {
    els.brushCursor.hidden = true;
  }

  updateImportToolHintText();
}

function pushMaskHistory() {
  const s = state.importSession;
  if (!s.maskCanvas) return;
  const ctx = s.maskCanvas.getContext("2d", { willReadFrequently: true });
  const snap = ctx.getImageData(0, 0, s.maskCanvas.width, s.maskCanvas.height);
  s.maskHistory.push(snap);
  if (s.maskHistory.length > 15) {
    s.maskHistory.shift();
  }
  els.importUndoBtn.disabled = s.maskHistory.length === 0;
}

function undoImportMask() {
  const s = state.importSession;
  if (!s.maskCanvas || s.maskHistory.length === 0) return;
  const prev = s.maskHistory.pop();
  const ctx = s.maskCanvas.getContext("2d", { willReadFrequently: true });
  ctx.putImageData(prev, 0, 0);
  els.importUndoBtn.disabled = s.maskHistory.length === 0;
  redrawImportStage();
}

function fillImportMask() {
  const s = state.importSession;
  if (!s.maskCanvas) return;
  pushMaskHistory();
  const ctx = s.maskCanvas.getContext("2d");
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, s.maskCanvas.width, s.maskCanvas.height);
  s.maskDirty = false;
  redrawImportStage();
}

function applyWandAtClientPoint(clientX, clientY) {
  const s = state.importSession;
  if (!s.maskCanvas || !s.processedSource) return;

  const rect = els.importPreviewCanvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const px = ((clientX - rect.left) / rect.width) * els.importPreviewCanvas.width;
  const py = ((clientY - rect.top) / rect.height) * els.importPreviewCanvas.height;

  const mapped = previewPointToMaskPoint(
    px,
    py,
    els.importPreviewCanvas.width,
    els.importPreviewCanvas.height,
    s.processedSource.width,
    s.processedSource.height,
    s.maskCanvas.width,
    s.maskCanvas.height,
    s.transform
  );

  pushMaskHistory();
  const changed = applyMagicWandToMaskCanvas(s.processedSource, s.maskCanvas, mapped.mx, mapped.my, {
    tolerance: s.wandTolerance,
    mode: "erase",
    expandPx: s.wandExpand ? 1 : 0,
  });

  if (changed === 0) {
    s.maskHistory.pop();
    els.importUndoBtn.disabled = s.maskHistory.length === 0;
    return;
  }

  s.maskDirty = true;
  redrawImportStage();
}

function paintOnImportMask(clientX, clientY, isStrokeStart) {
  const s = state.importSession;
  if (!s.maskCanvas || !s.processedSource) return;

  const rect = els.importPreviewCanvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const px = ((clientX - rect.left) / rect.width) * els.importPreviewCanvas.width;
  const py = ((clientY - rect.top) / rect.height) * els.importPreviewCanvas.height;

  const mapped = previewPointToMaskPoint(
    px,
    py,
    els.importPreviewCanvas.width,
    els.importPreviewCanvas.height,
    s.processedSource.width,
    s.processedSource.height,
    s.maskCanvas.width,
    s.maskCanvas.height,
    s.transform
  );

  const previewPxPerCssPx = els.importPreviewCanvas.width / rect.width;
  const radiusMask = Math.max(
    1,
    (s.brushSize / 2) * previewPxPerCssPx * mapped.maskUnitsPerPreviewPx
  );

  const ctx = s.maskCanvas.getContext("2d");
  ctx.save();
  ctx.globalCompositeOperation = s.tool === "erase" ? "destination-out" : "source-over";
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = radiusMask * 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (isStrokeStart || !s.pointer.lastMaskPt) {
    ctx.beginPath();
    ctx.arc(mapped.mx, mapped.my, radiusMask, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(s.pointer.lastMaskPt.mx, s.pointer.lastMaskPt.my);
    ctx.lineTo(mapped.mx, mapped.my);
    ctx.stroke();
  }
  ctx.restore();

  s.pointer.lastMaskPt = { mx: mapped.mx, my: mapped.my };
  s.maskDirty = true;
  redrawImportStage();
}

function updateBrushCursorVisual(clientX, clientY) {
  const s = state.importSession;
  if (s.tool !== "erase" && s.tool !== "restore") {
    els.brushCursor.hidden = true;
    return;
  }
  const rect = els.importPreviewFrame.getBoundingClientRect();
  els.brushCursor.style.left = `${clientX - rect.left}px`;
  els.brushCursor.style.top = `${clientY - rect.top}px`;
  els.brushCursor.style.width = `${s.brushSize}px`;
  els.brushCursor.style.height = `${s.brushSize}px`;
  els.brushCursor.hidden = false;
}

function updateImportFilenameHint() {
  const s = state.importSession;
  const layerId = els.importCategorySelect.value;
  const filename = s.overwriteFilename || sanitizeFilename(els.importNameInput.value, ".png");
  els.importFilenameHint.textContent = t("willSaveAs", { layer: layerId, file: filename });
  const hasRefBase = Boolean(state.selected.base || state.template);
  els.baseAlignTip.hidden = !(layerId === "base" && hasRefBase);
}

async function buildReferenceCanvas(targetLayerId) {
  const excludeLayerId = targetLayerId === "base" ? null : targetLayerId;
  const effectiveSelected = { ...state.selected };
  if (!effectiveSelected.base && state.template) {
    effectiveSelected.base = state.template;
  }

  const hasAny = LAYERS.some((l) => l.id !== excludeLayerId && Boolean(effectiveSelected[l.id]));
  if (!hasAny) return null;

  const refH = 960;
  const refW = Math.round((refH * CANVAS_WIDTH) / CANVAS_HEIGHT);
  return await composeLayersToCanvas(LAYERS, effectiveSelected, {
    width: refW,
    height: refH,
    solidBlackBg: false,
    excludeLayerId,
  });
}

async function openImportModal(
  filesList,
  targetLayerId = state.activeCategoryId,
  options = {}
) {
  const validFiles = Array.from(filesList || []).filter((file) => {
    const lower = file.name.toLowerCase();
    return SUPPORTED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  });

  if (validFiles.length === 0) {
    showToast("Selecione arquivos de imagem (.png, .jpg ou .webp).", "error");
    return;
  }

  closeImportSessionResources();
  const s = state.importSession;
  s.files = validFiles;
  s.overwriteFilename = options.overwriteFilename || null;

  try {
    const firstFile = validFiles[0];
    const drawable = await loadDrawableImage(firstFile);
    s.previewDrawable = drawable;

    els.importCategorySelect.value = targetLayerId;
    els.importCategorySelect.disabled = Boolean(s.overwriteFilename);
    const isBatch = validFiles.length > 1;

    els.importNameGroup.hidden = isBatch;
    els.importBatchInfo.hidden = !isBatch;
    els.importNameInput.disabled = Boolean(s.overwriteFilename);

    if (isBatch) {
      els.importFileMeta.textContent = `${validFiles.length} arquivos · ${firstFile.name}`;
      els.importBatchCount.textContent = `${validFiles.length} imagens selecionadas`;
      els.confirmImportLabel.textContent = t("saveBatchBtn", { n: validFiles.length });
    } else {
      els.importFileMeta.textContent = firstFile.name;
      els.importNameInput.value =
        options.defaultName || firstFile.name.replace(/\.[^.]+$/, "").replace(/[_\-]+/g, " ");
      els.confirmImportLabel.textContent = s.overwriteFilename
        ? t("savePieceUpdateBtn")
        : t("savePieceBtn");
      updateImportFilenameHint();
    }

    const isExact = drawable.width === CANVAS_WIDTH && drawable.height === CANVAS_HEIGHT;
    els.importDimBadge.textContent = isExact
      ? `${drawable.width}×${drawable.height} ✓`
      : `${drawable.width}×${drawable.height} → ${CANVAS_WIDTH}×${CANVAS_HEIGHT}`;

    s.transform = { offsetX: 0, offsetY: 0, scale: 1, rotation: 0, fit: "contain" };
    syncTransformControlsUI();

    s.maskCanvas = createMaskCanvas(drawable.width, drawable.height, {
      maxDim: 1024,
      filled: true,
    });
    s.maskHistory = [];
    s.maskDirty = false;
    els.importUndoBtn.disabled = true;

    resetViewportZoom();

    s.refCanvas = await buildReferenceCanvas(targetLayerId);
    s.showRef = Boolean(s.refCanvas);
    s.refOpacity = 0.5;
    els.importShowRefCheck.checked = s.showRef;
    els.importShowRefCheck.disabled = !s.refCanvas;
    els.importRefOpacityRange.value = "50";
    els.importRefOpacityVal.textContent = "50%";

    els.importRemoveBgCheck.checked =
      typeof options.removeBg === "boolean"
        ? options.removeBg
        : detectOpaqueWhiteCorners(drawable);
    els.importBgModeSelect.value = "borda";
    els.importThresholdRange.value = "242";
    els.importSoftnessRange.value = "24";

    s.previewDarkBg = false;
    els.importPreviewFrame.classList.remove("bg-solid-black");
    els.importPreviewFrame.classList.add("bg-checkerboard");
    updateImportPreviewBgLabel();

    s.brushSize = 18;
    els.importBrushRange.value = "18";
    els.importBrushValue.textContent = "18 px";
    s.wandTolerance = 28;
    els.importWandToleranceRange.value = "28";
    els.importWandToleranceValue.textContent = "28";
    s.wandExpand = true;
    els.importWandExpandCheck.checked = true;
    setImportTool("move");

    rebuildImportProcessedSource();
    openModal("importModal");
  } catch (err) {
    console.error("Erro ao abrir importador:", err);
    showToast("Não foi possível ler a imagem selecionada.", "error");
  }
}

function closeImportSessionResources() {
  const s = state.importSession;
  if (s.previewDrawable) {
    s.previewDrawable.close();
    s.previewDrawable = null;
  }
  s.processedSource = null;
  s.maskCanvas = null;
  s.maskHistory = [];
  s.refCanvas = null;
  s.files = [];
  s.overwriteFilename = null;
  els.importCategorySelect.disabled = false;
  els.importNameInput.disabled = false;
}

async function confirmImportAssets() {
  const s = state.importSession;
  if (!state.storage || s.files.length === 0) return;

  const layerId = els.importCategorySelect.value;
  const bgOptions = getImportBgOptions();
  const transform = { ...s.transform };
  const isBatch = s.files.length > 1;
  const maskToApply = !isBatch && s.maskDirty ? s.maskCanvas : null;

  els.confirmImportBtn.disabled = true;
  els.confirmImportLabel.textContent = t("processingBtn");

  try {
    let lastSavedFilename = null;

    for (let i = 0; i < s.files.length; i++) {
      const file = s.files[i];
      if (isBatch) {
        els.confirmImportLabel.textContent = `${i + 1}/${s.files.length}...`;
      }

      const blob = await processImageForAsset(file, bgOptions, transform, maskToApply);
      if (s.overwriteFilename) {
        lastSavedFilename = await state.storage.saveAsset(layerId, s.overwriteFilename, blob, {
          overwrite: true,
        });
      } else {
        const rawName = isBatch ? file.name : els.importNameInput.value || file.name;
        const desiredFilename = sanitizeFilename(rawName, ".png");
        lastSavedFilename = await state.storage.saveAsset(layerId, desiredFilename, blob);
      }
    }

    state.activeCategoryId = layerId;
    await reloadCatalog({
      selectAfter: lastSavedFilename ? { layerId, filename: lastSavedFilename } : null,
    });
    await persistProjectData();

    closeModal("importModal");
    showToast(
      isBatch
        ? `${s.files.length} PNGs (${layerId}/)`
        : t("toastPieceSaved", { layer: layerId, file: lastSavedFilename }),
      "success"
    );
  } catch (err) {
    console.error("Erro ao importar peça:", err);
    showToast("Erro ao processar e salvar a imagem.", "error");
  } finally {
    els.confirmImportBtn.disabled = false;
    els.confirmImportLabel.textContent = t("savePieceBtn");
  }
}

/* =========================================================================
   FAZEDOR DE PROMPTS PARA GEMINI
   ========================================================================= */

function syncPromptLangButtons() {
  els.promptLangBtns.forEach((b) => {
    b.classList.toggle("is-active", b.dataset.promptLang === state.promptState.lang);
  });
}

function populatePromptModesForLayer(layerId) {
  const meta = PROMPT_MODULE_META[layerId] || PROMPT_MODULE_META.base;
  const uiLang = getLang();

  els.promptModeSelect.innerHTML = "";
  for (const m of meta.modes) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.label[uiLang] || m.label.pt;
    els.promptModeSelect.appendChild(opt);
  }

  state.promptState.mode = meta.defaultMode;
  els.promptModeSelect.value = meta.defaultMode;
  els.promptModeGroup.hidden = meta.modes.length <= 1;

  els.promptDescriptionInput.placeholder = meta.placeholder[uiLang] || meta.placeholder.pt;
  els.promptTipBox.textContent = `💡 ${meta.tip[uiLang] || meta.tip.pt}`;

  els.promptExampleChips.innerHTML = "";
  const examples = meta.examples[uiLang] || meta.examples.pt;
  for (const example of examples) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "example-chip";
    chip.textContent = example;
    chip.addEventListener("click", () => {
      els.promptDescriptionInput.value = example;
      refreshGeneratedPrompt();
    });
    els.promptExampleChips.appendChild(chip);
  }

  updateTemplateMasterBarUI();
}

function updateTemplateMasterBarUI() {
  const showBar =
    state.promptState.layerId === "base" && state.promptState.mode === "new_outfit";
  els.templateMasterBar.hidden = !showBar;
  if (!showBar) return;

  if (state.template) {
    els.templateThumbImg.src = state.template.url;
    els.templateThumbImg.hidden = false;
    els.templateThumbPlaceholder.hidden = true;
    els.templateStatusText.textContent = t("templateSavedSub");
    els.uploadTemplateBtn.textContent = t("templateSwapBtn");
    els.downloadTemplateBtn.hidden = false;
  } else {
    els.templateThumbImg.hidden = true;
    els.templateThumbImg.removeAttribute("src");
    els.templateThumbPlaceholder.hidden = false;
    els.templateStatusText.textContent = t("templateEmptySub");
    els.uploadTemplateBtn.textContent = t("templateUploadBtn");
    els.downloadTemplateBtn.hidden = true;
  }
}

async function saveMasterTemplateFromFile(file) {
  if (!state.storage || !file) return;
  try {
    const drawable = await loadDrawableImage(file);
    let blob;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = drawable.width;
      canvas.height = drawable.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(drawable.source, 0, 0);
      blob = await canvasToBlob(canvas, "image/png");
    } finally {
      drawable.close();
    }

    state.template = await state.storage.saveTemplate(blob);
    updateTemplateMasterBarUI();
    showToast(t("toastTemplateSaved"), "success");
  } catch (err) {
    console.error("Erro ao salvar template:", err);
    showToast("Não foi possível salvar o Template Mestre.", "error");
  }
}

function refreshGeneratedPrompt() {
  els.promptOutputArea.value = buildModulePrompt({
    layerId: state.promptState.layerId,
    mode: state.promptState.mode,
    description: els.promptDescriptionInput.value,
    lang: state.promptState.lang,
  });
}

function openPromptModal(layerId = state.activeCategoryId) {
  state.promptState.layerId = layerId;
  els.promptLayerSelect.value = layerId;
  els.promptDescriptionInput.value = "";
  syncPromptLangButtons();
  populatePromptModesForLayer(layerId);
  refreshGeneratedPrompt();
  openModal("promptModal");
  setTimeout(() => els.promptDescriptionInput.focus(), 50);
}

async function copyPromptToClipboard() {
  const text = els.promptOutputArea.value.trim();
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    showToast(t("toastPromptCopied"), "success");
  } catch {
    els.promptOutputArea.select();
    document.execCommand("copy");
    showToast(t("toastPromptCopied"), "success");
  }
}

async function downloadTemplateWhiteReference() {
  if (!state.template) return;

  els.downloadTemplateBtn.disabled = true;
  try {
    const drawable = await loadDrawableImage(state.template.url);
    let blob;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = drawable.width;
      canvas.height = drawable.height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(drawable.source, 0, 0);
      blob = await canvasToBlob(canvas, "image/png");
    } finally {
      drawable.close();
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "template_gemini_branco.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(t("toastTemplateDownloaded"), "success");
  } catch (err) {
    console.error(err);
    showToast("Erro ao preparar o Template para download.", "error");
  } finally {
    els.downloadTemplateBtn.disabled = false;
  }
}

/* =========================================================================
   PRESETS & EXPRESSÕES
   ========================================================================= */

function getSelectedScopeInModal() {
  const checked = document.querySelector('input[name="presetScope"]:checked');
  return checked ? checked.value : "expression";
}

function updatePresetModalSummary() {
  const scope = getSelectedScopeInModal();
  const targetLayerIds =
    scope === "expression" ? EXPRESSION_LAYER_IDS : LAYERS.map((l) => l.id);

  const lines = targetLayerIds.map((id) => {
    const active = state.selected[id];
    return `<strong>${getLayerLabel(id)}:</strong> ${active ? active.name : t("noneItem")}`;
  });

  els.presetLayersSummary.innerHTML = lines.join(" &nbsp;·&nbsp; ");
}

function openSavePresetModal() {
  const anyActive = LAYERS.some((l) => Boolean(state.selected[l.id]));
  if (!anyActive) {
    showToast("Selecione ao menos uma camada antes de salvar.", "error");
    return;
  }

  els.presetNameInput.value = "";
  const exprRadio = document.querySelector('input[name="presetScope"][value="expression"]');
  if (exprRadio) exprRadio.checked = true;

  updatePresetModalSummary();
  openModal("presetModal");
  setTimeout(() => els.presetNameInput.focus(), 50);
}

async function confirmSavePreset() {
  const name = els.presetNameInput.value.trim();
  if (!name) {
    els.presetNameInput.focus();
    return;
  }

  const scope = getSelectedScopeInModal();
  const layerIds = scope === "expression" ? EXPRESSION_LAYER_IDS : LAYERS.map((l) => l.id);

  els.confirmSavePresetBtn.disabled = true;
  try {
    const thumbnail = await generatePresetThumbnail(LAYERS, state.selected);
    const preset = {
      id: `preset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      scope,
      layers: serializeSelection(layerIds),
      thumbnail,
      updatedAt: new Date().toISOString(),
    };

    state.projectData.presets.unshift(preset);
    state.activePresetId = preset.id;
    await persistProjectData();

    closeModal("presetModal");
    renderPresets();
    showToast(t("toastPresetSaved", { name }), "success");
  } catch (err) {
    console.error("Erro ao salvar preset:", err);
    showToast("Erro ao salvar preset.", "error");
  } finally {
    els.confirmSavePresetBtn.disabled = false;
  }
}

function applyPreset(preset) {
  const targetLayerIds =
    preset.scope === "expression" ? EXPRESSION_LAYER_IDS : LAYERS.map((l) => l.id);

  for (const layerId of targetLayerIds) {
    const filename = preset.layers?.[layerId] || null;
    if (!filename) {
      const cfg = getLayerConfig(layerId);
      if (!cfg?.required) {
        state.selected[layerId] = null;
      }
      continue;
    }
    const found = findItemByFilename(layerId, filename);
    if (found) state.selected[layerId] = found;
  }

  state.activePresetId = preset.id;
  renderAll();
  persistProjectData();
}

async function handleUpdatePreset(preset) {
  const ok = window.confirm(
    getLang() === "en"
      ? `Overwrite "${preset.name}" with the current stage?`
      : `Atualizar "${preset.name}" com a combinação atual do palco?`
  );
  if (!ok) return;

  const layerIds =
    preset.scope === "expression" ? EXPRESSION_LAYER_IDS : LAYERS.map((l) => l.id);

  try {
    preset.layers = serializeSelection(layerIds);
    preset.thumbnail = await generatePresetThumbnail(LAYERS, state.selected);
    preset.updatedAt = new Date().toISOString();
    state.activePresetId = preset.id;

    await persistProjectData();
    renderPresets();
    showToast(t("toastPresetUpdated", { name: preset.name }), "success");
  } catch (err) {
    console.error(err);
    showToast("Erro ao atualizar preset.", "error");
  }
}

async function handleRenamePreset(preset) {
  const nextName = window.prompt(
    getLang() === "en" ? "New preset name:" : "Novo nome do preset:",
    preset.name
  );
  if (!nextName || !nextName.trim()) return;
  preset.name = nextName.trim();
  preset.updatedAt = new Date().toISOString();
  await persistProjectData();
  renderPresets();
}

async function handleDeletePreset(preset) {
  const ok = window.confirm(
    getLang() === "en" ? `Delete preset "${preset.name}"?` : `Excluir o preset "${preset.name}"?`
  );
  if (!ok) return;

  state.projectData.presets = state.projectData.presets.filter((p) => p.id !== preset.id);
  if (state.activePresetId === preset.id) state.activePresetId = null;
  await persistProjectData();
  renderPresets();
}

/* =========================================================================
   EXPORTAÇÃO UNITÁRIA E EM LOTE (2048x2080)
   ========================================================================= */

function buildSingleExportFilename() {
  const activePreset = state.projectData.presets.find((p) => p.id === state.activePresetId);
  const bgSuffix = state.solidBlackBg ? "preto" : "transparente";
  if (activePreset) {
    return sanitizeFilename(`${activePreset.name}_${bgSuffix}`, ".png");
  }
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `chibi_${stamp}_${bgSuffix}.png`;
}

async function exportSinglePng() {
  if (state.isExporting) return;

  const hasAny = LAYERS.some((l) => Boolean(state.selected[l.id]));
  if (!hasAny) return;

  state.isExporting = true;
  els.downloadBtn.disabled = true;
  els.downloadBtnLabel.textContent = t("renderingBtn");

  try {
    const canvas = await composeLayersToCanvas(LAYERS, state.selected, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      solidBlackBg: state.solidBlackBg,
    });
    const blob = await canvasToBlob(canvas, "image/png");

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = buildSingleExportFilename();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    showToast(t("toastPngDownloaded"), "success");
  } catch (err) {
    console.error("Erro ao exportar PNG:", err);
    showToast("Erro ao exportar PNG.", "error");
  } finally {
    state.isExporting = false;
    els.downloadBtn.disabled = false;
    els.downloadBtnLabel.textContent = t("downloadPngBtn");
  }
}

function openBatchExportModal() {
  const presets = state.projectData.presets || [];
  if (presets.length === 0) return;

  els.batchSolidBlackCheck.checked = state.solidBlackBg;
  els.batchProgressWrap.hidden = true;
  els.batchProgressFill.style.width = "0%";
  els.batchPresetsChecklist.innerHTML = "";

  for (const preset of presets) {
    const row = document.createElement("label");
    row.className = "batch-item";

    const left = document.createElement("div");
    left.className = "batch-item-left";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = preset.id;
    cb.checked = true;

    const name = document.createElement("span");
    name.className = "batch-item-name";
    name.textContent = preset.name;

    left.appendChild(cb);
    left.appendChild(name);

    const badge = document.createElement("span");
    badge.className =
      "scope-badge " + (preset.scope === "expression" ? "is-expression" : "is-full");
    badge.textContent = preset.scope === "expression" ? t("badgeExpression") : t("badgeFull");

    row.appendChild(left);
    row.appendChild(badge);
    els.batchPresetsChecklist.appendChild(row);
  }

  openModal("batchExportModal");
}

function buildSelectedMapForPreset(preset) {
  const map = { ...state.selected };
  const targetLayerIds =
    preset.scope === "expression" ? EXPRESSION_LAYER_IDS : LAYERS.map((l) => l.id);

  for (const layerId of targetLayerIds) {
    const filename = preset.layers?.[layerId] || null;
    map[layerId] = filename ? findItemByFilename(layerId, filename) : null;
  }
  return map;
}

async function confirmBatchExport() {
  if (!state.storage) return;

  const checkedIds = Array.from(
    els.batchPresetsChecklist.querySelectorAll('input[type="checkbox"]:checked')
  ).map((el) => el.value);

  const selectedPresets = state.projectData.presets.filter((p) => checkedIds.includes(p.id));
  if (selectedPresets.length === 0) return;

  const solidBlackBg = els.batchSolidBlackCheck.checked;
  els.confirmBatchExportBtn.disabled = true;
  els.batchProgressWrap.hidden = false;

  try {
    for (let i = 0; i < selectedPresets.length; i++) {
      const preset = selectedPresets[i];
      const filename = sanitizeFilename(preset.name, ".png");

      els.batchProgressLabel.textContent = `${i + 1}/${selectedPresets.length}: ${filename}`;
      els.batchProgressFill.style.width = `${Math.round((i / selectedPresets.length) * 100)}%`;

      const layerMap = buildSelectedMapForPreset(preset);
      const canvas = await composeLayersToCanvas(LAYERS, layerMap, {
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        solidBlackBg,
      });
      const blob = await canvasToBlob(canvas, "image/png");
      await state.storage.saveExportPng(filename, blob);
    }

    els.batchProgressFill.style.width = "100%";
    showToast(
      t("toastBatchSaved", { n: selectedPresets.length, project: state.storage.projectName }),
      "success"
    );
    setTimeout(() => closeModal("batchExportModal"), 550);
  } catch (err) {
    console.error("Erro na exportação em lote:", err);
    showToast("Erro ao exportar presets em lote.", "error");
  } finally {
    els.confirmBatchExportBtn.disabled = false;
  }
}

/* =========================================================================
   CONTROLES: ALEATÓRIO, RESETAR E MODAIS
   ========================================================================= */

function randomizeCombination() {
  const skipChanceMap = { extras: 0.45, acessorios: 0.45 };

  for (const layer of LAYERS) {
    const items = getItems(layer.id);
    if (items.length === 0) {
      state.selected[layer.id] = null;
      continue;
    }
    const skipChance = skipChanceMap[layer.id] || 0;
    if (!layer.required && skipChance > 0 && Math.random() < skipChance) {
      state.selected[layer.id] = null;
    } else {
      state.selected[layer.id] = items[Math.floor(Math.random() * items.length)];
    }
  }

  state.activePresetId = null;
  renderAll();
  persistProjectData();
}

function resetToCleanBase() {
  for (const layer of LAYERS) {
    if (layer.required) {
      state.selected[layer.id] = state.selected[layer.id] || getItems(layer.id)[0] || null;
    } else {
      state.selected[layer.id] = null;
    }
  }
  state.activePresetId = null;
  renderAll();
  persistProjectData();
  showToast(t("toastResetBase"));
}

function openModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.hidden = false;
}

function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.hidden = true;
  if (modalId === "importModal") {
    closeImportSessionResources();
  }
}

/* =========================================================================
   EVENTOS & INICIALIZAÇÃO
   ========================================================================= */

function bindImportCanvasPointerEvents() {
  const frame = els.importPreviewFrame;

  frame.addEventListener("contextmenu", (e) => e.preventDefault());

  frame.addEventListener("pointerdown", (e) => {
    const s = state.importSession;
    if (!s.processedSource) return;

    const wantsPan = e.button === 1 || e.button === 2 || (e.button === 0 && s.spacePressed);
    if (wantsPan) {
      e.preventDefault();
      frame.setPointerCapture(e.pointerId);
      s.pointer.active = true;
      s.pointer.mode = "pan";
      s.pointer.pointerId = e.pointerId;
      s.pointer.startX = e.clientX;
      s.pointer.startY = e.clientY;
      s.pointer.origPanX = s.viewPanX;
      s.pointer.origPanY = s.viewPanY;
      frame.classList.add("is-panning", "is-dragging");
      return;
    }

    if (e.button !== 0) return;
    e.preventDefault();

    if (s.tool === "wand-erase") {
      applyWandAtClientPoint(e.clientX, e.clientY);
      return;
    }

    frame.setPointerCapture(e.pointerId);
    s.pointer.active = true;
    s.pointer.pointerId = e.pointerId;
    s.pointer.lastMaskPt = null;

    if (s.tool === "move") {
      s.pointer.mode = "move";
      s.pointer.startX = e.clientX;
      s.pointer.startY = e.clientY;
      s.pointer.origOffsetX = s.transform.offsetX;
      s.pointer.origOffsetY = s.transform.offsetY;
      frame.classList.add("is-dragging");
    } else {
      s.pointer.mode = "brush";
      pushMaskHistory();
      paintOnImportMask(e.clientX, e.clientY, true);
    }
  });

  frame.addEventListener("pointermove", (e) => {
    const s = state.importSession;
    if (!s.spacePressed) {
      updateBrushCursorVisual(e.clientX, e.clientY);
    } else {
      els.brushCursor.hidden = true;
    }

    if (!s.pointer.active || e.pointerId !== s.pointer.pointerId) return;

    if (s.pointer.mode === "pan") {
      s.viewPanX = s.pointer.origPanX + (e.clientX - s.pointer.startX);
      s.viewPanY = s.pointer.origPanY + (e.clientY - s.pointer.startY);
      applyViewportTransform();
      return;
    }

    if (s.pointer.mode === "move") {
      const rect = els.importPreviewCanvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      s.transform.offsetX = s.pointer.origOffsetX + (e.clientX - s.pointer.startX) / rect.width;
      s.transform.offsetY = s.pointer.origOffsetY + (e.clientY - s.pointer.startY) / rect.height;
      redrawImportStage();
    } else if (s.pointer.mode === "brush") {
      paintOnImportMask(e.clientX, e.clientY, false);
    }
  });

  const endPointer = (e) => {
    const s = state.importSession;
    if (!s.pointer.active || e.pointerId !== s.pointer.pointerId) return;
    s.pointer.active = false;
    s.pointer.mode = null;
    s.pointer.pointerId = null;
    s.pointer.lastMaskPt = null;
    frame.classList.remove("is-dragging", "is-panning");
  };

  frame.addEventListener("pointerup", endPointer);
  frame.addEventListener("pointercancel", endPointer);
  frame.addEventListener("pointerleave", () => {
    els.brushCursor.hidden = true;
  });

  frame.addEventListener(
    "wheel",
    (e) => {
      const s = state.importSession;
      if (!s.processedSource) return;
      e.preventDefault();
      // Shift + Roda ajusta o Tamanho da Peça; Roda normal dá zoom na lupa da tela
      if (e.shiftKey) {
        const curPct = Math.round(s.transform.scale * 100);
        const delta = curPct <= 20 ? 1 : 3;
        setPieceScalePercent(curPct + (e.deltaY < 0 ? delta : -delta));
        return;
      }
      const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      setViewportZoom(s.viewZoom * factor, e.clientX, e.clientY);
    },
    { passive: false }
  );
}

function bindEvents() {
  // Idioma global (PT padrão / EN alternativa)
  els.uiLangBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchUiLanguage(btn.dataset.uiLang));
  });

  // Welcome / Trocar pasta
  els.openFolderBtn.addEventListener("click", async () => {
    try {
      const handle = await pickProjectDirectory();
      await connectProjectDirectory(handle);
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error(err);
        showToast("Não foi possível abrir a pasta selecionada.", "error");
      }
    }
  });

  els.reopenLastBtn.addEventListener("click", async () => {
    if (!state.savedHandle) return;
    try {
      const granted = await ensureReadWritePermission(state.savedHandle, { request: true });
      if (!granted) return;
      await connectProjectDirectory(state.savedHandle);
    } catch (err) {
      console.error(err);
      await clearSavedDirectoryHandle();
      els.reopenLastBtn.hidden = true;
    }
  });

  els.switchFolderBtn.addEventListener("click", async () => {
    try {
      const handle = await pickProjectDirectory();
      await connectProjectDirectory(handle);
    } catch (err) {
      if (err?.name !== "AbortError") console.error(err);
    }
  });

  els.reloadBtn.addEventListener("click", async () => {
    if (!state.storage) return;
    els.reloadBtn.disabled = true;
    try {
      state.projectData = await state.storage.readProjectData();
      await reloadCatalog();
      showToast(t("toastReloaded"), "success");
    } catch (err) {
      console.error(err);
    } finally {
      els.reloadBtn.disabled = false;
    }
  });

  // Entrada Gemini
  els.openGeminiInboxBtn.addEventListener("click", openGeminiInboxModal);
  els.refreshGeminiInboxBtn.addEventListener("click", () => refreshGeminiInbox({ notify: true }));
  els.geminiOpenPromptBtn.addEventListener("click", () => {
    closeModal("geminiInboxModal");
    openPromptModal(state.activeCategoryId);
  });

  // Adicionar peças
  els.addAssetBtn.addEventListener("click", () => {
    els.assetFileInput.value = "";
    els.assetFileInput.click();
  });

  els.emptyAddBaseBtn.addEventListener("click", () => {
    state.activeCategoryId = "base";
    renderCategoryTabs();
    renderItemsGrid();
    els.assetFileInput.value = "";
    els.assetFileInput.click();
  });

  els.assetFileInput.addEventListener("change", (e) => {
    if (e.target.files?.length) {
      openImportModal(e.target.files, state.activeCategoryId);
    }
  });

  // Fazedor de Prompts
  els.openPromptBuilderBtn.addEventListener("click", () => openPromptModal(state.activeCategoryId));
  els.categoryPromptBtn.addEventListener("click", () => openPromptModal(state.activeCategoryId));

  els.promptLayerSelect.addEventListener("change", (e) => {
    state.promptState.layerId = e.target.value;
    populatePromptModesForLayer(state.promptState.layerId);
    refreshGeneratedPrompt();
  });

  els.promptModeSelect.addEventListener("change", (e) => {
    state.promptState.mode = e.target.value;
    updateTemplateMasterBarUI();
    refreshGeneratedPrompt();
  });

  els.uploadTemplateBtn.addEventListener("click", () => {
    els.templateFileInput.value = "";
    els.templateFileInput.click();
  });

  els.templateFileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) saveMasterTemplateFromFile(file);
  });

  els.downloadTemplateBtn.addEventListener("click", downloadTemplateWhiteReference);
  els.promptDescriptionInput.addEventListener("input", refreshGeneratedPrompt);

  els.promptLangBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.promptState.lang = btn.dataset.promptLang;
      syncPromptLangButtons();
      refreshGeneratedPrompt();
    });
  });

  els.copyPromptBtn.addEventListener("click", copyPromptToClipboard);

  // Drag & Drop global
  let dragCounter = 0;
  window.addEventListener("dragenter", (e) => {
    if (!state.storage || !e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    dragCounter += 1;
    els.dropOverlayTarget.textContent = t("dropTarget", {
      layer: getLayerLabel(state.activeCategoryId),
    });
    els.dropOverlay.hidden = false;
  });

  window.addEventListener("dragover", (e) => {
    if (!state.storage || !e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
  });

  window.addEventListener("dragleave", () => {
    if (dragCounter > 0) dragCounter -= 1;
    if (dragCounter === 0) els.dropOverlay.hidden = true;
  });

  window.addEventListener("drop", (e) => {
    if (!state.storage) return;
    e.preventDefault();
    dragCounter = 0;
    els.dropOverlay.hidden = true;
    if (e.dataTransfer?.files?.length) {
      openImportModal(e.dataTransfer.files, state.activeCategoryId);
    }
  });

  // Controles do palco
  els.randomBtn.addEventListener("click", randomizeCombination);
  els.resetBtn.addEventListener("click", resetToCleanBase);
  els.downloadBtn.addEventListener("click", exportSinglePng);
  els.solidBlackCheckbox.addEventListener("change", (e) => {
    state.solidBlackBg = e.target.checked;
    renderStage();
    persistProjectData();
  });

  // Presets
  els.savePresetBtn.addEventListener("click", openSavePresetModal);
  els.confirmSavePresetBtn.addEventListener("click", confirmSavePreset);
  els.batchExportBtn.addEventListener("click", openBatchExportModal);

  els.filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      state.presetFilter = pill.dataset.presetFilter;
      els.filterPills.forEach((p) => p.classList.toggle("is-active", p === pill));
      renderPresets();
    });
  });

  document.querySelectorAll('input[name="presetScope"]').forEach((radio) => {
    radio.addEventListener("change", updatePresetModalSummary);
  });

  els.presetNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      confirmSavePreset();
    }
  });

  // Controles da Mesa de Encaixe
  bindImportCanvasPointerEvents();

  els.importToolBtns.forEach((btn) => {
    btn.addEventListener("click", () => setImportTool(btn.dataset.importTool));
  });

  els.importUndoBtn.addEventListener("click", undoImportMask);
  els.importRestoreMaskBtn.addEventListener("click", fillImportMask);

  els.viewZoomInBtn.addEventListener("click", () => setViewportZoom(state.importSession.viewZoom * 1.35));
  els.viewZoomOutBtn.addEventListener("click", () => setViewportZoom(state.importSession.viewZoom / 1.35));
  els.viewZoomResetBtn.addEventListener("click", resetViewportZoom);

  els.importBrushRange.addEventListener("input", (e) => {
    state.importSession.brushSize = Number(e.target.value);
    els.importBrushValue.textContent = `${state.importSession.brushSize} px`;
  });

  els.importWandToleranceRange.addEventListener("input", (e) => {
    state.importSession.wandTolerance = Number(e.target.value);
    els.importWandToleranceValue.textContent = String(state.importSession.wandTolerance);
  });

  els.importWandExpandCheck.addEventListener("change", (e) => {
    state.importSession.wandExpand = e.target.checked;
  });

  els.importShowRefCheck.addEventListener("change", (e) => {
    state.importSession.showRef = e.target.checked;
    redrawImportStage();
  });

  els.importRefOpacityRange.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    state.importSession.refOpacity = val / 100;
    els.importRefOpacityVal.textContent = `${val}%`;
    redrawImportStage();
  });

  els.toggleImportPreviewBg.addEventListener("click", () => {
    state.importSession.previewDarkBg = !state.importSession.previewDarkBg;
    els.importPreviewFrame.classList.toggle("bg-solid-black", state.importSession.previewDarkBg);
    els.importPreviewFrame.classList.toggle("bg-checkerboard", !state.importSession.previewDarkBg);
    updateImportPreviewBgLabel();
  });

  els.importCategorySelect.addEventListener("change", async () => {
    updateImportFilenameHint();
    const layerId = els.importCategorySelect.value;
    state.importSession.refCanvas = await buildReferenceCanvas(layerId);
    els.importShowRefCheck.disabled = !state.importSession.refCanvas;
    redrawImportStage();
  });

  els.importNameInput.addEventListener("input", updateImportFilenameHint);

  els.importResetTransformBtn.addEventListener("click", () => {
    state.importSession.transform = {
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      rotation: 0,
      fit: els.importFitSelect.value,
    };
    syncTransformControlsUI();
    redrawImportStage();
  });

  els.importScaleRange.addEventListener("input", (e) => {
    setPieceScalePercent(Number(e.target.value));
  });

  els.importScaleMinusBtn.addEventListener("click", () => {
    const cur = Math.round(state.importSession.transform.scale * 100);
    setPieceScalePercent(cur - (cur <= 20 ? 1 : 2));
  });

  els.importScalePlusBtn.addEventListener("click", () => {
    const cur = Math.round(state.importSession.transform.scale * 100);
    setPieceScalePercent(cur + (cur < 20 ? 1 : 2));
  });

  els.importRotateRange.addEventListener("input", (e) => {
    const deg = Number(e.target.value);
    state.importSession.transform.rotation = deg;
    els.importRotateValue.textContent = `${deg}°`;
    redrawImportStage();
  });

  els.importFitSelect.addEventListener("change", (e) => {
    state.importSession.transform.fit = e.target.value;
    redrawImportStage();
  });

  els.importRemoveBgCheck.addEventListener("change", rebuildImportProcessedSource);
  els.importBgModeSelect.addEventListener("change", rebuildImportProcessedSource);
  els.importThresholdRange.addEventListener("input", rebuildImportProcessedSource);
  els.importSoftnessRange.addEventListener("input", rebuildImportProcessedSource);
  els.confirmImportBtn.addEventListener("click", confirmImportAssets);

  // Batch export
  els.batchSelectAllBtn.addEventListener("click", () => {
    els.batchPresetsChecklist
      .querySelectorAll('input[type="checkbox"]')
      .forEach((cb) => (cb.checked = true));
  });

  els.batchSelectNoneBtn.addEventListener("click", () => {
    els.batchPresetsChecklist
      .querySelectorAll('input[type="checkbox"]')
      .forEach((cb) => (cb.checked = false));
  });

  els.confirmBatchExportBtn.addEventListener("click", confirmBatchExport);

  // Fechamento de modais & atalhos
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  window.addEventListener("keydown", (e) => {
    const typing =
      document.activeElement?.tagName === "INPUT" ||
      document.activeElement?.tagName === "TEXTAREA";

    if (e.code === "Space" && !els.importModal.hidden && !typing) {
      e.preventDefault();
      state.importSession.spacePressed = true;
      els.importPreviewFrame.classList.add("is-panning");
      els.brushCursor.hidden = true;
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !els.importModal.hidden && !typing) {
      e.preventDefault();
      undoImportMask();
      return;
    }

    if (e.key !== "Escape") return;
    for (const id of [
      "importModal",
      "presetModal",
      "batchExportModal",
      "promptModal",
      "geminiInboxModal",
    ]) {
      const el = document.getElementById(id);
      if (el && !el.hidden) closeModal(id);
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      state.importSession.spacePressed = false;
      els.importPreviewFrame.classList.remove("is-panning");
    }
  });

  // PWA Install Prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    els.installPwaBtn.hidden = false;
  });

  els.installPwaBtn.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    els.installPwaBtn.hidden = true;
  });
}

async function registerServiceWorker() {
  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch (err) {
      console.warn("Service Worker não registrado:", err);
    }
  }
}

async function init() {
  bindEvents();
  applyUiTranslations();
  registerServiceWorker();

  if (!isFileSystemAccessSupported()) {
    els.unsupportedBanner.hidden = false;
    els.openFolderBtn.disabled = true;
    return;
  }

  const savedHandle = await getSavedDirectoryHandle();
  if (savedHandle) {
    state.savedHandle = savedHandle;
    els.reopenLastLabel.textContent = t("reopenLast", { name: savedHandle.name });
    els.reopenLastBtn.hidden = false;
    els.openFolderLabel.textContent = t("openOtherFolder");

    try {
      const alreadyGranted = await ensureReadWritePermission(savedHandle, { request: false });
      if (alreadyGranted) {
        await connectProjectDirectory(savedHandle);
      }
    } catch {
      // Aguarda clique do usuário
    }
  }
}

init();
