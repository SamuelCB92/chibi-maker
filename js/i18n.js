/**
 * Internacionalização enxuta do Chibi Maker 2D.
 * Idioma padrão: Português (pt). Alternativa: Inglês (en).
 */

const LANG_STORAGE_KEY = "chibi-maker-lang";

export const TRANSLATIONS = {
  pt: {
    appTitle: "Chibi Maker 2D",
    appSubtitle: "Estúdio de personagens e expressões · 2048 × 2080",
    welcomeDesc:
      "Escolha uma pasta no seu computador para guardar sua personagem. O app cria automaticamente as subpastas de camadas, a pasta <code>gemini/</code> para suas imagens geradas e salva todas as expressões direto no seu disco — 100% offline.",
    unsupportedTitle: "Pasta Local indisponível neste navegador.",
    unsupportedBody:
      "Abra no <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong> ou <strong>Opera</strong> (no computador). Se estiver usando <strong>Brave</strong>, ative <code>brave://flags/#file-system-access-api</code> (Enabled) e reinicie.",
    reopenLast: 'Reabrir pasta "{name}"',
    openFolder: "Escolher ou Criar Pasta do Projeto",
    openOtherFolder: "Escolher outra pasta / Novo projeto",
    welcomeTip1:
      "<strong>1. Gere no Gemini:</strong> use o Fazedor de Prompt e salve as imagens na pasta <code>gemini/</code> do projeto.",
    welcomeTip2:
      "<strong>2. Encaixe no app:</strong> abra a <strong>Entrada Gemini</strong>, remova o fundo branco e alinhe a peça em segundos.",
    welcomeTip3:
      "<strong>3. Monte e exporte:</strong> salve expressões reutilizáveis e exporte tudo em <strong>2048 × 2080</strong> na pasta <code>exports/</code>.",

    // Topbar & Sidebar
    geminiInboxBtn: "Entrada Gemini",
    promptBuilderBtn: "Gerar Prompt",
    installAppBtn: "Instalar App",
    addBtn: "Adicionar",
    promptShortBtn: "Prompt",
    noneItem: "Nenhum",
    activeLayerOne: "1 camada ativa",
    activeLayersMany: "{n} camadas ativas",
    bgTransparent: "Fundo: Transparente",
    bgSolidBlack: "Fundo: Preto sólido (#000000)",
    randomBtn: "Aleatório",
    resetBtn: "Resetar",
    solidBlackLabel: "Fundo preto sólido (#000000)",
    solidBlackHint: "Desmarcado = transparente",
    downloadPngBtn: "Baixar PNG (2048×2080)",
    renderingBtn: "Renderizando 2048×2080...",

    // Palco vazio
    emptyStageTitle: "Comece adicionando sua primeira Base",
    emptyStageDesc:
      "Salve imagens do Gemini na pasta <code>gemini/</code> (e clique em <strong>Entrada Gemini</strong>) ou clique abaixo para importar direto do computador.",
    emptyStageAddBtn: "+ Adicionar imagem em Bases",
    emptyCategoryHtml:
      'Nenhuma peça em <code>{folder}/</code> ainda.<br />Use <strong>Entrada Gemini</strong> no topo ou clique em <strong>+ Adicionar</strong>.',

    // Presets
    presetsTitle: "Expressões & Looks",
    presetsSavedOne: "1 preset salvo",
    presetsSavedMany: "{n} presets salvos",
    saveBtn: "Salvar",
    filterAll: "Todos",
    filterExpression: "Expressões",
    filterFull: "Looks",
    badgeExpression: "Expressão",
    badgeFull: "Look",
    updatePresetBtn: "Atualizar",
    batchExportBtn: "Exportar em Lote → exports/",
    presetsEmptyAll:
      "Monte uma expressão no palco e clique em <strong>+ Salvar</strong> para reutilizar em todos os seus vídeos.",
    presetsEmptyFiltered: "Nenhum preset encontrado neste filtro.",

    // Drag & Drop
    dropTitle: "Solte as imagens para importar",
    dropTarget: 'Serão abertas na Mesa de Encaixe para a camada "{layer}".',

    // Modal Entrada Gemini
    geminiModalTitle: "📥 Caixa de Entrada Gemini",
    geminiModalSub: "Imagens salvas na pasta gemini/ do seu projeto, prontas para importar",
    geminiRefreshBtn: "Atualizar pasta",
    geminiEmptyHtml:
      "A pasta <code>gemini/</code> está vazia.<br /><br />Gere uma imagem no Gemini usando o <strong>Gerar Prompt</strong>, salve-a dentro da pasta <code>{project}/gemini/</code> e clique em <strong>Atualizar pasta</strong>.",
    geminiImportAction: "Importar",
    geminiOpenPromptBtn: "✨ Abrir Fazedor de Prompt",

    // Modal Importador / Mesa de Encaixe
    importModalTitle: "Mesa de Encaixe (2048 × 2080)",
    importModalSub: "Ajuste o tamanho, alinhe sobre a personagem e limpe o fundo antes de salvar",
    toolMove: "Mover",
    toolWand: "Varinha",
    toolErase: "Borracha",
    toolRestore: "Restaurar",
    undoBtn: "Desfazer",
    clearEraserBtn: "Restaurar tudo",
    zoomLabel: "Lupa",
    brushLabel: "Pincel",
    toleranceLabel: "Tolerância",
    expandBorderLabel: "+1px borda",
    refCheckLabel: "Personagem de referência",
    bgCheckerLabel: "Fundo: Xadrez",
    bgBlackLabel: "Fundo: #000000",
    hintMove: "Arraste a peça para posicionar · Use Tamanho (2%–250%) à direita · Roda usa a lupa",
    hintWand: "Clique em áreas de fundo ou sombra para apagar até o contorno",
    hintErase: "Pinte para apagar sobras · Roda usa a lupa · Botão direito move a câmera",
    hintRestore: "Pinte para recuperar áreas apagadas · Ctrl+Z desfaz",
    destLayerLabel: "Camada destino",
    pieceNameLabel: "Nome da peça",
    pieceNamePlaceholder: "Ex: Olho Feliz, Vestido Roxo...",
    willSaveAs: "Salvo em: {layer}/{file}",
    fitCardTitle: "Tamanho & Posição",
    resetFitBtn: "Centralizar",
    baseAlignTipHtml:
      "💡 Ao importar uma nova roupa em <strong>Bases</strong>, alinhe a <strong>cabeça</strong> sobre a referência para todas as expressões encaixarem.",
    pieceScaleLabel: "Tamanho da peça",
    pieceRotateLabel: "Girar",
    initialFitLabel: "Enquadramento inicial",
    fitContain: "Manter proporção e centralizar (padrão)",
    fitStretch: "Esticar para 2048 × 2080",
    fitCover: "Preencher cortando excesso",
    removeBgTitle: "Remover fundo branco",
    removeBgSub: "Transforma o branco em transparência automaticamente",
    bgModeLabel: "Modo de recorte",
    bgModeBorder: "Preservar branco interno (recomendado p/ Bases, Olhos e Roupas)",
    bgModeGlobal: "Remover todo branco (Global)",
    sensitivityLabel: "Sensibilidade ao branco",
    softnessLabel: "Suavização de bordas (anti-halo)",
    cancelBtn: "Cancelar",
    closeBtn: "Fechar",
    savePieceBtn: "Salvar PNG (2048×2080)",
    savePieceUpdateBtn: "Salvar alterações",
    saveBatchBtn: "Salvar {n} PNGs (2048×2080)",
    processingBtn: "Processando 2048×2080...",

    // Modal Salvar Preset
    presetModalTitle: "Salvar Expressão ou Look",
    presetModalSub: "Salvo automaticamente na sua pasta do projeto",
    presetNameLabel: "Nome",
    presetNamePlaceholder: "Ex: Feliz, Brava, Susto, Pensativa...",
    presetTypeLabel: "O que salvar?",
    presetExprTitle: "Expressão Facial",
    presetExprDesc: "Salva Olhos, Bocas, Sobrancelhas e Extras. Funciona em cima de qualquer roupa!",
    presetFullTitle: "Look Completo",
    presetFullDesc: "Salva todas as 6 camadas (Base/roupa, Acessórios e expressão).",
    confirmSavePresetBtn: "Salvar Preset",

    // Modal Lote
    batchModalTitle: "Exportar Expressões em Lote",
    batchModalSub: "Grava todos os PNGs (2048 × 2080) direto na pasta <code>exports/</code>",
    batchNoteHtml:
      "Presets de <strong>Expressão</strong> serão exportados usando a <strong>Base (roupa)</strong> e os <strong>Acessórios</strong> ativos no palco agora.",
    selectAllBtn: "Selecionar todos",
    selectNoneBtn: "Limpar",
    batchBlackBg: "Fundo preto (#000000)",
    confirmBatchBtn: "Exportar selecionados",

    // Modal Prompt
    promptModalTitle: "✨ Fazedor de Prompt (Gemini)",
    promptModalSub: "Copie o prompt, gere no Gemini e salve a imagem na pasta gemini/ do projeto",
    promptLayerLabel: "Módulo / Camada",
    promptModeLabel: "Modo",
    promptDescLabel: "O que você quer gerar?",
    promptOutputLabel: "Prompt pronto para colar no Gemini",
    templateTitle: "Template Mestre (sem roupa)",
    templateSavedSub: "Salvo em template.png — baixe e anexe no Gemini",
    templateEmptySub: "Envie sua chibi sem roupa para gerar todas as roupas a partir dela",
    templateUploadBtn: "📤 Enviar Template",
    templateSwapBtn: "Trocar",
    templateDownloadBtn: "🖼️ Baixar p/ Gemini",
    copyPromptBtn: "📋 Copiar Prompt",

    // Camadas
    layers: {
      base: { label: "Bases", desc: "Personagem com roupa/pose (rosto liso, cabeça alinhada)" },
      extras: { label: "Extras", desc: "Blush, gotas de suor e efeitos faciais" },
      olhos: { label: "Olhos", desc: "Estilos e expressões dos olhos" },
      bocas: { label: "Bocas", desc: "Bocas e expressões" },
      sobrancelhas: { label: "Sobrancelhas", desc: "Expressões de sobrancelhas" },
      acessorios: { label: "Acessórios", desc: "Chapéus, laços, óculos e itens soltos" },
    },

    // Toasts & prompts
    toastFolderConnected: 'Pasta "{name}" conectada!',
    toastReloaded: "Pasta recarregada!",
    toastPromptCopied: "Prompt copiado!",
    toastTemplateSaved: "Template Mestre salvo em template.png!",
    toastTemplateDownloaded: "Template em fundo branco baixado! Anexe no Gemini.",
    toastResetBase: "Personagem resetada para a base limpa.",
    toastPngDownloaded: "PNG (2048×2080) baixado!",
    toastPresetSaved: 'Preset "{name}" salvo!',
    toastPresetUpdated: 'Preset "{name}" atualizado!',
    toastPieceSaved: "Peça salva em {layer}/{file}!",
    toastBatchSaved: "{n} PNG(s) salvos em {project}/exports/!",
  },

  en: {
    appTitle: "Chibi Maker 2D",
    appSubtitle: "Character & expression studio · 2048 × 2080",
    welcomeDesc:
      "Pick a folder on your computer to store your character. The app automatically creates the layer subfolders, a <code>gemini/</code> inbox folder for generated images, and saves all presets right on disk — 100% offline.",
    unsupportedTitle: "Local Folder is unavailable in this browser.",
    unsupportedBody:
      "Open this app in <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, or <strong>Opera</strong> (desktop). On <strong>Brave</strong>, enable <code>brave://flags/#file-system-access-api</code> and relaunch.",
    reopenLast: 'Reopen folder "{name}"',
    openFolder: "Choose or Create Project Folder",
    openOtherFolder: "Choose another folder / New project",
    welcomeTip1:
      "<strong>1. Generate in Gemini:</strong> use the Prompt Builder and save images into your project's <code>gemini/</code> folder.",
    welcomeTip2:
      "<strong>2. Fit in the app:</strong> open the <strong>Gemini Inbox</strong>, remove the white background, and align in seconds.",
    welcomeTip3:
      "<strong>3. Assemble & export:</strong> save reusable expressions and batch-export <strong>2048 × 2080</strong> PNGs into <code>exports/</code>.",

    geminiInboxBtn: "Gemini Inbox",
    promptBuilderBtn: "Prompt Builder",
    installAppBtn: "Install App",
    addBtn: "Add",
    promptShortBtn: "Prompt",
    noneItem: "None",
    activeLayerOne: "1 active layer",
    activeLayersMany: "{n} active layers",
    bgTransparent: "Background: Transparent",
    bgSolidBlack: "Background: Solid black (#000000)",
    randomBtn: "Randomize",
    resetBtn: "Reset",
    solidBlackLabel: "Solid black background (#000000)",
    solidBlackHint: "Unchecked = transparent",
    downloadPngBtn: "Download PNG (2048×2080)",
    renderingBtn: "Rendering 2048×2080...",

    emptyStageTitle: "Start by adding your first Base",
    emptyStageDesc:
      "Save Gemini images into <code>gemini/</code> (and click <strong>Gemini Inbox</strong>) or click below to import from your computer.",
    emptyStageAddBtn: "+ Add image to Bases",
    emptyCategoryHtml:
      'No assets in <code>{folder}/</code> yet.<br />Use <strong>Gemini Inbox</strong> at the top or click <strong>+ Add</strong>.',

    presetsTitle: "Expressions & Looks",
    presetsSavedOne: "1 saved preset",
    presetsSavedMany: "{n} saved presets",
    saveBtn: "Save",
    filterAll: "All",
    filterExpression: "Expressions",
    filterFull: "Looks",
    badgeExpression: "Expression",
    badgeFull: "Look",
    updatePresetBtn: "Update",
    batchExportBtn: "Batch Export → exports/",
    presetsEmptyAll:
      "Build an expression on stage and click <strong>+ Save</strong> to reuse it across all your videos.",
    presetsEmptyFiltered: "No presets match this filter.",

    dropTitle: "Drop images to import",
    dropTarget: 'Will open in the Alignment Desk for "{layer}".',

    geminiModalTitle: "📥 Gemini Inbox",
    geminiModalSub: "Images saved in your project's gemini/ folder, ready to import",
    geminiRefreshBtn: "Refresh folder",
    geminiEmptyHtml:
      "The <code>gemini/</code> folder is empty.<br /><br />Generate an image in Gemini using the <strong>Prompt Builder</strong>, save it inside <code>{project}/gemini/</code>, and click <strong>Refresh folder</strong>.",
    geminiImportAction: "Import",
    geminiOpenPromptBtn: "✨ Open Prompt Builder",

    importModalTitle: "Alignment Desk (2048 × 2080)",
    importModalSub: "Resize, align over your character, and clean the background before saving",
    toolMove: "Move",
    toolWand: "Wand",
    toolErase: "Eraser",
    toolRestore: "Restore",
    undoBtn: "Undo",
    clearEraserBtn: "Reset eraser",
    zoomLabel: "Zoom",
    brushLabel: "Brush",
    toleranceLabel: "Tolerance",
    expandBorderLabel: "+1px edge",
    refCheckLabel: "Reference character",
    bgCheckerLabel: "BG: Checker",
    bgBlackLabel: "BG: #000000",
    hintMove: "Drag piece to align · Use Piece Size (2%–250%) on the right · Wheel zooms view",
    hintWand: "Click background or shadow areas to erase up to the outline",
    hintErase: "Paint to erase unwanted areas · Wheel zooms · Right-drag pans view",
    hintRestore: "Paint to restore erased areas · Ctrl+Z undoes",
    destLayerLabel: "Target layer",
    pieceNameLabel: "Piece name",
    pieceNamePlaceholder: "e.g. Happy Eyes, Purple Dress...",
    willSaveAs: "Saved to: {layer}/{file}",
    fitCardTitle: "Size & Position",
    resetFitBtn: "Center",
    baseAlignTipHtml:
      "💡 When importing a new outfit into <strong>Bases</strong>, align the <strong>head</strong> over the reference so all expressions keep fitting.",
    pieceScaleLabel: "Piece size",
    pieceRotateLabel: "Rotate",
    initialFitLabel: "Initial framing",
    fitContain: "Keep aspect ratio & center (default)",
    fitStretch: "Stretch to 2048 × 2080",
    fitCover: "Fill & crop overflow",
    removeBgTitle: "Remove white background",
    removeBgSub: "Turns white pixels into clean transparency",
    bgModeLabel: "Cutout mode",
    bgModeBorder: "Preserve interior white (recommended for Bases, Eyes & Outfits)",
    bgModeGlobal: "Remove all white (Global)",
    sensitivityLabel: "White sensitivity",
    softnessLabel: "Edge smoothing (anti-halo)",
    cancelBtn: "Cancel",
    closeBtn: "Close",
    savePieceBtn: "Save PNG (2048×2080)",
    savePieceUpdateBtn: "Save changes",
    saveBatchBtn: "Save {n} PNGs (2048×2080)",
    processingBtn: "Processing 2048×2080...",

    presetModalTitle: "Save Expression or Look",
    presetModalSub: "Saved automatically inside your project folder",
    presetNameLabel: "Name",
    presetNamePlaceholder: "e.g. Happy, Angry, Surprised, Thinking...",
    presetTypeLabel: "What to save?",
    presetExprTitle: "Facial Expression",
    presetExprDesc: "Saves Eyes, Mouths, Eyebrows, and Extras. Works on top of any outfit!",
    presetFullTitle: "Full Look",
    presetFullDesc: "Saves all 6 layers (Base/outfit, Accessories, and expression).",
    confirmSavePresetBtn: "Save Preset",

    batchModalTitle: "Batch Export Presets",
    batchModalSub: "Writes all PNGs (2048 × 2080) directly into <code>exports/</code>",
    batchNoteHtml:
      "<strong>Expression</strong> presets will be rendered using the currently active <strong>Base (outfit)</strong> and <strong>Accessories</strong>.",
    selectAllBtn: "Select all",
    selectNoneBtn: "Clear",
    batchBlackBg: "Solid black (#000000)",
    confirmBatchBtn: "Export selected",

    promptModalTitle: "✨ Prompt Builder (Gemini)",
    promptModalSub: "Copy the prompt, generate in Gemini, and save the image in your project's gemini/ folder",
    promptLayerLabel: "Module / Layer",
    promptModeLabel: "Mode",
    promptDescLabel: "What do you want to generate?",
    promptOutputLabel: "Ready-to-paste Gemini prompt",
    templateTitle: "Master Template (no outfit)",
    templateSavedSub: "Saved in template.png — download & attach in Gemini",
    templateEmptySub: "Upload your plain chibi template to generate all outfits from it",
    templateUploadBtn: "📤 Upload Template",
    templateSwapBtn: "Replace",
    templateDownloadBtn: "🖼️ Download for Gemini",
    copyPromptBtn: "📋 Copy Prompt",

    layers: {
      base: { label: "Bases", desc: "Character with outfit/pose (blank face, aligned head)" },
      extras: { label: "Extras", desc: "Blush, sweat drops, and facial effects" },
      olhos: { label: "Eyes", desc: "Eye styles and expressions" },
      bocas: { label: "Mouths", desc: "Mouths and expressions" },
      sobrancelhas: { label: "Eyebrows", desc: "Eyebrow expressions" },
      acessorios: { label: "Accessories", desc: "Hats, bows, glasses, and loose items" },
    },

    toastFolderConnected: 'Folder "{name}" connected!',
    toastReloaded: "Folder reloaded!",
    toastPromptCopied: "Prompt copied!",
    toastTemplateSaved: "Master Template saved to template.png!",
    toastTemplateDownloaded: "White-background template downloaded! Attach it in Gemini.",
    toastResetBase: "Character reset to clean base.",
    toastPngDownloaded: "PNG (2048×2080) downloaded!",
    toastPresetSaved: 'Preset "{name}" saved!',
    toastPresetUpdated: 'Preset "{name}" updated!',
    toastPieceSaved: "Saved to {layer}/{file}!",
    toastBatchSaved: "{n} PNG(s) saved to {project}/exports/!",
  },
};

let currentLang = loadInitialLang();

function loadInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "pt" || saved === "en") return saved;
  } catch {
    // ambiente sem localStorage (ex: testes Node)
  }
  return "pt"; // Padrão: Português
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === "en" ? "en" : "pt";
  try {
    localStorage.setItem(LANG_STORAGE_KEY, currentLang);
  } catch {
    // silencioso
  }
  return currentLang;
}

export function t(key, vars = {}) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.pt;
  let value = dict[key] ?? TRANSLATIONS.pt[key] ?? key;
  if (typeof value !== "string") return value;
  for (const [k, v] of Object.entries(vars)) {
    value = value.replaceAll(`{${k}}`, String(v));
  }
  return value;
}

export function getLayerLabel(layerId) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.pt;
  return dict.layers?.[layerId]?.label || layerId;
}

export function getLayerDesc(layerId) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.pt;
  return dict.layers?.[layerId]?.desc || "";
}
