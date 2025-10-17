import React, { useEffect } from "react";

export default function Modal({ title, onClose, children, large = false }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xl px-4 py-6"
      onClick={() => onClose?.()}
    >
      <div
        className={`module-border relative max-h-[90vh] overflow-y-auto ${
          large ? "w-full max-w-4xl" : "w-full max-w-2xl"
        } p-6`}
        onClick={event => event.stopPropagation()}
      >
        <header className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-display tracking-[0.35em] text-slate-100 text-glow">
            {title}
          </h2>
          <button
            type="button"
            className="btn-ignite px-3 py-1"
            onClick={() => onClose?.()}
          >
            Close
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto pr-1 text-slate-100">
          {children}
        </div>
      </div>
    </div>
  );
}



