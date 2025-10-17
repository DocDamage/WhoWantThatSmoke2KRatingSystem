import React, { useCallback, useEffect, useRef, useState } from "react";
import Turntable from "./Turntable";
import Mixer from "./Mixer";
import storage from "../services/storage";

/*
  DJDeck:
  - Creates a shared AudioContext and masterGain so all Turntables can attach to the same context.
  - Creates a MediaStreamDestination from the shared context to record a single master mix with MediaRecorder.
  - Saves recorded mix blobs to IndexedDB via storage.saveRecordingBlob and notifies parent via onRecordingSaved(id).
*/

export default function DJDeck({ onRecordingSaved }) {
  const [audioEnv, setAudioEnv] = useState({ context: null, masterGain: null });
  const mediaDestRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const [isRecording, setIsRecording] = useState(false);
  const [lastRecordingId, setLastRecordingId] = useState(null);
  const tt1Ref = useRef(null);
  const tt2Ref = useRef(null);

  const ensureAudioContext = useCallback(async () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let ctx = audioEnv.context;
    let master = audioEnv.masterGain;

    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.9;
      const dest = ctx.createMediaStreamDestination();
      master.connect(ctx.destination);
      master.connect(dest);
      mediaDestRef.current = dest;
      setAudioEnv({ context: ctx, masterGain: master });
    } else if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch (err) {
        console.warn("AudioContext resume failed:", err);
      }
      if (!mediaDestRef.current) {
        const dest = ctx.createMediaStreamDestination();
        master.connect(dest);
        mediaDestRef.current = dest;
      }
    }

    return ctx;
  }, [audioEnv]);

  useEffect(() => {
    const unlock = () => {
      ensureAudioContext();
    };
    const events = [
      ["pointerdown", { once: true }],
      ["keydown", { once: true }],
      ["touchstart", { passive: true, once: true }],
    ];
    events.forEach(([evt, opts]) => window.addEventListener(evt, unlock, opts));
    return () => {
      events.forEach(([evt]) => window.removeEventListener(evt, unlock));
    };
  }, [ensureAudioContext]);

  async function startRecording() {
    const ctx = await ensureAudioContext();
    if (!ctx || !mediaDestRef.current) {
      alert("Audio system not initialized. Play a deck first to initialize audio.");
      return;
    }
    if (isRecording) return;
    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      recordedChunksRef.current = [];
      const stream = mediaDestRef.current.stream;
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current.ondataavailable = e => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        try {
          const id = await storage.saveRecordingBlob(blob, { label: "round-recording", createdAt: new Date().toISOString() });
          setLastRecordingId(id);
          if (typeof onRecordingSaved === "function") onRecordingSaved(id);
          alert("Recording saved locally (IndexedDB). Recording ID: " + id);
        } catch (e) {
          alert("Failed to save recording locally: " + e.message);
        }
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (e) {
      console.error("startRecording failed", e);
      alert("Recording failed: " + String(e));
    }
  }

  function stopRecording() {
    if (!mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  }

  useEffect(() => {
    const position = Math.min(Math.max(crossFader, 0), 1);
    const deckAGain = Math.cos(position * Math.PI * 0.5);
    const deckBGain = Math.cos((1 - position) * Math.PI * 0.5);

    if (tt1Ref.current && typeof tt1Ref.current.setGain === "function") {
      tt1Ref.current.setGain(deckAGain);
    }
    if (tt2Ref.current && typeof tt2Ref.current.setGain === "function") {
      tt2Ref.current.setGain(deckBGain);
    }
  }, [crossFader]);

  // Provide audioContext and masterGain to Turntable to enable connection
  const audioContext = audioEnv.context;
  const masterGain = audioEnv.masterGain;

  return (
    <div className="flex flex-col md:flex-row">
      <div className="md:w-1/3 p-2">
        <Turntable ref={tt1Ref} deckId={1} label="Turntable 1" audioContext={audioContext} masterGain={masterGain} />
      </div>

      <div className="md:w-1/3 p-2 border-x border-black flex flex-col items-center">
        <Mixer
          isRecording={isRecording}
          onStartRecording={startRecording}
          onStopRecording={stopRecording}
          lastRecordingId={lastRecordingId}
          cross={crossFader}
          setCross={setCrossFader}
        />
      </div>

      <div className="md:w-1/3 p-2">
        <Turntable ref={tt2Ref} deckId={2} label="Turntable 2" audioContext={audioContext} masterGain={masterGain} />
      </div>
    </div>
  );
}



