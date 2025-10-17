import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import RegionsPlugin from "wavesurfer.js/dist/plugins/regions.esm.js";

/*
  Turntable updated to accept shared audioContext and masterGain so all decks live in the same AudioContext.
  When ready, the wavesurfer backend will be connected into the provided masterGain if possible.
*/

const Turntable = forwardRef(({ deckId, label, audioContext, masterGain, onFocus }, ref) => {
  const containerRef = useRef(null);
  const wavesurferRef = useRef(null);
  const [loadedName, setLoadedName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [zoom, setZoom] = useState(0);
  const volumeRef = useRef(volume);
  const playbackRateRef = useRef(playbackRate);
  const zoomRef = useRef(zoom);
  const crossGainRef = useRef(1);
  const isReadyRef = useRef(false);

  useEffect(() => {
    const wsOpts = {
      container: containerRef.current,
      waveColor: "#cbd5e1",
      progressColor: "#111827",
      backend: "WebAudio",
      height: 80,
      normalize: true,
      responsive: true,
      plugins: [RegionsPlugin.create({})],
    };
    if (audioContext) {
      wsOpts.audioContext = audioContext;
    }
    wavesurferRef.current = WaveSurfer.create(wsOpts);

    wavesurferRef.current.on("ready", () => {
      isReadyRef.current = true;
      wavesurferRef.current.setVolume(volumeRef.current * crossGainRef.current);
      wavesurferRef.current.setPlaybackRate(playbackRateRef.current);
      wavesurferRef.current.zoom(zoomRef.current);
      // Try to connect the wavesurfer backend to the provided masterGain.
      // This uses internal backend nodes where possible; it's best-effort:
      try {
        const backend = wavesurferRef.current.backend;
        // Attempt to get the source and connect it to masterGain (some wavesurfer versions expose getGainNode)
        // 1) If backend.getVolume is available, we can adjust base volume; but connecting nodes below is desired.
        if (backend && backend.getAudioContext && masterGain) {
          // Attempt to connect the backend's masterGainNode to masterGain.
          // Many wavesurfer backends expose a GainNode we can access via backend.gainNode or backend.masterGain.
          const backendGain = backend.gainNode || backend.masterGain || backend._gainNode;
          if (backendGain && typeof backendGain.connect === "function") {
            try {
              // disconnect from destination and connect to masterGain
              backendGain.disconnect();
              backendGain.connect(masterGain);
            } catch (err) {
              // fallback: can't rewire, but masterGain will still capture the AudioContext destination via MediaStreamDestination
              console.warn("Couldn't rewire backend gain to masterGain:", err);
            }
          } else {
            // as a fallback, if backend.audioContext exists we can insert a small gain node and connect
            try {
              const ctx = backend.getAudioContext ? backend.getAudioContext() : audioContext;
              if (ctx && masterGain) {
                // nothing to do here reliably; rely on media destination catching destination output
              }
            } catch (e) {
              // ignore
            }
          }
        }
      } catch (e) {
        console.warn("connect-to-masterGain attempt failed", e);
      }
    });

    wavesurferRef.current.on("play", () => setIsPlaying(true));
    wavesurferRef.current.on("pause", () => setIsPlaying(false));
    wavesurferRef.current.on("finish", () => setIsPlaying(false));

    return () => {
      isReadyRef.current = false;
      try {
        wavesurferRef.current.destroy();
      } catch (e) {}
    };
  }, [audioContext, masterGain]);

  useEffect(() => {
    volumeRef.current = volume;
    if (wavesurferRef.current && isReadyRef.current) {
      wavesurferRef.current.setVolume(volume * crossGainRef.current);
    }
  }, [volume]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
    if (wavesurferRef.current && isReadyRef.current) {
      wavesurferRef.current.setPlaybackRate(playbackRate);
    }
  }, [playbackRate]);

  useEffect(() => {
    zoomRef.current = zoom;
    if (wavesurferRef.current && isReadyRef.current) {
      wavesurferRef.current.zoom(zoom);
    }
  }, [zoom]);

  useImperativeHandle(ref, () => ({
    togglePlay: () => {
      if (!wavesurferRef.current) return;
      wavesurferRef.current.playPause();
    },
    cue: () => {
      if (!wavesurferRef.current) return;
      wavesurferRef.current.seekTo(0);
    },
    setGain: (g) => {
      const clamped = Math.min(Math.max(g, 0), 1);
      crossGainRef.current = clamped;
      if (wavesurferRef.current && isReadyRef.current) {
        wavesurferRef.current.setVolume(volumeRef.current * crossGainRef.current);
      }
    },
    triggerPad: (padIndex) => {
      if (!wavesurferRef.current) return;
      const pos = wavesurferRef.current.getCurrentTime();
      wavesurferRef.current.play(pos, Math.min(pos + 0.5, wavesurferRef.current.getDuration()));
    }
  }));

  async function handleFile(file) {
    if (!file) return;
    if (!file.type.includes("audio")) {
      alert("Please drop audio files (mp3 or wav)");
      return;
    }
    setLoadedName(file.name);
    const blobUrl = URL.createObjectURL(file);
    try {
      await wavesurferRef.current.load(blobUrl);
    } catch (e) {
      console.error("Load failed", e);
    }
  }

  function onDrop(e) {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }

  function onFileSelect(e) {
    const f = e.target.files && e.target.files[0];
    if (f) handleFile(f);
  }

  return (
    <div className="select-none" onClick={() => onFocus && onFocus()}>
      <h4 className="font-semibold mb-2">{label}</h4>

      <div
        onDrop={onDrop}
        onDragOver={e => e.preventDefault()}
        className="border-dashed border-2 border-gray-300 p-3 mb-2 rounded cursor-pointer"
      >
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">{loadedName || "Drag & drop an MP3/WAV here or click to upload"}</div>
          <input type="file" accept="audio/*" onChange={onFileSelect} className="hidden" id={`file-${deckId}`} />
          <label htmlFor={`file-${deckId}`} className="text-xs px-2 py-1 bg-gray-100 rounded cursor-pointer">Browse</label>
        </div>
        <div ref={containerRef} className="mt-2"></div>
      </div>

      <div className="flex items-center space-x-2">
        <button onClick={() => wavesurferRef.current && wavesurferRef.current.playPause()} className="bg-blue-600 text-white px-3 py-1 rounded">
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button onClick={() => wavesurferRef.current && wavesurferRef.current.seekTo(0)} className="bg-gray-700 text-white px-3 py-1 rounded">Cue</button>

        <div className="ml-2 text-sm">Pitch</div>
        <input
          type="range"
          min="0.5"
          max="2"
          step="0.01"
          value={playbackRate}
          onChange={e => setPlaybackRate(Number(e.target.value))}
          className="w-28"
        />

        <div className="ml-2 text-sm">Volume</div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={e => setVolume(Number(e.target.value))}
          className="w-28"
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <label className="text-xs">Zoom</label>
          <input type="range" min="0" max="200" step="10" value={zoom} onChange={e => setZoom(Number(e.target.value))} className="w-36" />
        </div>

        <div className="flex items-center space-x-2">
          <button onTouchStart={() => wavesurferRef.current && wavesurferRef.current.playPause()} className="px-2 py-1 bg-gray-200 rounded text-xs">Touch Play</button>
          <button onClick={() => { if (ref && ref.current) ref.current.triggerPad(1); }} className="px-2 py-1 bg-purple-600 text-white rounded text-xs">Pad</button>
        </div>
      </div>
    </div>
  );
});

export default Turntable;



