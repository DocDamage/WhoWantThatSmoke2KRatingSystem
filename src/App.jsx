import React from "react";
import { initBookScene } from "./BookScene";

const FX_LIBRARY = [
  "Echo Slip",
  "Vinyl Brake",
  "Granular Fade",
  "Filter Sweep",
  "Tape Echo",
  "Bit Crush",
  "Ping Pong",
  "Lo-Fi Dust",
  "Reverse Stutter",
  "Spring Verb",
];

const WARMUP_LIBRARY = [
  "Double time breath control",
  "16-bar metaphor relay",
  "Punchline sprint",
  "Off-beat cadence drill",
  "Story pivot improv",
  "Simile volley",
  "Crowd call-and-response",
];

const MOTIF_LIBRARY = [
  "Graffiti halos",
  "Steel subway dreams",
  "Late night pirate radio",
  "Project rooftop ciphers",
  "Cassette smoke trails",
  "Block party sirens",
];

const PUNCHLINE_LEFT = [
  "Vinyl dust halo",
  "Crossfader dialect",
  "Dusty needle sermon",
  "808 aurora",
  "Chrome-page scripture",
];

const PUNCHLINE_RIGHT = [
  "crossfader in my DNA.",
  "vibrato built like DNA spirals.",
  "cutting culture into dossiers.",
  "turning booth echoes into armor.",
  "letting the kicks ricochet forever.",
];

const PAPER_STOCK_LIBRARY = [
  { label: "Recycled Rag", gsm: 180 },
  { label: "Gloss Vellum", gsm: 220 },
  { label: "Foil Kraft", gsm: 160 },
  { label: "Charcoal Cotton", gsm: 200 },
  { label: "Chrome Fiber", gsm: 210 },
];

const COLOR_PALETTES = [
  ["#101623", "#26324d", "#f94fb3", "#f0b735", "#5bf6ff"],
  ["#0a0d16", "#1b283f", "#ff5db2", "#f7d57b", "#8cf4ff"],
  ["#06080f", "#2e2344", "#fb4d74", "#f79f2d", "#65ffee"],
];

const INITIAL_TOOLS = [
  {
    id: "sequencer",
    title: "Sequencer Lab",
    accent: "#7efeff",
    description: "16-step drum grid tuned for midnight battles.",
    type: "sequencer",
    bpm: 92,
    swing: 54,
    kit: "Smoke Kit 08",
    notes: ["Ghost snares tuck behind the one.", "Triplet hats ride over halftime kicks."],
    channels: [
      {
        name: "KICK",
        color: "#fcb94d",
        pattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      },
      {
        name: "SNARE",
        color: "#ff6c86",
        pattern: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      },
      {
        name: "HAT",
        color: "#9a8bff",
        pattern: [1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
      },
      {
        name: "808",
        color: "#6ef7b7",
        pattern: [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      },
    ],
    automation: { filter: 32, pitch: -2 },
  },
  {
    id: "mixer",
    title: "Mixer Alley",
    accent: "#4de0ff",
    description: "Channel strip heat check before every drop.",
    type: "mixer",
    master: { level: -2, limiter: "Soft Glue", bus: "Tape Saturate" },
    channels: [
      {
        name: "Deck A",
        level: -3,
        pan: -18,
        fx: ["Echo Slip", "Vinyl Brake"],
        color: "#ff8faf",
      },
      {
        name: "Deck B",
        level: -1,
        pan: 16,
        fx: ["Granular Fade", "Filter Sweep"],
        color: "#81f7ff",
      },
      {
        name: "Mic",
        level: -6,
        pan: 0,
        fx: ["Tube Warmth", "Plate Verb"],
        color: "#f7d37b",
      },
      {
        name: "Sampler",
        level: -8,
        pan: -8,
        fx: ["Bit Crush", "Ping Pong"],
        color: "#9dfd8f",
      },
    ],
  },
  {
    id: "lyricGen",
    title: "Cipher Forge",
    accent: "#f06aff",
    description: "Prompt engine for verses that stick to the ribs.",
    type: "lyric",
    warmups: ["Double time breath control", "16-bar metaphor relay", "Punchline sprint"],
    motifs: ["Graffiti halos", "Steel subway dreams", "Late night pirate radio"],
    punchlines: [
      "Vinyl dust halo, crossfader in my DNA.",
      "Turn tables to altars, every cut a dossier.",
      "I bend echo into armor, let the kicks ricochet.",
    ],
    sliders: [
      { label: "Grit", value: 78 },
      { label: "Glow", value: 62 },
      { label: "Flex", value: 84 },
    ],
  },
  {
    id: "bookGen",
    title: "Book Architect",
    accent: "#ffc36f",
    description: "Scene builder for rare chapbooks & zines.",
    type: "book",
    spreads: [
      {
        title: "Intro Spread",
        notes: ["Polaroid collage", "Tour route scribbles", "Edged in chrome tape"],
      },
      {
        title: "B-Side Archive",
        notes: ["Cassette index", "Rejected hooks", "Barcode of the city"],
      },
      {
        title: "Outro Manifesto",
        notes: ["Crew signatures", "Blueprint overlays", "QR drop for the next battle"],
      },
    ],
    palette: COLOR_PALETTES[0],
    paperStocks: [
      { label: "Recycled Rag", gsm: 180 },
      { label: "Gloss Vellum", gsm: 220 },
      { label: "Foil Kraft", gsm: 160 },
    ],
    embellishments: ["Chrome corners", "Sticker bomb spine", "UV graffiti wash"],
  },
];

export default function App() {
  const stageRef = React.useRef(null);
  const audioRef = React.useRef(null);
  const bookApiRef = React.useRef(null);
  const toolsRef = React.useRef(INITIAL_TOOLS);

  const [tools, setTools] = React.useState(() => INITIAL_TOOLS);
  const [currentSpread, setCurrentSpread] = React.useState({
    left: INITIAL_TOOLS[0],
    right: INITIAL_TOOLS[1],
  });
  const [isSceneReady, setSceneReady] = React.useState(false);
  const [isBooting, setBooting] = React.useState(false);
  const [bootError, setBootError] = React.useState("");
  const [audioActive, setAudioActive] = React.useState(false);
  const [activeToolId, setActiveToolId] = React.useState(null);

  React.useEffect(() => {
    toolsRef.current = tools;
  }, [tools]);

  React.useEffect(() => {
    return () => {
      bookApiRef.current?.dispose();
    };
  }, []);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const handlePlay = () => setAudioActive(true);
    const handlePause = () => setAudioActive(false);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
    };
  }, []);

  const updateTool = React.useCallback((toolId, transform) => {
    setTools(prev =>
      prev.map(tool => {
        if (tool.id !== toolId) return tool;
        const next = transform(tool);
        return next;
      })
    );
  }, []);

  React.useEffect(() => {
    const api = bookApiRef.current;
    if (!api) return;
    api.setTools?.(tools);
    api.refreshCurrentSpread?.();
    const index = api.getCurrentIndex?.() ?? 0;
    const left = tools[index % tools.length];
    const right = tools[(index + 1) % tools.length];
    setCurrentSpread({ left, right });
  }, [tools]);

  const handleLaunch = React.useCallback(async () => {
    if (isBooting || isSceneReady) return;
    setBootError("");
    setBooting(true);

    try {
      const container = stageRef.current;
      if (!container) throw new Error("Stage was not ready.");

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      await audioCtx.resume();

      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        await audio.play();
      }

      const api = await initBookScene({
        container,
        audioCtx,
        audioElement: audio ?? undefined,
        tools: toolsRef.current,
        onPageTurn: (currentIndex, spread) => {
          const fallbackTools = toolsRef.current;
          const left = spread?.left ?? fallbackTools[currentIndex % fallbackTools.length];
          const right =
            spread?.right ?? fallbackTools[(currentIndex + 1) % fallbackTools.length];
          setCurrentSpread({ left, right });
        },
      });

      bookApiRef.current = api;
      setSceneReady(true);
    } catch (err) {
      console.error(err);
      setBootError(err instanceof Error ? err.message : "Failed to launch the scene.");
    } finally {
      setBooting(false);
    }
  }, [isBooting, isSceneReady]);

  const handleTurn = React.useCallback(direction => {
    bookApiRef.current?.turnPage(direction);
  }, []);

  const handleAudioToggle = React.useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch (err) {
      console.error("Audio toggle failed", err);
      setBootError("Unable to toggle audio. Check browser autoplay permissions.");
    }
  }, []);

  const handleRefreshSpread = React.useCallback(() => {
    bookApiRef.current?.refreshCurrentSpread?.();
  }, []);

  const handleOpenTool = React.useCallback(toolId => {
    setActiveToolId(toolId);
  }, []);

  const handleCloseTool = React.useCallback(() => {
    setActiveToolId(null);
  }, []);

  const activeTool = React.useMemo(
    () => tools.find(tool => tool.id === activeToolId) ?? null,
    [activeToolId, tools]
  );

  return (
    <div className="app-shell">
      <div className="book-stage">
        <div className="canvas-mount" ref={stageRef} role="presentation" />

        <div className="hud">
          <div className="hud-block">
            <p className="hud-label">Active Spread</p>
            <div className="hud-spread">
              <span style={{ color: currentSpread.left.accent }}>{currentSpread.left.title}</span>
              <span className="hud-divider">/</span>
              <span style={{ color: currentSpread.right.accent }}>{currentSpread.right.title}</span>
            </div>
            <p className="hud-caption">{currentSpread.left.description}</p>
          </div>

          <div className="hud-controls">
            <button
              type="button"
              className="hud-button"
              onClick={() => handleTurn("prev")}
              disabled={!isSceneReady}
            >
              Flip Back
            </button>
            <button
              type="button"
              className="hud-button"
              onClick={() => handleTurn("next")}
              disabled={!isSceneReady}
            >
              Flip Forward
            </button>
            <button
              type="button"
              className="hud-button"
              onClick={handleRefreshSpread}
              disabled={!isSceneReady}
            >
              Rescan UI
            </button>
            <button type="button" className="hud-button" onClick={handleAudioToggle}>
              {audioActive ? "Mute Loop" : "Unmute Loop"}
            </button>
            <button
              type="button"
              className="hud-button hud-button--accent"
              onClick={() => handleOpenTool(currentSpread.left.id)}
              disabled={!isSceneReady}
            >
              Edit {currentSpread.left.title}
            </button>
            <button
              type="button"
              className="hud-button"
              onClick={() => handleOpenTool(currentSpread.right.id)}
              disabled={!isSceneReady}
            >
              Edit {currentSpread.right.title}
            </button>
          </div>
        </div>

        <div className="legend">
          <span>Use Left / Right arrow keys to flip; Space toggles the beat; book floats with tempo.</span>
        </div>

        {!isSceneReady && (
          <div className="boot-overlay">
            <div className="boot-card">
              <h1>Beat Battle Sketchbook</h1>
              <p>
                Light the chrome corners, let the neon edges breathe, and drop into a living book of
                tools.
              </p>
              <button type="button" className="boot-button" onClick={handleLaunch} disabled={isBooting}>
                {isBooting ? "Spinning up..." : "Power On"}
              </button>
              <p className="boot-hint">We&apos;ll unlock audio &amp; animation when you hit Power.</p>
              {bootError && <p className="boot-error">{bootError}</p>}
            </div>
          </div>
        )}
      </div>

      <audio ref={audioRef} src="/beats/sample.mp3" loop preload="auto" />

      <ToolCache tools={tools} />

      {activeTool ? (
        <ToolModal
          tool={activeTool}
          onClose={handleCloseTool}
          onUpdate={transform => updateTool(activeTool.id, transform)}
          onRescan={handleRefreshSpread}
        />
      ) : null}
    </div>
  );
}

function MixerSurface({ tool, interactive, onChange }) {
  const handleLevelChange = React.useCallback(
    (index, value) => {
      if (!interactive) return;
      onChange(current => {
        const channels = current.channels.map((channel, idx) =>
          idx === index ? { ...channel, level: value } : channel
        );
        return { ...current, channels };
      });
    },
    [interactive, onChange]
  );

  const handlePanChange = React.useCallback(
    (index, value) => {
      if (!interactive) return;
      onChange(current => {
        const channels = current.channels.map((channel, idx) =>
          idx === index ? { ...channel, pan: value } : channel
        );
        return { ...current, channels };
      });
    },
    [interactive, onChange]
  );

  const toggleFx = React.useCallback(
    (index, effect) => {
      if (!interactive) return;
      onChange(current => {
        const channels = current.channels.map((channel, idx) => {
          if (idx !== index) return channel;
          const hasFx = channel.fx.includes(effect);
          const fx = hasFx ? channel.fx.filter(item => item !== effect) : [...channel.fx, effect];
          return { ...channel, fx };
        });
        return { ...current, channels };
      });
    },
    [interactive, onChange]
  );

  const handleMasterChange = React.useCallback(
    (field, value) => {
      if (!interactive) return;
      onChange(current => ({ ...current, master: { ...current.master, [field]: value } }));
    },
    [interactive, onChange]
  );

  return (
    <div className="mixer-surface">
      <div className="mixer-channels">
        {tool.channels.map((channel, index) => (
          <div key={channel.name} className="mixer-channel">
            <header>
              <span className="mixer-tag" style={{ borderColor: channel.color, color: channel.color }}>
                {channel.name}
              </span>
              <span className="mixer-pan">
                {channel.pan === 0
                  ? "C"
                  : channel.pan > 0
                  ? `R${channel.pan}`
                  : `L${Math.abs(channel.pan)}`}
              </span>
            </header>
            <div className="mixer-fader">
              <div className="mixer-track">
                <div
                  className="mixer-level"
                  style={{ height: `${Math.min(100, 70 + channel.level * -3)}%`, background: channel.color }}
                />
              </div>
              {interactive ? (
                <div className="mixer-range">
                  <input
                    type="range"
                    min="-24"
                    max="6"
                    value={channel.level}
                    onChange={event => handleLevelChange(index, Number(event.target.value))}
                  />
                </div>
              ) : null}
              <span className="mixer-db">{channel.level} dB</span>
            </div>
            <div className="mixer-pan-control">
              {interactive ? (
                <input
                  type="range"
                  min="-30"
                  max="30"
                  value={channel.pan}
                  onChange={event => handlePanChange(index, Number(event.target.value))}
                />
              ) : null}
            </div>
            <ul className="mixer-fx">
              {interactive ? (
                FX_LIBRARY.map(effect => (
                  <li key={effect}>
                    <label>
                      <input
                        type="checkbox"
                        checked={channel.fx.includes(effect)}
                        onChange={() => toggleFx(index, effect)}
                      />
                      <span>{effect}</span>
                    </label>
                  </li>
                ))
              ) : (
                channel.fx.map(effect => <li key={effect}>{effect}</li>)
              )}
            </ul>
          </div>
        ))}
      </div>
      <aside className="mixer-master">
        <h3>Master Bus</h3>
        <p>
          Level:{" "}
          {interactive ? (
            <input
              type="number"
              value={tool.master.level}
              min={-24}
              max={6}
              onChange={event => handleMasterChange("level", Number(event.target.value))}
            />
          ) : (
            `${tool.master.level} dB`
          )}
        </p>
        <p>
          Limiter:{" "}
          {interactive ? (
            <input
              type="text"
              value={tool.master.limiter}
              onChange={event => handleMasterChange("limiter", event.target.value)}
            />
          ) : (
            tool.master.limiter
          )}
        </p>
        <p>
          Bus Chain:{" "}
          {interactive ? (
            <input
              type="text"
              value={tool.master.bus}
              onChange={event => handleMasterChange("bus", event.target.value)}
            />
          ) : (
            tool.master.bus
          )}
        </p>
      </aside>
    </div>
  );
}

function LyricSurface({ tool, interactive, onChange }) {
  const addWarmup = React.useCallback(() => {
    if (!interactive) return;
    const choice = WARMUP_LIBRARY[Math.floor(Math.random() * WARMUP_LIBRARY.length)];
    onChange(current => ({
      ...current,
      warmups: current.warmups.includes(choice)
        ? current.warmups
        : [...current.warmups, choice],
    }));
  }, [interactive, onChange]);

  const addMotif = React.useCallback(() => {
    if (!interactive) return;
    const choice = MOTIF_LIBRARY[Math.floor(Math.random() * MOTIF_LIBRARY.length)];
    onChange(current => ({
      ...current,
      motifs: current.motifs.includes(choice) ? current.motifs : [...current.motifs, choice],
    }));
  }, [interactive, onChange]);

  const addPunchline = React.useCallback(() => {
    if (!interactive) return;
    const left = PUNCHLINE_LEFT[Math.floor(Math.random() * PUNCHLINE_LEFT.length)];
    const right = PUNCHLINE_RIGHT[Math.floor(Math.random() * PUNCHLINE_RIGHT.length)];
    onChange(current => ({
      ...current,
      punchlines: [`${left}, ${right}`, ...current.punchlines.slice(0, 4)],
    }));
  }, [interactive, onChange]);

  const updateSlider = React.useCallback(
    (label, value) => {
      if (!interactive) return;
      onChange(current => ({
        ...current,
        sliders: current.sliders.map(slider =>
          slider.label === label ? { ...slider, value } : slider
        ),
      }));
    },
    [interactive, onChange]
  );

  return (
    <div className="lyric-surface">
      <div className="lyric-columns">
        <div>
          <h3>Warmups</h3>
          <ul>
            {tool.warmups.map(warmup => (
              <li key={warmup}>{warmup}</li>
            ))}
          </ul>
          {interactive ? (
            <button type="button" className="lyric-action" onClick={addWarmup}>
              Add Warmup
            </button>
          ) : null}
        </div>
        <div>
          <h3>Motifs</h3>
          <ul>
            {tool.motifs.map(motif => (
              <li key={motif}>{motif}</li>
            ))}
          </ul>
          {interactive ? (
            <button type="button" className="lyric-action" onClick={addMotif}>
              Add Motif
            </button>
          ) : null}
        </div>
        <div>
          <h3>Punchlines</h3>
          <ul>
            {tool.punchlines.map(line => (
              <li key={line}>&ldquo;{line}&rdquo;</li>
            ))}
          </ul>
          {interactive ? (
            <button type="button" className="lyric-action" onClick={addPunchline}>
              Generate Punchline
            </button>
          ) : null}
        </div>
      </div>
      <div className="lyric-sliders">
        {tool.sliders.map(slider => (
          <div key={slider.label} className="lyric-slider">
            <span>{slider.label}</span>
            <div className="lyric-bar">
              <div className="lyric-fill" style={{ width: `${slider.value}%` }} />
            </div>
            {interactive ? (
              <input
                type="range"
                min="0"
                max="100"
                value={slider.value}
                onChange={event => updateSlider(slider.label, Number(event.target.value))}
              />
            ) : (
              <span>{slider.value}%</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function BookSurface({ tool, interactive, onChange }) {
  const addSpreadNote = React.useCallback(
    (spreadIndex, text) => {
      if (!interactive) return;
      onChange(current => {
        const spreads = current.spreads.map((spread, idx) => {
          if (idx !== spreadIndex) return spread;
          return { ...spread, notes: [...spread.notes, text] };
        });
        return { ...current, spreads };
      });
    },
    [interactive, onChange]
  );

  const updatePaletteColor = React.useCallback(
    (index, value) => {
      if (!interactive) return;
      onChange(current => {
        const palette = current.palette.slice();
        palette[index] = value;
        return { ...current, palette };
      });
    },
    [interactive, onChange]
  );

  const randomizePalette = React.useCallback(() => {
    if (!interactive) return;
    const palette = COLOR_PALETTES[Math.floor(Math.random() * COLOR_PALETTES.length)];
    onChange(current => ({ ...current, palette }));
  }, [interactive, onChange]);

  const addStock = React.useCallback(() => {
    if (!interactive) return;
    const choice = PAPER_STOCK_LIBRARY[Math.floor(Math.random() * PAPER_STOCK_LIBRARY.length)];
    onChange(current => ({
      ...current,
      paperStocks: current.paperStocks.some(stock => stock.label === choice.label)
        ? current.paperStocks
        : [...current.paperStocks, choice],
    }));
  }, [interactive, onChange]);

  const addEmbellishment = React.useCallback(() => {
    if (!interactive) return;
    const embellishments = [
      "Embossed spine sigil",
      "Neon trim edge",
      "Sticker bomb wrap",
      "Foil stamped crest",
      "Paint dripped tabs",
    ];
    const pick = embellishments[Math.floor(Math.random() * embellishments.length)];
    onChange(current => ({
      ...current,
      embellishments: current.embellishments.includes(pick)
        ? current.embellishments
        : [...current.embellishments, pick],
    }));
  }, [interactive, onChange]);

  return (
    <div className="book-surface">
      <div className="book-palette">
        {tool.palette.map((hex, index) => (
          <div key={`${hex}-${index}`} className="book-swatch">
            <span style={{ backgroundColor: hex }} />
            {interactive ? (
              <input
                type="color"
                value={hex}
                onChange={event => updatePaletteColor(index, event.target.value)}
              />
            ) : (
              <p>{hex}</p>
            )}
          </div>
        ))}
        {interactive ? (
          <button type="button" className="book-action" onClick={randomizePalette}>
            Shuffle Palette
          </button>
        ) : null}
      </div>
      <div className="book-layout">
        {tool.spreads.map((spread, spreadIndex) => (
          <article key={spread.title}>
            <h3>{spread.title}</h3>
            <ul>
              {spread.notes.map(note => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            {interactive ? (
              <button
                type="button"
                className="book-action"
                onClick={() => addSpreadNote(spreadIndex, "New visual treatment")}
              >
                Add Note
              </button>
            ) : null}
          </article>
        ))}
      </div>
      <div className="book-stocks">
        <h3>Paper Stock</h3>
        <table>
          <thead>
            <tr>
              <th>Label</th>
              <th>Weight (gsm)</th>
            </tr>
          </thead>
          <tbody>
            {tool.paperStocks.map(stock => (
              <tr key={stock.label}>
                <td>{stock.label}</td>
                <td>{stock.gsm}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {interactive ? (
          <button type="button" className="book-action" onClick={addStock}>
            Add Stock
          </button>
        ) : null}
        <div className="book-embellishments">
          <h4>Embellishments</h4>
          <ul>
            {tool.embellishments.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {interactive ? (
            <button type="button" className="book-action" onClick={addEmbellishment}>
              Add Embellishment
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ToolCache({ tools }) {
  return (
    <div className="tool-cache" aria-hidden="true">
      {tools.map((tool, index) => (
        <section
          key={tool.id}
          id={tool.id}
          className={`tool-surface tool-${tool.type}`}
          style={{ top: `${index * 640}px`, left: 0 }}
        >
          <header className="tool-header" style={{ borderColor: tool.accent }}>
            <div>
              <h2>{tool.title}</h2>
              <p>{tool.description}</p>
            </div>
            <div className="tool-badge" style={{ color: tool.accent, borderColor: tool.accent }}>
              {tool.id.toUpperCase()}
            </div>
          </header>
          <ToolSurface tool={tool} interactive={false} onChange={() => {}} />
        </section>
      ))}
    </div>
  );
}

function ToolModal({ tool, onClose, onUpdate, onRescan }) {
  return (
    <div className="tool-modal-backdrop" role="dialog" aria-modal="true">
      <div className="tool-modal">
        <header className="tool-modal-header">
          <div>
            <p className="tool-modal-label">Editing</p>
            <h2 style={{ color: tool.accent }}>{tool.title}</h2>
          </div>
          <button type="button" className="tool-modal-close" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="tool-modal-body">
          <ToolSurface tool={tool} interactive onChange={onUpdate} />
        </div>
        <footer className="tool-modal-footer">
          <button type="button" className="tool-modal-action" onClick={onRescan}>
            Refresh Page Texture
          </button>
        </footer>
      </div>
    </div>
  );
}

function ToolSurface({ tool, interactive, onChange }) {
  switch (tool.type) {
    case "sequencer":
      return <SequencerSurface tool={tool} interactive={interactive} onChange={onChange} />;
    case "mixer":
      return <MixerSurface tool={tool} interactive={interactive} onChange={onChange} />;
    case "lyric":
      return <LyricSurface tool={tool} interactive={interactive} onChange={onChange} />;
    case "book":
      return <BookSurface tool={tool} interactive={interactive} onChange={onChange} />;
    default:
      return null;
  }
}

function SequencerSurface({ tool, interactive, onChange }) {
  const toggleStep = React.useCallback(
    (channelIndex, stepIndex) => {
      if (!interactive) return;
      onChange(current => {
        const channels = current.channels.map((channel, idx) => {
          if (idx !== channelIndex) return channel;
          const pattern = channel.pattern.slice();
          pattern[stepIndex] = pattern[stepIndex] ? 0 : 1;
          return { ...channel, pattern };
        });
        return { ...current, channels };
      });
    },
    [interactive, onChange]
  );

  const handleBpmChange = React.useCallback(
    event => {
      if (!interactive) return;
      const value = Number(event.target.value);
      onChange(current => ({ ...current, bpm: value }));
    },
    [interactive, onChange]
  );

  const handleSwingChange = React.useCallback(
    event => {
      if (!interactive) return;
      const value = Number(event.target.value);
      onChange(current => ({ ...current, swing: value }));
    },
    [interactive, onChange]
  );

  const handleKitChange = React.useCallback(
    event => {
      if (!interactive) return;
      const value = event.target.value;
      onChange(current => ({ ...current, kit: value }));
    },
    [interactive, onChange]
  );

  const handleAutomationChange = React.useCallback(
    (param, value) => {
      if (!interactive) return;
      onChange(current => ({ ...current, automation: { ...current.automation, [param]: value } }));
    },
    [interactive, onChange]
  );

  const handleRandomize = React.useCallback(() => {
    if (!interactive) return;
    onChange(current => {
      const channels = current.channels.map(channel => {
        const pattern = channel.pattern.map((step, index) => {
          const accent = index % 4 === 0;
          const probability = accent ? 0.6 : 0.35;
          return Math.random() < probability ? 1 : 0;
        });
        return { ...channel, pattern };
      });
      return { ...current, channels };
    });
  }, [interactive, onChange]);

  return (
    <div className="sequencer-surface">
      <div className="sequencer-meta">
        <div>
          <span>Kit</span>
          {interactive ? (
            <input
              type="text"
              className="sequencer-input"
              value={tool.kit}
              onChange={handleKitChange}
            />
          ) : (
            <strong>{tool.kit}</strong>
          )}
        </div>
        <div>
          <span>BPM</span>
          {interactive ? (
            <div className="sequencer-slider">
              <input
                type="range"
                min="70"
                max="140"
                value={tool.bpm}
                onChange={handleBpmChange}
              />
              <strong>{tool.bpm}</strong>
            </div>
          ) : (
            <strong>{tool.bpm}</strong>
          )}
        </div>
        <div>
          <span>Swing</span>
          {interactive ? (
            <div className="sequencer-slider">
              <input
                type="range"
                min="45"
                max="65"
                value={tool.swing}
                onChange={handleSwingChange}
              />
              <strong>{tool.swing}%</strong>
            </div>
          ) : (
            <strong>{tool.swing}%</strong>
          )}
        </div>
        <div>
          <span>Filter</span>
          {interactive ? (
            <div className="sequencer-slider">
              <input
                type="range"
                min="0"
                max="100"
                value={tool.automation.filter}
                onChange={event => handleAutomationChange("filter", Number(event.target.value))}
              />
              <strong>{tool.automation.filter}%</strong>
            </div>
          ) : (
            <strong>{tool.automation.filter}%</strong>
          )}
        </div>
        <div>
          <span>Pitch</span>
          {interactive ? (
            <div className="sequencer-slider">
              <input
                type="range"
                min="-12"
                max="12"
                value={tool.automation.pitch}
                onChange={event => handleAutomationChange("pitch", Number(event.target.value))}
              />
              <strong>{tool.automation.pitch} st</strong>
            </div>
          ) : (
            <strong>{tool.automation.pitch} st</strong>
          )}
        </div>
        <div className="sequencer-notes">
          <span>Notes</span>
          {interactive ? (
            <textarea
              value={tool.notes.join("\n")}
              onChange={event =>
                onChange(current => ({
                  ...current,
                  notes: event.target.value
                    .split("\n")
                    .map(line => line.trim())
                    .filter(Boolean),
                }))
              }
            />
          ) : (
            <strong>{tool.notes[0]}</strong>
          )}
        </div>
        {interactive ? (
          <div className="sequencer-actions">
            <button type="button" onClick={handleRandomize}>
              Randomize Pattern
            </button>
          </div>
        ) : null}
      </div>
      <div className="sequencer-grid">
        {tool.channels.map((channel, channelIndex) => (
          <div key={channel.name} className="sequencer-row">
            <div className="sequencer-label" style={{ color: channel.color }}>
              {channel.name}
            </div>
            <div className="sequencer-steps">
              {channel.pattern.map((step, stepIndex) => (
                <button
                  key={stepIndex}
                  type="button"
                  className={[
                    "sequencer-step",
                    step ? "step-on" : "step-off",
                    stepIndex % 4 === 0 ? "step-group" : "",
                  ].join(" ")}
                  data-step={stepIndex + 1}
                  style={{ borderColor: channel.color }}
                  onClick={() => toggleStep(channelIndex, stepIndex)}
                  disabled={!interactive}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

