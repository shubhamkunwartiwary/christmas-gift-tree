import { useEffect, useRef, useState } from "react";
import Scene from "./Scene.jsx";
import { recipient, gifts, finale, snowmanLines } from "./messages.js";

const STORAGE_KEY = "xmas-gift-tree-v1";

function loadOpened() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (i) => Number.isInteger(i) && i >= 0 && i < gifts.length,
      );
    }
  } catch {
    // ignore broken storage
  }
  return [];
}

export default function App() {
  const [restored] = useState(loadOpened);
  const [opened, setOpened] = useState(restored);
  const [finaleOn, setFinaleOn] = useState(restored.length === gifts.length);
  const [active, setActive] = useState(() =>
    restored.length === gifts.length ? { kind: "finale" } : null,
  );
  const [snow, setSnow] = useState({ on: false, text: "" });
  const [snowPos, setSnowPos] = useState({ x: 86, y: 420 });
  const snowVisible = snow.on && !!snowPos;
  const [snowTick, setSnowTick] = useState(0);
  const snowIdx = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(opened));
    } catch {
      // ignore storage errors
    }
  }, [opened]);

  const allOpened = opened.length === gifts.length;

  // The snowman talks every 20-25 seconds, and right away when tapped
  useEffect(() => {
    if (!snowmanLines.length) return undefined;
    let showTimer = 0;
    let hideTimer = 0;
    const schedule = (delay) => {
      showTimer = window.setTimeout(show, delay);
    };
    const show = () => {
      const text = snowmanLines[snowIdx.current % snowmanLines.length];
      snowIdx.current += 1;
      setSnow({ on: true, text });
      hideTimer = window.setTimeout(() => {
        setSnow((s) => ({ ...s, on: false }));
        schedule(20000 + Math.random() * 5000);
      }, 5200);
    };
    schedule(snowTick === 0 ? 4500 : 200);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [snowTick]);

  const handleGiftTap = (index) => {
    setOpened((prev) => (prev.includes(index) ? prev : [...prev, index]));
    setActive({ kind: "gift", index });
  };

  const closeCard = () => {
    if (active?.kind === "gift" && allOpened) {
      setFinaleOn(true);
      setActive({ kind: "finale" });
    } else {
      setActive(null);
    }
  };

  const replay = () => {
    setOpened([]);
    setFinaleOn(false);
    setActive(null);
  };

  return (
    <div className="app">
      <div className="stage">
        <Scene
          gifts={gifts}
          opened={opened}
          finale={finaleOn}
          onGiftTap={handleGiftTap}
          talking={snow.on}
          onSnowmanPoint={setSnowPos}
          onSnowmanTap={() => setSnowTick((n) => n + 1)}
        />
      </div>

      <div className="vignette" aria-hidden="true" />

      {snow.text && snowPos && (
        <div
          className={snowVisible ? "snow-bubble is-on" : "snow-bubble"}
          style={{ left: `${snowPos.x}px`, top: `${snowPos.y}px` }}
          aria-live="polite"
        >
          {snow.text}
        </div>
      )}

      <header className="hud">
        <p className="hud-kicker">Merry Christmas, {recipient}</p>
        <div className="hud-pill" aria-live="polite">
          {opened.length} / {gifts.length} gifts opened
        </div>
      </header>

      {!active && (
        <p className="hint" aria-hidden="true">
          <span className="hint-icon">✦</span>
          {allOpened
            ? "The star is shining for you"
            : opened.length
              ? "Drag to find the rest · Tap a gift to open it"
              : "Drag to look around · Can you find the 6 gifts?"}
          <span className="hint-icon">✦</span>
        </p>
      )}

      {active && (
        <div className="overlay">
          <div
            key={active.kind === "gift" ? `gift-${active.index}` : "finale"}
            className={active.kind === "finale" ? "card card-finale" : "card"}
            role="dialog"
            aria-modal="true"
            aria-labelledby="card-title"
          >
            {active.kind === "gift" ? (
              <>
                <p className="card-kicker">
                  Gift {active.index + 1} of {gifts.length}
                </p>
                <h2 id="card-title" className="card-title">
                  {gifts[active.index].greeting}
                </h2>
                <p className="card-text">{gifts[active.index].paragraph}</p>
                <button className="btn" onClick={closeCard}>
                  Close
                </button>
              </>
            ) : (
              <>
                <p className="card-kicker card-kicker-gold">All gifts opened</p>
                <h2 id="card-title" className="card-title">
                  {finale.greeting}
                </h2>
                <p className="card-text">{finale.paragraph}</p>
                {finale.signature && (
                  <p className="card-sign">{finale.signature}</p>
                )}
                <div className="btn-row">
                  <button className="btn btn-ghost" onClick={replay}>
                    Watch again
                  </button>
                  <button className="btn" onClick={() => setActive(null)}>
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
