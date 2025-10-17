// src/services/storage.js
// LocalStorage for rounds metadata and centralized pad-sample mapping.
// Uses indexedDb for blob storage (recordings, pad samples, large attachments)
// Includes a small EventTarget emitter (storage.on / storage.off / storage.emit)
// so components can react to changes (padMappingChanged, padSamplesChanged, roundsChanged).

import indexedDb from "./indexedDb";

const STORAGE_KEY = "wwts_rounds_v1";
const PAD_MAPPING_KEY = "wwts_pad_samples";

const emitter = new EventTarget();
function emit(name, detail) { emitter.dispatchEvent(new CustomEvent(name, { detail })); }
function on(name, cb) { emitter.addEventListener(name, cb); }
function off(name, cb) { emitter.removeEventListener(name, cb); }

function loadRounds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load rounds", e);
    return [];
  }
}

function saveRounds(rounds) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rounds));
    emit("roundsChanged", { rounds });
  } catch (e) {
    console.error("Failed to save rounds", e);
  }
}

function addRound(round) {
  const rounds = loadRounds();
  rounds.push(round);
  saveRounds(rounds);
  return rounds;
}

function clearRounds() {
  saveRounds([]);
}

// IndexedDB-backed recording helpers (returns numeric id)
async function saveRecordingBlob(blob, meta = {}) {
  try {
    const id = await indexedDb.saveBlob(blob, meta);
    emit("recordingsChanged", { id });
    return id;
  } catch (e) {
    console.error("Failed to save recording to IndexedDB", e);
    throw e;
  }
}

async function getRecordingUrl(id) {
  try {
    if (!id) return null;
    const url = await indexedDb.getBlobUrl(id);
    return url;
  } catch (e) {
    console.error("Failed to get recording url", e);
    return null;
  }
}

/* Pad sample management
  - mapping is simple object saved in localStorage under PAD_MAPPING_KEY:
    { pad1: <id|null>, pad2: <id|null>, pad3: <id|null> }
  - actual blobs are stored in IndexedDB using indexedDb.saveBlob / deleteBlob
*/
function loadPadMapping() {
  try {
    const raw = localStorage.getItem(PAD_MAPPING_KEY);
    if (!raw) return { pad1: null, pad2: null, pad3: null };
    return JSON.parse(raw);
  } catch (e) {
    console.warn("Failed to read pad mapping", e);
    return { pad1: null, pad2: null, pad3: null };
  }
}

function savePadMapping(map) {
  try {
    localStorage.setItem(PAD_MAPPING_KEY, JSON.stringify(map));
    emit("padMappingChanged", { mapping: map });
  } catch (e) {
    console.warn("Failed to save pad mapping", e);
  }
}

// Save pad blob to IndexedDB and return id. Emits padSamplesChanged.
async function savePadSample(blobOrFile, meta = {}) {
  try {
    const id = await indexedDb.saveBlob(blobOrFile, { ...meta, type: "pad" });
    emit("padSamplesChanged", { id });
    return id;
  } catch (e) {
    console.error("Failed to save pad sample", e);
    throw e;
  }
}

// Delete pad blob by id. Also remove any mapping references to this id, emits events.
async function deletePadSample(id) {
  try {
    await indexedDb.deleteBlob(id);
    // remove references from mapping
    const map = loadPadMapping();
    let changed = false;
    Object.keys(map).forEach(k => {
      if (map[k] === id) {
        map[k] = null;
        changed = true;
      }
    });
    if (changed) savePadMapping(map);
    emit("padSamplesChanged", { deletedId: id });
    return true;
  } catch (e) {
    console.error("Failed to delete pad sample", e);
    throw e;
  }
}

// List all blobs (filter to pads if desired)
async function listPadSamples() {
  try {
    const all = await indexedDb.listBlobs();
    // return only those with meta.type === 'pad'
    const pads = (all || []).filter(item => item.meta && item.meta.type === "pad");
    return pads;
  } catch (e) {
    console.error("Failed to list pad blobs", e);
    return [];
  }
}

async function getPadSampleUrl(id) {
  try {
    if (!id) return null;
    const rec = await indexedDb.getBlobRecord(id);
    if (!rec || !rec.blob) return null;
    return URL.createObjectURL(rec.blob);
  } catch (e) {
    console.error("Failed to get pad sample url", e);
    return null;
  }
}

const storageApi = {
  // rounds
  loadRounds,
  saveRounds,
  addRound,
  clearRounds,
  // recordings
  saveRecordingBlob,
  getRecordingUrl,
  // pads
  loadPadMapping,
  savePadMapping,
  savePadSample,
  deletePadSample,
  listPadSamples,
  getPadSampleUrl,
  // events
  on,
  off,
  emit,
};

export default storageApi;



