import React, { useEffect, useState } from "react";
import storage from "../services/storage";
import { useNavigate } from "react-router-dom";

/*
  PadManagerPage
  - Lists pad blob entries stored in IndexedDB (type === 'pad').
  - Shows which pad slots reference each blob (padMapping).
  - Allows: play, download, delete, assign-to-pad (pad1/pad2/pad3), bulk prune (delete orphans).
*/

export default function PadManagerPage() {
  const [padSamples, setPadSamples] = useState([]);
  const [padMapping, setPadMapping] = useState(storage.loadPadMapping());
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function refresh() {
    setLoading(true);
    try {
      const pads = await storage.listPadSamples();
      setPadSamples(pads || []);
      setPadMapping(storage.loadPadMapping());
    } catch (e) {
      console.error("PadManager refresh failed", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // subscribe to storage events so UI refreshes when pads/mapping change
    const onPads = () => refresh();
    const onMap = () => refresh();
    storage.on("padSamplesChanged", onPads);
    storage.on("padMappingChanged", onMap);
    storage.on("roundsChanged", onMap);
    return () => {
      storage.off("padSamplesChanged", onPads);
      storage.off("padMappingChanged", onMap);
      storage.off("roundsChanged", onMap);
    };
  }, []);

  function usedBy(id) {
    const used = [];
    Object.entries(padMapping).forEach(([k, v]) => {
      if (v === id) used.push(k);
    });
    return used;
  }

  async function handleDownload(blobRecord) {
    const url = URL.createObjectURL(blobRecord.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = blobRecord.meta && blobRecord.meta.filename ? blobRecord.meta.filename : `pad_${blobRecord.id}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete pad sample " + id + " ? This will remove it from IndexedDB and clear mappings.")) return;
    try {
      await storage.deletePadSample(id);
      await refresh();
    } catch (e) {
      alert("Delete failed: " + e.message);
    }
  }

  async function handleAssign(id, padSlot) {
    const map = storage.loadPadMapping();
    map[padSlot] = id;
    storage.savePadMapping(map);
    setPadMapping(map);
    alert(`Assigned blob ${id} to ${padSlot}`);
  }

  function toggleSelect(id) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function bulkDeleteSelected() {
    if (!selectedIds.length) return alert("No items selected");
    if (!window.confirm("Delete selected pad blobs?")) return;
    for (const id of selectedIds) {
      try { await storage.deletePadSample(id); } catch (e) { console.warn("Failed delete", id, e); }
    }
    setSelectedIds([]);
    await refresh();
  }

  // compute orphan blobs (not referenced by mapping and not referenced by rounds)
  function orphanIds() {
    const map = storage.loadPadMapping();
    const referenced = new Set(Object.values(map).filter(Boolean));
    // optionally consider references from rounds if any (we don't store pad samples in rounds now)
    return padSamples.map(p => p.id).filter(id => !referenced.has(id));
  }

  async function bulkPruneOrphans() {
    const orphans = orphanIds();
    if (!orphans.length) return alert("No orphan pad blobs to prune");
    if (!window.confirm(`Delete ${orphans.length} orphan pad blobs?`)) return;
    for (const id of orphans) {
      try { await storage.deletePadSample(id); } catch (e) { console.warn("Prune failed", id, e); }
    }
    await refresh();
    alert("Pruned orphan pad blobs");
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Pad Manager</h1>
        <div className="space-x-2">
          <button className="px-3 py-1 bg-gray-200 rounded" onClick={() => nav(-1)}>Back</button>
          <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={refresh}>Refresh</button>
        </div>
      </div>

      <div className="mb-3 text-sm text-gray-700">Manage pad sample blobs stored locally (IndexedDB). Deleting unassigns mappings. Everything is stored locally only.</div>

      <div className="mb-3">
        <button onClick={bulkPruneOrphans} className="px-3 py-1 bg-red-500 text-white rounded mr-2">Prune Orphan Blobs</button>
        <button onClick={bulkDeleteSelected} className="px-3 py-1 bg-red-400 text-white rounded">Delete Selected</button>
      </div>

      {loading ? <div>Loading...</div> : (
        <div className="space-y-3">
          {padSamples.length ? padSamples.slice().reverse().map(p => (
            <div key={p.id} className="border p-3 rounded flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="flex items-start space-x-3">
                <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleSelect(p.id)} />
                <div>
                  <div className="font-semibold">ID: {p.id} {p.meta && p.meta.filename ? `— ${p.meta.filename}` : ""}</div>
                  <div className="text-xs text-gray-600">Created: {p.createdAt}</div>
                  <div className="text-xs text-gray-600">Meta: {p.meta ? JSON.stringify(p.meta) : ""}</div>
                  <div className="text-xs mt-1">Used by: {usedBy(p.id).length ? usedBy(p.id).join(", ") : "none"}</div>
                </div>
              </div>

              <div className="flex items-center space-x-2 mt-3 md:mt-0">
                <audio controls src={URL.createObjectURL(p.blob)} />
                <button className="px-2 py-1 bg-blue-600 text-white rounded text-xs" onClick={() => handleDownload(p)}>Download</button>
                <button className="px-2 py-1 bg-red-500 text-white rounded text-xs" onClick={() => handleDelete(p.id)}>Delete</button>

                <div className="flex items-center space-x-1">
                  <label className="text-xs">Assign:</label>
                  <select className="text-xs border rounded p-1" value={padMapping.pad1 === p.id ? "pad1" : padMapping.pad2 === p.id ? "pad2" : padMapping.pad3 === p.id ? "pad3" : ""} onChange={(e) => {
                    const v = e.target.value;
                    if (v) handleAssign(p.id, v);
                  }}>
                    <option value="">---</option>
                    <option value="pad1">pad1</option>
                    <option value="pad2">pad2</option>
                    <option value="pad3">pad3</option>
                  </select>
                </div>
              </div>
            </div>
          )) : <div>No pad samples stored yet.</div>}
        </div>
      )}
    </div>
  );
}



