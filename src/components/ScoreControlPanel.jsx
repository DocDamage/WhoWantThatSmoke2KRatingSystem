// src/components/ScoreControlPanel.jsx
// Only changed AchievementsModal block to add Pad Manager and to call storage.listPadSamples / storage.deletePadSample

import React, { useMemo, useState } from "react";
import Timer from "./Timer";
import Modal from "./Modal";
import storage from "../services/storage";
import indexedDb from "../services/indexedDb";
import { v4 as uuidv4 } from "uuid";

const sliderLabels = [
  "Creativity",
  "Versatility",
  "Mix",
  "Drums",
  "Melody",
  "Bassline",
  "Energy",
  "Battle Ability",
  "Arrangement",
  "Sound Selection"
];

function Slider({ label, value, onChange }) {
  return (
    <div className="mb-2">
      <div className="flex justify-between items-center">
        <div className="slider-label">{label}</div>
        <div className="text-sm w-16 text-right">{Number(value).toFixed(2)}</div>
      </div>
      <input type="range" min="0" max="10" step="0.01" value={value} onChange={e => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
  );
}

export default function ScoreControlPanel({ lastRecordingId }) {
  const initialScores = useMemo(() => sliderLabels.reduce((a, l) => ({ ...a, [l]: 0 }), {}), []);
  const [c1, setC1] = useState({ ...initialScores });
  const [c2, setC2] = useState({ ...initialScores });
  const [modal, setModal] = useState(null);
  const [notesText, setNotesText] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [attachLastRecording, setAttachLastRecording] = useState(false);

  const total = s => Object.values(s).reduce((a, b) => a + b, 0).toFixed(2);

  function handleReset() {
    setC1({ ...initialScores });
    setC2({ ...initialScores });
    setNotesText("");
    setAttachments([]);
    setAttachLastRecording(false);
  }

  async function handleSubmit() {
    const round = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      contestant1: { ...c1, total: Number(total(c1)) },
      contestant2: { ...c2, total: Number(total(c2)) },
      notes: notesText,
      attachments: attachments,
    };
    if (attachLastRecording && lastRecordingId) {
      round.recordingId = lastRecordingId;
    }
    storage.addRound(round);
    alert("Round saved to local history" + (round.recordingId ? " (recording attached)" : ""));
    handleReset();
  }

  function onAttachFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAttachments(prev => [...prev, { name: file.name, type: file.type, dataUrl: reader.result }]);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-col md:flex-row md:space-x-6">
        {/* Contestant 1 */}
        <div className="md:w-1/3 pr-2 md:pr-4 border-r border-black">
          <h2 className="font-bold mb-2">Contestant 1</h2>
          {sliderLabels.map(label => <Slider key={`c1-${label}`} label={label} value={c1[label]} onChange={v => setC1(prev => ({ ...prev, [label]: v }))} />)}
          <div className="mt-2 font-semibold">Total: {total(c1)}</div>
        </div>

        {/* Center */}
        <div className="md:w-1/3 flex flex-col items-center px-4">
          <div className="mb-3">
            <button onClick={handleSubmit} className="bg-blue-600 text-white px-4 py-2 mr-2 rounded">Submit</button>
            <button onClick={handleReset} className="bg-gray-700 text-white px-4 py-2 rounded">Reset</button>
          </div>

          <div className="mb-3">
            <Timer initialSeconds={180} />
          </div>

          <div className="small-circle mt-2"><span className="text-sm">Info</span></div>

          <div className="mt-4 w-full">
            <label className="inline-flex items-center space-x-2">
              <input type="checkbox" checked={attachLastRecording} onChange={e => setAttachLastRecording(e.target.checked)} />
              <span className="text-sm">Attach last recording to next Submit</span>
            </label>
            <div className="text-xs text-gray-600 mt-1">Last recording ID: {lastRecordingId ? lastRecordingId : "None"}</div>
          </div>

          <div className="mt-6 w-full flex justify-between space-x-2">
            <button onClick={() => setModal("achievements")} className="flex-1 border px-2 py-2 rounded bg-white">Achievements & History</button>
            <button onClick={() => setModal("heatmap")} className="flex-1 border px-2 py-2 rounded bg-white">Heat Map</button>
            <button onClick={() => setModal("notes")} className="flex-1 border px-2 py-2 rounded bg-white">Battle Notes</button>
          </div>
        </div>

        {/* Contestant 2 */}
        <div className="md:w-1/3 pl-2 md:pl-4 border-l border-black">
          <h2 className="font-bold mb-2">Contestant 2</h2>
          {sliderLabels.map(label => <Slider key={`c2-${label}`} label={label} value={c2[label]} onChange={v => setC2(prev => ({ ...prev, [label]: v }))} />)}
          <div className="mt-2 font-semibold text-right">Total: {total(c2)}</div>
        </div>
      </div>

      <div className="flex justify-between px-2">
        <div className="text-xl font-bold"> {total(c1)} </div>
        <div className="text-xl font-bold"> {total(c2)} </div>
      </div>

      {/* Modals */}
      {modal === "achievements" && <Modal title="Achievements & History" onClose={() => setModal(null)} large><AchievementsModal onClose={() => setModal(null)} /></Modal>}
      {modal === "heatmap" && <Modal title="Heat Map" onClose={() => setModal(null)} large><HeatMapModal /></Modal>}
      {modal === "notes" && <Modal title="Battle Notes" onClose={() => setModal(null)} large>
        <div>
          <textarea className="w-full h-32 border p-2" placeholder="Enter notes..." value={notesText} onChange={e => setNotesText(e.target.value)} />
          <div className="mt-2">
            <label className="block text-sm mb-1">Attachments</label>
            <input type="file" onChange={onAttachFile} />
            <div className="mt-2">{attachments.map((a, i) => <div key={i} className="flex items-center space-x-2 mb-1"><div className="text-xs">{a.name}</div><button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-red-600 text-sm">Remove</button></div>)}</div>
          </div>
        </div>
      </Modal>}

    </div>
  );
}

/* AchievementsModal and HeatMapModal below include Pad Manager integration */

function AchievementsModal() {
  const [rounds, setRounds] = useState(storage.loadRounds());
  const [recordings, setRecordings] = useState([]);
  const [padSamples, setPadSamples] = useState([]);
  const [padMapping, setPadMapping] = useState(storage.loadPadMapping());

  async function refresh() {
    setRounds(storage.loadRounds());
    try {
      const recs = await indexedDb.listBlobs();
      setRecordings(recs || []);
    } catch (e) {
      console.error("Failed to list recordings", e);
      setRecordings([]);
    }
    try {
      const pads = await storage.listPadSamples();
      setPadSamples(pads || []);
    } catch (e) {
      console.error("Failed to list pad samples", e);
      setPadSamples([]);
    }
    setPadMapping(storage.loadPadMapping());
  }

  React.useEffect(() => { refresh(); }, []);

  function exportJSON() {
    const blob = new Blob([JSON.stringify(rounds, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wwts_rounds_${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    if (!rounds.length) {
      alert("No rounds to export");
      return;
    }
    const metrics = Object.keys(rounds[0].contestant1).filter(k => k !== "total");
    const headers = ["id", "timestamp", ...metrics.map(m => `c1_${m}`), "c1_total", ...metrics.map(m => `c2_${m}`), "c2_total", "notes", "attachments_count", "recordingId"];
    const rows = rounds.map(r => {
      const c1vals = metrics.map(m => r.contestant1[m] ?? "");
      const c2vals = metrics.map(m => r.contestant2[m] ?? "");
      return [r.id, r.timestamp, ...c1vals, r.contestant1.total, ...c2vals, r.contestant2.total, `"${(r.notes || "").replace(/"/g, '""')}"`, r.attachments ? r.attachments.length : 0, r.recordingId || ""];
    });
    const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wwts_rounds_${new Date().toISOString()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadRecording(blobRecord) {
    const url = URL.createObjectURL(blobRecord.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wwts_recording_${blobRecord.id}.webm`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteRecording(recId) {
    if (!window.confirm("Delete recording " + recId + " ?")) return;
    try {
      await indexedDb.deleteBlob(recId);
      await refresh();
    } catch (e) {
      alert("Delete failed: " + e.message);
    }
  }

  async function deletePadSample(id) {
    if (!window.confirm("Delete pad sample " + id + " ? This will also clear pad mapping references.")) return;
    try {
      await storage.deletePadSample(id);
      await refresh();
      alert("Pad sample deleted.");
    } catch (e) {
      alert("Delete failed: " + e.message);
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <div>
          <button onClick={refresh} className="px-3 py-1 bg-gray-200 rounded mr-2">Refresh</button>
          <button onClick={exportJSON} className="px-3 py-1 bg-blue-500 text-white rounded mr-2">Export JSON</button>
          <button onClick={exportCSV} className="px-3 py-1 bg-green-600 text-white rounded">Export CSV</button>
        </div>
      </div>

      <h4 className="font-semibold mb-2">Leaderboard (top combined)</h4>
      <div className="mb-4">
        {rounds.length ? (
          <ol className="list-decimal pl-5">
            {rounds.map(r => ({ ...r, combined: (r.contestant1.total || 0) + (r.contestant2.total || 0) })).sort((a, b) => b.combined - a.combined).slice(0, 10).map(r => (
              <li key={r.id} className="mb-2">
                <div className="font-semibold">{new Date(r.timestamp).toLocaleString()}</div>
                <div>Combined: {(r.combined || 0).toFixed(2)} — C1: {r.contestant1.total}, C2: {r.contestant2.total}</div>
              </li>
            ))}
          </ol>
        ) : <div>No rounds saved yet.</div>}
      </div>

      <h4 className="font-semibold mb-2">All Saved Rounds</h4>
      <div className="max-h-64 overflow-auto border p-2 mb-4">
        {rounds.length ? rounds.slice().reverse().map(r => (
          <div key={r.id} className="border-b py-2">
            <div className="flex justify-between">
              <div>{new Date(r.timestamp).toLocaleString()}</div>
              <div className="text-sm">C1: {r.contestant1.total} | C2: {r.contestant2.total}</div>
            </div>
            <details className="mt-1">
              <summary className="text-sm text-gray-600">Details</summary>
              <div className="mt-2">
                <div className="text-xs font-semibold">Contestant 1</div>
                <pre className="text-xs">{JSON.stringify(r.contestant1, null, 2)}</pre>
                <div className="text-xs font-semibold">Contestant 2</div>
                <pre className="text-xs">{JSON.stringify(r.contestant2, null, 2)}</pre>
                <div className="text-xs font-semibold">Notes</div>
                <div className="text-sm">{r.notes}</div>
                <div className="text-xs font-semibold mt-2">Attachments</div>
                <div className="flex space-x-2 mt-1">
                  {r.attachments && r.attachments.length ? r.attachments.map((a, i) => (
                    <div key={i} className="border p-1">
                      {a.type.startsWith("image/") ? <img src={a.dataUrl} className="w-24 h-24 object-cover" alt={a.name} /> :
                        a.type.startsWith("audio/") ? <audio src={a.dataUrl} controls className="w-36" /> :
                          <div className="text-xs">{a.name}</div>}
                    </div>
                  )) : <div className="text-xs">No attachments</div>}
                </div>

                {r.recordingId && (
                  <div className="mt-2">
                    <div className="text-xs font-semibold">Attached Recording</div>
                    <RecordingPlayer recordingId={r.recordingId} />
                  </div>
                )}
              </div>
            </details>
          </div>
        )) : <div>No saved rounds yet.</div>}
      </div>

      <h4 className="font-semibold mb-2">All Recordings (IndexedDB)</h4>
      <div className="max-h-48 overflow-auto border p-2 mb-4">
        {recordings.length ? recordings.slice().reverse().map(rec => (
          <div key={rec.id} className="py-2 border-b flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">ID: {rec.id}</div>
              <div className="text-xs text-gray-600">Created: {rec.createdAt}</div>
              <div className="text-xs text-gray-600">Meta: {rec.meta && rec.meta.label ? rec.meta.label : JSON.stringify(rec.meta)}</div>
            </div>
            <div className="flex items-center space-x-2">
              <audio controls src={URL.createObjectURL(rec.blob)} />
              <button onClick={() => downloadRecording(rec)} className="px-2 py-1 bg-blue-600 text-white rounded text-xs">Download</button>
              <button onClick={() => deleteRecording(rec.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
            </div>
          </div>
        )) : <div>No recordings yet.</div>}
      </div>

      <h4 className="font-semibold mb-2">Pad Manager (samples stored in IndexedDB)</h4>
      <div className="max-h-48 overflow-auto border p-2">
        <div className="mb-2 text-xs text-gray-600">Current pad mapping: {JSON.stringify(padMapping)}</div>
        {padSamples.length ? padSamples.slice().reverse().map(p => (
          <div key={p.id} className="py-2 border-b flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Pad Blob ID: {p.id}</div>
              <div className="text-xs text-gray-600">Filename: {p.meta && p.meta.filename ? p.meta.filename : (p.meta && p.meta.name ? p.meta.name : "")}</div>
              <div className="text-xs text-gray-600">Created: {p.createdAt}</div>
            </div>
            <div className="flex items-center space-x-2">
              <audio controls src={URL.createObjectURL(p.blob)} />
              <a className="px-2 py-1 bg-blue-600 text-white rounded text-xs" href={URL.createObjectURL(p.blob)} download={`pad_${p.id}`}>Download</a>
              <button onClick={() => deletePadSample(p.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
            </div>
          </div>
        )) : <div>No pad samples stored yet.</div>}
      </div>
    </div>
  );
}

function RecordingPlayer({ recordingId }) {
  const [url, setUrl] = useState(null);

  React.useEffect(() => {
    let mounted = true;
    let objectUrl = null;
    async function load() {
      if (!recordingId) {
        setUrl(null);
        return;
      }
      const rec = await indexedDb.getBlobRecord(recordingId);
      if (!mounted) return;
      if (rec && rec.blob) {
        objectUrl = URL.createObjectURL(rec.blob);
        setUrl(objectUrl);
      } else {
        setUrl(null);
      }
    }
    load();
    return () => {
      mounted = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [recordingId]);

  if (!url) return <div className="text-xs">Loading recording...</div>;
  return <audio controls src={url} />;
}

function HeatMapModal() {
  const rounds = storage.loadRounds();
  if (!rounds.length) {
    return <div>No data yet — submit rounds to view heat map.</div>;
  }
  const metrics = Object.keys(rounds[0].contestant1).filter(k => k !== "total");
  const avgC1 = {};
  const avgC2 = {};
  metrics.forEach(m => {
    let sum1 = 0, sum2 = 0;
    rounds.forEach(r => {
      sum1 += Number(r.contestant1[m] || 0);
      sum2 += Number(r.contestant2[m] || 0);
    });
    avgC1[m] = sum1 / rounds.length;
    avgC2[m] = sum2 / rounds.length;
  });

  const colorFor = v => {
    const pct = Math.max(0, Math.min(1, v / 10));
    const r = Math.round(255 * pct);
    const g = Math.round(200 * (1 - pct));
    return `rgb(${r},${g},30)`;
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h5 className="font-semibold">Contestant 1 (avg)</h5>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {metrics.map(m => (
              <div key={m} className="p-2 flex items-center justify-between" style={{ background: colorFor(avgC1[m]) }}>
                <div className="text-xs font-semibold">{m}</div>
                <div className="text-sm">{avgC1[m].toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h5 className="font-semibold">Contestant 2 (avg)</h5>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {metrics.map(m => (
              <div key={m} className="p-2 flex items-center justify-between" style={{ background: colorFor(avgC2[m]) }}>
                <div className="text-xs font-semibold">{m}</div>
                <div className="text-sm">{avgC2[m].toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}







