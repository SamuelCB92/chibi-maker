import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./config.js";

/**
 * Carrega um Blob/File ou URL como imagem desenhável em Canvas.
 */
export async function loadDrawableImage(blobOrUrl) {
  if (blobOrUrl instanceof Blob && typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(blobOrUrl);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close() {
        bitmap.close();
      },
    };
  }

  const url = blobOrUrl instanceof Blob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
  const shouldRevoke = blobOrUrl instanceof Blob;

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Falha ao carregar imagem."));
    el.src = url;
  });

  return {
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    close() {
      if (shouldRevoke) URL.revokeObjectURL(url);
    },
  };
}

/**
 * Flood-fill 4-conectado a partir das 4 bordas sobre máscara booleana (Uint8Array 0/1).
 */
function borderFloodFill(candidateMask, width, height) {
  const total = width * height;
  const exterior = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (idx) => {
    if (candidateMask[idx] && !exterior[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(y * width);
    enqueue(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueue(idx - 1);
    if (x < width - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - width);
    if (y < height - 1) enqueue(idx + width);
  }

  return exterior;
}

/**
 * Dilatação separável (horizontal + vertical) de raio r em Uint8Array (0/1).
 */
function dilateMask(mask, width, height, radius = 2) {
  const temp = new Uint8Array(width * height);
  const out = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let count = 0;
    const initEnd = Math.min(width - 1, radius);
    for (let x = 0; x <= initEnd; x++) count += mask[rowOffset + x];

    for (let x = 0; x < width; x++) {
      temp[rowOffset + x] = count > 0 ? 1 : 0;
      const removeX = x - radius;
      const addX = x + radius + 1;
      if (removeX >= 0) count -= mask[rowOffset + removeX];
      if (addX < width) count += mask[rowOffset + addX];
    }
  }

  for (let x = 0; x < width; x++) {
    let count = 0;
    const initEnd = Math.min(height - 1, radius);
    for (let y = 0; y <= initEnd; y++) count += temp[y * width + x];

    for (let y = 0; y < height; y++) {
      out[y * width + x] = count > 0 ? 1 : 0;
      const removeY = y - radius;
      const addY = y + radius + 1;
      if (removeY >= 0) count -= temp[removeY * width + x];
      if (addY < height) count += temp[addY * width + x];
    }
  }

  return out;
}

/**
 * Remove fundo branco/quase branco de um ImageData in-place,
 * com suavização de bordas e descontaminação de halo branco (defringe).
 */
export function removeWhiteBackgroundFromImageData(
  imageData,
  { threshold = 242, softness = 24, mode = "borda" } = {}
) {
  const { data, width, height } = imageData;
  const total = width * height;

  const dCut = Math.max(0, 255 - threshold);
  const dSoft = dCut + Math.max(0, softness);
  const invSoftRange = softness > 0 ? 1 / softness : 0;

  const dist = new Float32Array(total);
  const hardCandidate = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const dr = 255 - data[p];
    const dg = 255 - data[p + 1];
    const db = 255 - data[p + 2];
    const d = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
    dist[i] = d;
    if (d <= dCut) {
      hardCandidate[i] = 1;
    }
  }

  let hardRemove = hardCandidate;
  let softAllowed = null;

  if (mode === "borda") {
    const exterior = borderFloodFill(hardCandidate, width, height);
    hardRemove = exterior;
    if (softness > 0) {
      softAllowed = dilateMask(exterior, width, height, 2);
    }
  }

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const origAlpha = data[p + 3] / 255;
    if (origAlpha <= 0) continue;

    if (hardRemove[i]) {
      data[p] = 0;
      data[p + 1] = 0;
      data[p + 2] = 0;
      data[p + 3] = 0;
      continue;
    }

    if (softness > 0) {
      const d = dist[i];
      if (d > dCut && d < dSoft && (softAllowed === null || softAllowed[i])) {
        const factor = Math.max(0, Math.min(1, (d - dCut) * invSoftRange));
        const newAlpha = origAlpha * factor;

        if (newAlpha <= 0.004) {
          data[p] = 0;
          data[p + 1] = 0;
          data[p + 2] = 0;
          data[p + 3] = 0;
        } else {
          const safeFactor = Math.max(factor, 0.08);
          const matte = (1 - safeFactor) * 255;
          data[p] = Math.max(0, Math.min(255, Math.round((data[p] - matte) / safeFactor)));
          data[p + 1] = Math.max(0, Math.min(255, Math.round((data[p + 1] - matte) / safeFactor)));
          data[p + 2] = Math.max(0, Math.min(255, Math.round((data[p + 2] - matte) / safeFactor)));
          data[p + 3] = Math.max(0, Math.min(255, Math.round(newAlpha * 255)));
        }
      }
    }
  }

  return imageData;
}

/**
 * Calcula dimensões base da peça dentro de um destino (dstW, dstH) segundo o modo fit.
 */
export function computeBaseDrawSize(srcW, srcH, dstW, dstH, fit = "contain") {
  if (fit === "stretch") {
    return { baseW: dstW, baseH: dstH };
  }
  if (fit === "cover") {
    const s = Math.max(dstW / srcW, dstH / srcH);
    return { baseW: srcW * s, baseH: srcH * s };
  }
  const s = Math.min(dstW / srcW, dstH / srcH);
  return { baseW: srcW * s, baseH: srcH * s };
}

/**
 * Mapeia um ponto (px, py) do canvas de preview para coordenadas (mx, my) na máscara da peça.
 */
export function previewPointToMaskPoint(
  px,
  py,
  dstW,
  dstH,
  srcW,
  srcH,
  maskW,
  maskH,
  transform
) {
  const { offsetX = 0, offsetY = 0, scale = 1, rotation = 0, fit = "contain" } = transform;
  const { baseW, baseH } = computeBaseDrawSize(srcW, srcH, dstW, dstH, fit);

  const cx = dstW / 2 + offsetX * dstW;
  const cy = dstH / 2 + offsetY * dstH;
  const dx = px - cx;
  const dy = py - cy;

  const rad = (-rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const safeScale = Math.max(0.05, scale);

  const rx = (dx * cos - dy * sin) / safeScale;
  const ry = (dx * sin + dy * cos) / safeScale;

  const u = (rx + baseW / 2) / baseW;
  const v = (ry + baseH / 2) / baseH;

  return {
    mx: u * maskW,
    my: v * maskH,
    maskUnitsPerPreviewPx: maskW / Math.max(1, baseW * safeScale),
  };
}

/**
 * Prepara o canvas de origem já com fundo branco removido (para preview rápido em 60fps).
 */
export function buildProcessedSourceCanvas(drawable, options = {}, maxDim = 1024) {
  const { removeBg = true, threshold = 242, softness = 24, mode = "borda" } = options;

  const scale = maxDim ? Math.min(1, maxDim / Math.max(drawable.width, drawable.height)) : 1;
  const w = Math.max(1, Math.round(drawable.width * scale));
  const h = Math.max(1, Math.round(drawable.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(drawable.source, 0, 0, w, h);

  if (removeBg) {
    const imgData = ctx.getImageData(0, 0, w, h);
    removeWhiteBackgroundFromImageData(imgData, { threshold, softness, mode });
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

/**
 * Cria uma máscara branca (100% visível) ou vazia (0% visível) com o aspecto da imagem fonte.
 */
export function createMaskCanvas(srcW, srcH, { maxDim = 1024, filled = true } = {}) {
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (filled) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  return canvas;
}

/**
 * Varinha Mágica (flood-fill 4-conectado por similaridade de cor) aplicada sobre a máscara.
 * Retorna o número de pixels modificados.
 */
export function applyMagicWandToMaskData(
  sourceImageData,
  maskImageData,
  seedX,
  seedY,
  { tolerance = 28, mode = "erase", expandPx = 1 } = {}
) {
  const { data: src, width, height } = sourceImageData;
  const mask = maskImageData.data;

  const sx = Math.floor(seedX);
  const sy = Math.floor(seedY);
  if (sx < 0 || sx >= width || sy < 0 || sy >= height) return 0;

  const seedIdx = sy * width + sx;
  const sp = seedIdx * 4;
  const sa = src[sp + 3];
  if (sa < 8) return 0;

  const sr = src[sp];
  const sg = src[sp + 1];
  const sb = src[sp + 2];
  const tolSq = tolerance * tolerance * 3;

  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  visited[seedIdx] = 1;
  queue[tail++] = seedIdx;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < width - 1 ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y < height - 1 ? idx + width : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const nIdx = neighbors[k];
      if (nIdx < 0 || visited[nIdx]) continue;
      const np = nIdx * 4;
      if (src[np + 3] < 8) continue;

      const dr = src[np] - sr;
      const dg = src[np + 1] - sg;
      const db = src[np + 2] - sb;
      if (dr * dr + dg * dg + db * db <= tolSq) {
        visited[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  const targetMask = expandPx > 0 ? dilateMask(visited, width, height, expandPx) : visited;
  let changed = 0;

  if (mode === "erase") {
    for (let i = 0; i < total; i++) {
      if (!targetMask[i]) continue;
      const p = i * 4;
      if (mask[p + 3] !== 0) {
        mask[p] = 0;
        mask[p + 1] = 0;
        mask[p + 2] = 0;
        mask[p + 3] = 0;
        changed += 1;
      }
    }
  } else {
    for (let i = 0; i < total; i++) {
      if (!targetMask[i]) continue;
      const p = i * 4;
      if (src[p + 3] < 8) continue;
      if (mask[p + 3] !== 255) {
        mask[p] = 255;
        mask[p + 1] = 255;
        mask[p + 2] = 255;
        mask[p + 3] = 255;
        changed += 1;
      }
    }
  }

  return changed;
}

export function applyMagicWandToMaskCanvas(
  processedSourceCanvas,
  maskCanvas,
  seedX,
  seedY,
  options = {}
) {
  if (
    processedSourceCanvas.width !== maskCanvas.width ||
    processedSourceCanvas.height !== maskCanvas.height
  ) {
    return 0;
  }
  const srcCtx = processedSourceCanvas.getContext("2d", { willReadFrequently: true });
  const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  const srcData = srcCtx.getImageData(0, 0, processedSourceCanvas.width, processedSourceCanvas.height);
  const maskData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

  const changed = applyMagicWandToMaskData(srcData, maskData, seedX, seedY, options);
  if (changed > 0) {
    maskCtx.putImageData(maskData, 0, 0);
  }
  return changed;
}

/**
 * Aplica a máscara não-destrutiva sobre um canvas fonte, retornando um canvas recortado.
 */
function applyMaskToCanvas(sourceCanvas, maskCanvas) {
  if (!maskCanvas) return sourceCanvas;

  const out = document.createElement("canvas");
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(maskCanvas, 0, 0, out.width, out.height);
  ctx.globalCompositeOperation = "source-over";
  return out;
}

/**
 * Desenha uma peça com transformação (offsetX/Y normalizados, scale, rotation, fit) no contexto.
 */
export function drawTransformedPiece(ctx, pieceCanvas, dstW, dstH, transform = {}) {
  const { offsetX = 0, offsetY = 0, scale = 1, rotation = 0, fit = "contain" } = transform;
  const { baseW, baseH } = computeBaseDrawSize(
    pieceCanvas.width,
    pieceCanvas.height,
    dstW,
    dstH,
    fit
  );

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(dstW / 2 + offsetX * dstW, dstH / 2 + offsetY * dstH);
  if (rotation !== 0) {
    ctx.rotate((rotation * Math.PI) / 180);
  }
  if (scale !== 1) {
    ctx.scale(scale, scale);
  }
  ctx.drawImage(pieceCanvas, -baseW / 2, -baseH / 2, baseW, baseH);
  ctx.restore();
}

/**
 * Renderiza a Mesa de Encaixe (referência fantasma + peça recortada e transformada).
 * Usa resolução interna mais alta (960px) para manter nitidez mesmo com zoom de 400%-600%.
 */
export function renderAlignmentPreview(
  previewCanvas,
  processedSourceCanvas,
  maskCanvas,
  refCanvas,
  transform,
  { showRef = true, refOpacity = 0.55 } = {}
) {
  const previewH = 960;
  const previewW = Math.round((previewH * CANVAS_WIDTH) / CANVAS_HEIGHT);
  if (previewCanvas.width !== previewW || previewCanvas.height !== previewH) {
    previewCanvas.width = previewW;
    previewCanvas.height = previewH;
  }

  const ctx = previewCanvas.getContext("2d");
  ctx.clearRect(0, 0, previewW, previewH);

  // 1. Personagem de referência (fantasma) por baixo
  if (showRef && refCanvas) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, refOpacity));
    ctx.drawImage(refCanvas, 0, 0, previewW, previewH);
    ctx.restore();
  }

  // 2. Peça importada com máscara + transformações
  if (processedSourceCanvas) {
    const masked = applyMaskToCanvas(processedSourceCanvas, maskCanvas);
    drawTransformedPiece(ctx, masked, previewW, previewH, transform);
  }
}

/**
 * Processa um arquivo em resolução nativa, aplica remoção de fundo, máscara e transformações,
 * e gera o Blob PNG final em exatos 2048 x 2080 pixels.
 */
export async function processImageForAsset(file, options = {}, transform = {}, maskCanvas = null) {
  const drawable = await loadDrawableImage(file);
  try {
    const processed = buildProcessedSourceCanvas(drawable, options, 0);
    const masked = applyMaskToCanvas(processed, maskCanvas);

    const isIdentity =
      (transform.offsetX || 0) === 0 &&
      (transform.offsetY || 0) === 0 &&
      (transform.scale ?? 1) === 1 &&
      (transform.rotation || 0) === 0;

    if (isIdentity && masked.width === CANVAS_WIDTH && masked.height === CANVAS_HEIGHT) {
      return await canvasToBlob(masked, "image/png");
    }

    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = CANVAS_WIDTH;
    finalCanvas.height = CANVAS_HEIGHT;
    const ctx = finalCanvas.getContext("2d");
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawTransformedPiece(ctx, masked, CANVAS_WIDTH, CANVAS_HEIGHT, transform);

    return await canvasToBlob(finalCanvas, "image/png");
  } finally {
    drawable.close();
  }
}

export function canvasToBlob(canvas, type = "image/png", quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Falha ao gerar imagem."));
      },
      type,
      quality
    );
  });
}

/**
 * Compõe todas as camadas ativas (na ordem fixa Z1..Z8) em um canvas.
 * Aceita `solidBlackBg: true` ou `backgroundColor: "#ffffff"` (para gerar referência).
 */
export async function composeLayersToCanvas(
  layers,
  selectedItemsMap,
  {
    width = CANVAS_WIDTH,
    height = CANVAS_HEIGHT,
    solidBlackBg = false,
    backgroundColor = null,
    excludeLayerId = null,
  } = {}
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);

  const fill = backgroundColor || (solidBlackBg ? "#000000" : null);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
  }

  const orderedActive = layers
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex)
    .filter((layer) => layer.id !== excludeLayerId)
    .map((layer) => selectedItemsMap[layer.id])
    .filter(Boolean);

  const loaded = await Promise.all(orderedActive.map((item) => loadDrawableImage(item.url)));
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    for (const img of loaded) {
      ctx.drawImage(img.source, 0, 0, width, height);
    }
  } finally {
    for (const img of loaded) {
      img.close();
    }
  }

  return canvas;
}

/**
 * Gera uma miniatura compacta em WebP/PNG dataURL para armazenar em project.json nos presets.
 */
export async function generatePresetThumbnail(layers, selectedItemsMap) {
  const thumbH = 220;
  const thumbW = Math.round((thumbH * CANVAS_WIDTH) / CANVAS_HEIGHT);
  const canvas = await composeLayersToCanvas(layers, selectedItemsMap, {
    width: thumbW,
    height: thumbH,
    solidBlackBg: false,
  });
  const webp = canvas.toDataURL("image/webp", 0.85);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png");
}
