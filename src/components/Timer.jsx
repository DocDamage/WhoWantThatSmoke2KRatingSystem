import React, { useEffect, useRef, useState } from "react";

function format(seconds) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${secs}`;
}

export default function Timer({ initialSeconds = 180 }) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setSeconds(initialSeconds);
    setIsRunning(false);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [initialSeconds]);

  useEffect(() => {
    if (isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      intervalRef.current = setInterval(() => {
        setSeconds(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    return () => {
      if (intervalRef.current && !isRunning) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning]);

  const handleReset = () => {
    setIsRunning(false);
    setSeconds(initialSeconds);
  };

  const adjustTime = delta => {
    setSeconds(prev => Math.max(0, prev + delta));
  };

  return (
    <div className="flex flex-col items-center rounded-3xl border border-white/10 bg-slate-900/80 px-6 py-5 text-slate-100 shadow-neon-grape">
      <div className="text-4xl font-mono font-semibold tracking-[0.35em] text-glow">
        {format(seconds)}
      </div>

      <div className="mt-4 flex space-x-3">
        <button
          type="button"
          className={`btn-ignite px-5 ${isRunning ? "from-smoke-rose to-smoke-electric" : ""}`}
          onClick={() => setIsRunning(prev => !prev)}
        >
          {isRunning ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          className="btn-ignite bg-white/10 px-5 text-white hover:bg-white/20"
          onClick={handleReset}
        >
          Reset
        </button>
      </div>

      <div className="mt-3 flex space-x-2 text-[0.65rem] uppercase tracking-[0.3em] text-slate-300">
        <button
          type="button"
          className="chip hover:border-smoke-electric hover:text-white"
          onClick={() => adjustTime(30)}
        >
          +30s
        </button>
        <button
          type="button"
          className="chip hover:border-smoke-electric hover:text-white"
          onClick={() => adjustTime(-30)}
        >
          -30s
        </button>
      </div>
    </div>
  );
}



