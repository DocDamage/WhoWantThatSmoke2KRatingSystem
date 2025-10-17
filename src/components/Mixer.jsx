// src/components/Mixer.jsx
import React, { useEffect, useRef, useState } from "react";
import * as Tone from "tone";
import storage from "../services/storage";

/*
  Mixer:
  - Pads use user-provided audio files persisted to IndexedDB (via storage.savePadSample).
  - Pad mapping is now centralized in storage (storage.loadPadMapping / savePadMapping).
  - UI: upload per-pad, delete per-pad, show which pad id is assigned.
*/

const FALLBACK_SAMPLE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

export default function Mixer({
  cross,
  setCross,
  isRecording,
  onStartRecording,
  onStopRecording,
  lastRecordingId,
}) {
  const playersRef = useRef(null);
  const reverbRef = useRef(null);
  const filterRef = useRef(null);

  const [padMap, setPadMap] = useState({ pad1: null, pad2: null, pad3: null });
  const [padUrls, setPadUrls] = useState({ pad1: FALLBACK_SAMPLE, pad2: FALLBACK_SAMPLE, pad3: FALLBACK_SAMPLE });
  const [loadingPads, setLoadingPads] = useState(false);

  // Create players from urls
  async function createPlayers(urls) {
    try {
      if (playersRef.current) {
        playersRef.current.dispose();
        playersRef.current = null;
      }
    } catch (e) {
      console.warn("Error disposing players", e);
    }

    const playersConfig = {
      pad1: urls.pad1 || FALLBACK_SAMPLE,
      pad2: urls.pad2 || FALLBACK_SAMPLE,
      pad3: urls.pad3 || FALLBACK_SAMPLE,
    };

    playersRef.current = new Tone.Players(playersConfig).toDestination();

    if (!filterRef.current) filterRef.current = new Tone.Filter(800, "lowpass").toDestination();
    if (!reverbRef.current) reverbRef.current = new Tone.Reverb({ decay: 2.5, wet: 0.12 }).toDestination();

    try {
      playersRef.current.connect(filterRef.current);
      filterRef.current.connect(reverbRef.current);
    } catch (e) {
      console.warn("Failed to connect players", e);
    }
  }

  // Load existing mapping and associated blob urls on mount
  useEffect(() => {
    let mounted = true;
    async function init() {
      setLoadingPads(true);
      try {
        const mapping = storage.loadPadMapping();
        setPadMap(mapping || { pad1: null, pad2: null, pad3: null });
        const urls = { pad1: FALLBACK_SAMPLE, pad2: FALLBACK_SAMPLE, pad3: FALLBACK_SAMPLE };
        for (const pad of ["pad1", "pad2", "pad3"]) {
          const id = mapping[pad];
          if (id) {
            const url = await storage.getPadSampleUrl(id);
            if (url) urls[pad] = url;
          }
        }
        if (!mounted) {
          // cleanup created urls
          Object.values(urls).forEach(u => { if (u && u.startsWith("blob:")) URL.revokeObjectURL(u); });
          return;
        }
        setPadUrls(urls);
        await createPlayers(urls);
      } catch (e) {
        console.error("Failed init pads", e);
      } finally {
        if (mounted) setLoadingPads(false);
      }
    }
    init();
    return () => {
      mounted = false;
      // revoke object URLs
      Object.values(padUrls).forEach(u => { if (u && u.startsWith("blob:")) URL.revokeObjectURL(u); });
      try { if (playersRef.current) playersRef.current.dispose(); } catch (e) {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function triggerPad(name) {
    if (!playersRef.current) return;
    if (Tone.context.state !== "running") await Tone.start();
    try {
      const p = playersRef.current.player(name);
      if (p) p.start();
    } catch (e) {
      console.warn("triggerPad failed", e);
    }
  }

  // Upload user sample for pad
  async function handlePadUpload(padName, file) {
    if (!file) return;
    setLoadingPads(true);
    try {
      const id = await storage.savePadSample(file, { name: file.name });
      // update mapping
      const mapping = storage.loadPadMapping();
      const newMap = { ...mapping, [padName]: id };
      storage.savePadMapping(newMap);
      setPadMap(newMap);
      // build URL
      const url = await storage.getPadSampleUrl(id);
      const prevUrl = padUrls[padName];
      if (prevUrl && prevUrl.startsWith("blob:")) URL.revokeObjectURL(prevUrl);
      const newUrls = { ...padUrls, [padName]: url || FALLBACK_SAMPLE };
      setPadUrls(newUrls);
      await createPlayers(newUrls);
      alert(`${padName} uploaded (id ${id}).`);
    } catch (e) {
      console.error("handlePadUpload failed", e);
      alert("Upload failed: " + e.message);
    } finally {
      setLoadingPads(false);
    }
  }

  // Delete pad sample
  async function handlePadDelete(padName) {
    try {
      const id = padMap[padName];
      if (!id) {
        alert("No sample to delete for " + padName);
        return;
      }
      await storage.deletePadSample(id);
      const mapping = storage.loadPadMapping();
      const newMap = { ...mapping, [padName]: null };
      storage.savePadMapping(newMap);
      setPadMap(newMap);
      const prev = padUrls[padName];
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      const newUrls = { ...padUrls, [padName]: FALLBACK_SAMPLE };
      setPadUrls(newUrls);
      await createPlayers(newUrls);
      alert(`${padName} sample deleted.`);
    } catch (e) {
      console.error("handlePadDelete failed", e);
      alert("Delete failed: " + e.message);
    }
  }

  async function handleRecordToggle() {
    if (!isRecording) {
      if (onStartRecording) onStartRecording();
    } else {
      if (onStopRecording) onStopRecording();
    }
  }

  async function playLastRecording() {
    if (!lastRecordingId) {
      alert("No recording yet.");
      return;
    }
    const url = await storage.getRecordingUrl(lastRecordingId);
    if (!url) return alert("Recording not available.");
    const a = document.createElement("audio");
    a.src = url;
    a.controls = true;
    a.autoplay = true;
    a.style.width = "100%";
    const win = window.open("", "_blank");
    if (win) {
      win.document.title = "Recorded Mix";
      win.document.body.appendChild(a);
    } else {
      document.body.appendChild(a);
    }
  }

  const crossPercentA = Math.round((1 - cross) * 100);
  const crossPercentB = Math.round(cross * 100);
  const crossAria = `Deck A ${crossPercentA}% and Deck B ${crossPercentB}%`;

  return (
    <div className="w-full">
      <h3 className="font-semibold text-center mb-2">Mixer</h3>

      <div className="mb-4">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-semibold">Crossfader</label>
          <div className="text-xs font-mono text-gray-600">{crossPercentA}% A / {crossPercentB}% B</div>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={cross}
          onChange={e => setCross(Number(e.target.value))}
          aria-label="Crossfader"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={Number(cross.toFixed(2))}
          aria-valuetext={crossAria}
          className="w-full accent-purple-500"
        />
      </div>

      <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        {["pad1", "pad2", "pad3"].map(pad => (
          <div key={pad} className="border p-2 rounded">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">{pad.toUpperCase()}</div>
              <div className="text-xs text-gray-600">{padMap[pad] ? `ID:${padMap[pad]}` : "No sample"}</div>
            </div>

            <div className="mb-2">
              <input type="file" accept="audio/*" onChange={e => { const f = e.target.files && e.target.files[0]; if (f) handlePadUpload(pad, f); }} />
            </div>

            <div className="flex items-center space-x-2 mb-2">
              <button onClick={() => triggerPad(pad)} className="px-3 py-1 bg-purple-600 text-white rounded text-sm">Play</button>
              <button onClick={() => handlePadDelete(pad)} className="px-3 py-1 bg-red-500 text-white rounded text-sm">Delete</button>
            </div>

            <div className="text-xs text-gray-700">
              {loadingPads ? "Loading..." : (padUrls[pad] && padUrls[pad].startsWith("blob:") ? "Custom sample loaded" : "Using fallback sample")}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center space-x-2 mb-3">
        <button onClick={() => triggerPad("pad1")} className="bg-purple-600 text-white px-3 py-2 rounded">Pad 1</button>
        <button onClick={() => triggerPad("pad2")} className="bg-yellow-500 text-white px-3 py-2 rounded">Pad 2</button>
        <button onClick={() => triggerPad("pad3")} className="bg-green-600 text-white px-3 py-2 rounded">Pad 3</button>
      </div>

      <div className="flex justify-center space-x-2">
        <button onClick={handleRecordToggle} className={`px-4 py-2 rounded ${isRecording ? "bg-red-600 text-white" : "bg-gray-200"}`}>{isRecording ? "Stop Recording" : "Record Mix"}</button>
        <button onClick={playLastRecording} className="px-4 py-2 rounded bg-blue-600 text-white">Play Last Recording</button>
      </div>
    </div>
  );
}



