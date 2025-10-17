import React, { useCallback, useMemo, useState } from "react";
import { Link, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import WWTS2kRatings, {
  SLIDERS_DATA,
  useStorage,
  cloneEmptyScores,
  TournamentPage,
  SequencerPage,
  CustomAlert,
  HistoryModal,
  HeatMapModal,
  WeightingControlsModal,
  ScoringPresetsModal,
  CreativeCorePage,
} from "../studio/StudioSuite";

function StudioLayout() {
  const links = [
    { to: "/studio", label: "Overview" },
    { to: "/studio/judge", label: "Judge Core" },
    { to: "/studio/brackets", label: "Bracket Manager" },
    { to: "/studio/sequencer", label: "Sequencer" },
    { to: "/studio/creative", label: "Creative Lab" },
    { to: "/studio/history", label: "Battle History" },
    { to: "/studio/heatmap", label: "Heat Map" },
    { to: "/studio/weights", label: "Weight Controls" },
    { to: "/studio/presets", label: "Scoring Presets" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="text-lg font-bold tracking-wide">WWTS Studio Suite</div>
        <nav className="flex flex-wrap gap-2 text-sm">
          {links.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded bg-slate-800/60 px-3 py-1 transition hover:bg-slate-700/80"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

function StudioHomePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Welcome to WWTS Studio</h1>
      <p className="text-slate-300 max-w-2xl">
        Each section below opens the focused tool without wading through the mega component. Use
        the navigation bar to jump straight to the bracket manager, sequencer, advanced analytics,
        or judge core whenever you need them.
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        <li className="rounded border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-lg font-semibold text-cyan-300">Judge Core</h2>
          <p className="text-sm text-slate-300">
            Full judging interface with timers, weighted sliders, battle logging, and exports.
          </p>
        </li>
        <li className="rounded border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-lg font-semibold text-cyan-300">Bracket Manager</h2>
          <p className="text-sm text-slate-300">
            Seed contestants, drag to reorder matchups, and lock in fighters for the next battle.
          </p>
        </li>
        <li className="rounded border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-lg font-semibold text-cyan-300">Sequencer</h2>
          <p className="text-sm text-slate-300">
            Build 16-step patterns, manage kits, and export loops without leaving the browser.
          </p>
        </li>
        <li className="rounded border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-lg font-semibold text-cyan-300">Creative Lab</h2>
          <p className="text-sm text-slate-300">
            Spin up lyric prompts, story arcs, and battle-ready concepts with the Studio AI tools.
          </p>
        </li>
        <li className="rounded border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-lg font-semibold text-cyan-300">Analytics</h2>
          <p className="text-sm text-slate-300">
            Heat maps, history, weighting controls, and presets are each available as standalone
            views.
          </p>
        </li>
      </ul>
    </div>
  );
}

function useContestantStorage() {
  const initialContestants = useCallback(() => {
    const baseScores = cloneEmptyScores(5.0);
    return [
      {
        id: 1,
        name: "BLUE",
        scores: { ...baseScores },
        roundScores: [],
        roundWins: 0,
      },
      {
        id: 2,
        name: "RED",
        scores: { ...baseScores },
        roundScores: [],
        roundWins: 0,
      },
    ];
  }, []);
  return useStorage("beatBattle_contestants", initialContestants);
}

function StudioJudgePage() {
  return (
    <div className="rounded border border-slate-800 bg-slate-900/60 p-2 md:p-4">
      <WWTS2kRatings />
    </div>
  );
}

function StudioCreativePage() {
  const navigate = useNavigate();
  return (
    <div className="rounded border border-slate-800 bg-slate-900/60 p-2 md:p-4">
      <CreativeCorePage onNavigateBack={() => navigate("/studio")} />
    </div>
  );
}

function StudioBracketPage() {
  const navigate = useNavigate();
  const [contestants, setContestants] = useContestantStorage();
  const [defaultRoundTime, setDefaultRoundTime] = useStorage("beatBattle_default_round_time", 180);
  const [totalRounds, setTotalRounds] = useStorage("beatBattle_total_rounds", 3);
  const [overtimeEnabled, setOvertimeEnabled] = useStorage("beatBattle_overtime_enabled", true);

  return (
    <div className="rounded border border-slate-800 bg-slate-900/80 p-2 md:p-4">
      <TournamentPage
        onNavigateBack={() => navigate("/studio")}
        contestants={contestants}
        setContestants={setContestants}
        startNewBattle={(nameA, nameB) => {
          setContestants(prev => {
            const copy = [...prev];
            if (copy.length >= 2) {
              copy[0] = { ...copy[0], name: nameA };
              copy[1] = { ...copy[1], name: nameB };
            }
            return copy;
          });
        }}
        defaultRoundTime={defaultRoundTime}
        setDefaultRoundTime={setDefaultRoundTime}
        totalRounds={totalRounds}
        setTotalRounds={setTotalRounds}
        overtimeEnabled={overtimeEnabled}
        setOvertimeEnabled={setOvertimeEnabled}
      />
    </div>
  );
}

function StudioSequencerPage() {
  const navigate = useNavigate();
  const [alertState, setAlertState] = useState({
    show: false,
    title: "",
    message: "",
    type: "alert",
    onConfirm: null,
  });

  const closeAlert = useCallback(() => {
    setAlertState(prev => ({ ...prev, show: false, onConfirm: null }));
  }, []);

  const notifyAlert = useCallback(({ title, message, type = "alert", onConfirm = null }) => {
    setAlertState({ show: true, title, message, type, onConfirm });
  }, []);

  return (
    <div className="rounded border border-slate-800 bg-slate-900/80 p-2 md:p-4">
      <SequencerPage onNavigateBack={() => navigate("/studio")} notifyAlert={notifyAlert} />
      <CustomAlert
        show={alertState.show}
        title={alertState.title}
        message={alertState.message}
        type={alertState.type}
        onConfirm={alertState.onConfirm}
        onClose={closeAlert}
      />
    </div>
  );
}

function StudioHistoryPage() {
  const navigate = useNavigate();
  const [battleHistory, setBattleHistory] = useStorage("beatBattle_history", []);

  const confirmClearHistory = useCallback(() => {
    if (!battleHistory.length) {
      window.alert("No battles stored yet.");
      return;
    }
    if (window.confirm("Clear all saved battle history? This cannot be undone.")) {
      setBattleHistory([]);
    }
  }, [battleHistory, setBattleHistory]);

  return (
    <HistoryModal
      show
      onClose={() => navigate("/studio")}
      battleHistory={battleHistory}
      confirmClearHistory={confirmClearHistory}
      slidersData={SLIDERS_DATA}
      displayMode="page"
    />
  );
}

function StudioHeatMapPage() {
  const navigate = useNavigate();
  const [contestants] = useContestantStorage();
  const [battleNotes, setBattleNotes] = useStorage("beatBattle_notes", {});
  const [blindMode] = useStorage("beatBattle_blind_mode", false);
  const [totalRounds] = useStorage("beatBattle_total_rounds", 3);

  const safeContestants = useMemo(() => {
    if (contestants && contestants.length >= 2) return contestants;
    const baseScores = cloneEmptyScores(5.0);
    return [
      { id: 1, name: "BLUE", scores: { ...baseScores }, roundScores: [], roundWins: 0 },
      { id: 2, name: "RED", scores: { ...baseScores }, roundScores: [], roundWins: 0 },
    ];
  }, [contestants]);

  const derivedCurrentRound = useMemo(() => {
    const first = safeContestants[0];
    const completed = Array.isArray(first?.roundScores) ? first.roundScores.length : 0;
    return Math.max(1, completed + 1);
  }, [safeContestants]);

  return (
    <HeatMapModal
      show
      onClose={() => navigate("/studio")}
      contestants={safeContestants}
      slidersData={SLIDERS_DATA}
      currentRound={derivedCurrentRound}
      totalRounds={totalRounds}
      battleNotes={battleNotes || {}}
      setBattleNotes={setBattleNotes}
      blindMode={blindMode}
      displayMode="page"
    />
  );
}

function StudioWeightsPage() {
  const navigate = useNavigate();
  const defaultWeights = useMemo(
    () => SLIDERS_DATA.reduce((acc, key) => ({ ...acc, [key]: 1 }), {}),
    []
  );
  const [weights, setWeights] = useStorage("beatBattle_weights", defaultWeights);

  const notifyAlert = useCallback(({ title, message }) => {
    window.alert(`${title}\n\n${message}`);
  }, []);

  return (
    <WeightingControlsModal
      show
      onClose={() => navigate("/studio")}
      weights={weights}
      setWeights={setWeights}
      initialScores={cloneEmptyScores(5.0)}
      notifyAlert={notifyAlert}
      displayMode="page"
    />
  );
}

function StudioPresetsPage() {
  const navigate = useNavigate();
  const [, setContestants] = useContestantStorage();

  const applyPreset = useCallback(
    (baseline) => {
      setContestants(prev => prev.map(c => ({
        ...c,
        scores: cloneEmptyScores(baseline),
      })));
    },
    [setContestants]
  );

  const notifyAlert = useCallback(({ title, message }) => {
    window.alert(`${title}\n\n${message}`);
  }, []);

  return (
    <ScoringPresetsModal
      show
      onClose={() => navigate("/studio")}
      applyPreset={applyPreset}
      notifyAlert={notifyAlert}
      displayMode="page"
    />
  );
}

export default function StudioRoutes() {
  return (
    <Routes>
      <Route element={<StudioLayout />}>
        <Route index element={<StudioHomePage />} />
      <Route path="judge" element={<StudioJudgePage />} />
      <Route path="brackets" element={<StudioBracketPage />} />
      <Route path="sequencer" element={<StudioSequencerPage />} />
      <Route path="creative" element={<StudioCreativePage />} />
      <Route path="history" element={<StudioHistoryPage />} />
      <Route path="heatmap" element={<StudioHeatMapPage />} />
      <Route path="weights" element={<StudioWeightsPage />} />
      <Route path="presets" element={<StudioPresetsPage />} />
    </Route>
    </Routes>
  );
}



