import {
  EXPORTS_DIR_NAME,
  GEMINI_INBOX_DIR_NAME,
  LAYERS,
  PROJECT_FILE_NAME,
  SUPPORTED_IMPORT_EXTENSIONS,
  TEMPLATE_FILE_NAME,
  formatDisplayName,
} from "./config.js";

const IDB_NAME = "chibi-maker-local-db";
const IDB_STORE = "handles";
const LAST_DIR_KEY = "lastProjectDir";

const naturalCollator = new Intl.Collator("pt-BR", {
  numeric: true,
  sensitivity: "base",
});

export function isFileSystemAccessSupported() {
  return typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";
}

function openHandleDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getSavedDirectoryHandle() {
  if (!isFileSystemAccessSupported()) return null;
  try {
    const db = await openHandleDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(LAST_DIR_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveDirectoryHandle(dirHandle) {
  try {
    const db = await openHandleDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(dirHandle, LAST_DIR_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("Não foi possível lembrar a pasta no IndexedDB:", err);
  }
}

export async function clearSavedDirectoryHandle() {
  try {
    const db = await openHandleDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(LAST_DIR_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // silencioso
  }
}

export async function ensureReadWritePermission(dirHandle, { request = true } = {}) {
  const opts = { mode: "readwrite" };
  let state = await dirHandle.queryPermission(opts);
  if (state === "granted") return true;
  if (!request) return false;
  state = await dirHandle.requestPermission(opts);
  return state === "granted";
}

export async function pickProjectDirectory() {
  const dirHandle = await window.showDirectoryPicker({
    id: "chibi-maker-project",
    mode: "readwrite",
  });
  await saveDirectoryHandle(dirHandle);
  return dirHandle;
}

export class LocalProjectStorage {
  constructor(dirHandle) {
    this.root = dirHandle;
    this.activeObjectUrls = [];
  }

  get projectName() {
    return this.root.name;
  }

  revokeAllUrls() {
    for (const url of this.activeObjectUrls) {
      URL.revokeObjectURL(url);
    }
    this.activeObjectUrls = [];
  }

  async ensureStructure() {
    for (const layer of LAYERS) {
      await this.root.getDirectoryHandle(layer.id, { create: true });
    }
    await this.root.getDirectoryHandle(GEMINI_INBOX_DIR_NAME, { create: true });
  }

  async readProjectData() {
    const defaultData = {
      version: 1,
      presets: [],
      lastSelection: {},
      settings: {
        solidBlackBg: false,
      },
    };

    try {
      const fileHandle = await this.root.getFileHandle(PROJECT_FILE_NAME);
      const file = await fileHandle.getFile();
      const text = await file.text();
      const parsed = JSON.parse(text);
      return {
        version: 1,
        presets: Array.isArray(parsed.presets) ? parsed.presets : [],
        lastSelection:
          parsed.lastSelection && typeof parsed.lastSelection === "object"
            ? parsed.lastSelection
            : {},
        settings: {
          solidBlackBg: Boolean(parsed.settings?.solidBlackBg),
        },
      };
    } catch {
      await this.writeProjectData(defaultData);
      return defaultData;
    }
  }

  async writeProjectData(data) {
    const fileHandle = await this.root.getFileHandle(PROJECT_FILE_NAME, { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(JSON.stringify(data, null, 2));
    } finally {
      await writable.close();
    }
  }

  async scanAssets() {
    this.revokeAllUrls();
    await this.ensureStructure();

    const catalog = {};

    for (const layer of LAYERS) {
      const dirHandle = await this.root.getDirectoryHandle(layer.id, { create: true });
      const entries = [];

      for await (const [name, handle] of dirHandle.entries()) {
        if (handle.kind !== "file") continue;
        if (name.startsWith(".")) continue;
        if (!name.toLowerCase().endsWith(".png")) continue;
        entries.push({ name, handle });
      }

      entries.sort((a, b) => naturalCollator.compare(a.name, b.name));

      const items = [];
      for (const { name, handle } of entries) {
        const file = await handle.getFile();
        const url = URL.createObjectURL(file);
        this.activeObjectUrls.push(url);
        items.push({
          id: `${layer.id}/${name}`,
          layerId: layer.id,
          filename: name,
          name: formatDisplayName(name),
          url,
          size: file.size,
          lastModified: file.lastModified,
        });
      }

      catalog[layer.id] = items;
    }

    return catalog;
  }

  async fileExistsInLayer(layerId, filename) {
    const dirHandle = await this.root.getDirectoryHandle(layerId, { create: true });
    try {
      await dirHandle.getFileHandle(filename);
      return true;
    } catch {
      return false;
    }
  }

  async resolveUniqueFilename(layerId, desiredFilename) {
    if (!(await this.fileExistsInLayer(layerId, desiredFilename))) {
      return desiredFilename;
    }
    const stem = desiredFilename.replace(/\.png$/i, "");
    let counter = 2;
    while (counter < 9999) {
      const candidate = `${stem}_${counter}.png`;
      if (!(await this.fileExistsInLayer(layerId, candidate))) {
        return candidate;
      }
      counter += 1;
    }
    return `${stem}_${Date.now()}.png`;
  }

  async saveAsset(layerId, desiredFilename, pngBlob, { overwrite = false } = {}) {
    const dirHandle = await this.root.getDirectoryHandle(layerId, { create: true });
    const finalName = overwrite
      ? desiredFilename
      : await this.resolveUniqueFilename(layerId, desiredFilename);

    const fileHandle = await dirHandle.getFileHandle(finalName, { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(pngBlob);
    } finally {
      await writable.close();
    }
    return finalName;
  }

  async deleteAsset(layerId, filename) {
    const dirHandle = await this.root.getDirectoryHandle(layerId, { create: false });
    await dirHandle.removeEntry(filename);
  }

  async renameAsset(layerId, oldFilename, newFilename) {
    if (oldFilename === newFilename) return oldFilename;
    const dirHandle = await this.root.getDirectoryHandle(layerId, { create: false });
    const finalName = await this.resolveUniqueFilename(layerId, newFilename);

    const oldHandle = await dirHandle.getFileHandle(oldFilename);
    const oldFile = await oldHandle.getFile();
    const buffer = await oldFile.arrayBuffer();

    const newHandle = await dirHandle.getFileHandle(finalName, { create: true });
    const writable = await newHandle.createWritable();
    try {
      await writable.write(buffer);
    } finally {
      await writable.close();
    }

    await dirHandle.removeEntry(oldFilename);
    return finalName;
  }

  async saveExportPng(filename, pngBlob) {
    const exportsDir = await this.root.getDirectoryHandle(EXPORTS_DIR_NAME, { create: true });
    const fileHandle = await exportsDir.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(pngBlob);
    } finally {
      await writable.close();
    }
    return `${EXPORTS_DIR_NAME}/${filename}`;
  }

  async readTemplate() {
    try {
      const fileHandle = await this.root.getFileHandle(TEMPLATE_FILE_NAME);
      const file = await fileHandle.getFile();
      const url = URL.createObjectURL(file);
      this.activeObjectUrls.push(url);
      return {
        filename: TEMPLATE_FILE_NAME,
        url,
        size: file.size,
        lastModified: file.lastModified,
      };
    } catch {
      return null;
    }
  }

  async saveTemplate(pngBlob) {
    const fileHandle = await this.root.getFileHandle(TEMPLATE_FILE_NAME, { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(pngBlob);
    } finally {
      await writable.close();
    }
    return await this.readTemplate();
  }

  async scanGeminiInbox() {
    const dirHandle = await this.root.getDirectoryHandle(GEMINI_INBOX_DIR_NAME, { create: true });
    const entries = [];

    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind !== "file" || name.startsWith(".")) continue;
      const lower = name.toLowerCase();
      if (!SUPPORTED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext))) continue;
      entries.push({ name, handle });
    }

    const items = [];
    for (const { name, handle } of entries) {
      const file = await handle.getFile();
      const url = URL.createObjectURL(file);
      this.activeObjectUrls.push(url);
      items.push({
        filename: name,
        name: formatDisplayName(name),
        file,
        url,
        size: file.size,
        lastModified: file.lastModified,
      });
    }

    // Mais recentes primeiro na caixa de entrada do Gemini
    items.sort((a, b) => b.lastModified - a.lastModified || naturalCollator.compare(a.filename, b.filename));
    return items;
  }

  async deleteGeminiInboxFile(filename) {
    const dirHandle = await this.root.getDirectoryHandle(GEMINI_INBOX_DIR_NAME, { create: false });
    await dirHandle.removeEntry(filename);
  }
}
