export const CANVAS_WIDTH = 2048;
export const CANVAS_HEIGHT = 2080;

export const PROJECT_FILE_NAME = "project.json";
export const TEMPLATE_FILE_NAME = "template.png";
export const GEMINI_INBOX_DIR_NAME = "gemini";
export const EXPORTS_DIR_NAME = "exports";

// Ordem fixa de profundidade no eixo Z (do fundo para a frente)
// Caminho 1: cada roupa/pose é uma variação na camada 'base' (com cabeça alinhada).
export const LAYERS = [
  {
    id: "base",
    label: "Bases",
    description: "Personagem com roupa/pose (rosto liso, cabeça alinhada)",
    zIndex: 1,
    required: true,
    isExpression: false,
  },
  {
    id: "extras",
    label: "Extras",
    description: "Blush, gotas de suor e efeitos faciais",
    zIndex: 2,
    required: false,
    isExpression: true,
  },
  {
    id: "olhos",
    label: "Olhos",
    description: "Estilos e expressões dos olhos",
    zIndex: 3,
    required: false,
    isExpression: true,
  },
  {
    id: "bocas",
    label: "Bocas",
    description: "Bocas e expressões",
    zIndex: 4,
    required: false,
    isExpression: true,
  },
  {
    id: "sobrancelhas",
    label: "Sobrancelhas",
    description: "Expressões de sobrancelhas",
    zIndex: 5,
    required: false,
    isExpression: true,
  },
  {
    id: "acessorios",
    label: "Acessórios",
    description: "Chapéus, laços, óculos e itens soltos",
    zIndex: 6,
    required: false,
    isExpression: false,
  },
];

export const EXPRESSION_LAYER_IDS = LAYERS.filter((l) => l.isExpression).map((l) => l.id);

export const SUPPORTED_IMPORT_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".bmp"];

export function getLayerConfig(layerId) {
  return LAYERS.find((l) => l.id === layerId) || null;
}

export function formatDisplayName(filename) {
  const stem = filename.replace(/\.[^.]+$/, "");
  const cleaned = stem.replace(/[_\-]+/g, " ").trim();
  if (!cleaned) return filename;
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function sanitizeFilename(rawName, extension = ".png") {
  const stripped = String(rawName || "")
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const base = stripped || `peca_${Date.now()}`;
  return `${base}${extension}`;
}
