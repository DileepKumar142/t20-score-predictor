import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const FIELDS = [
  { key: "score", label: "Current score", min: 0, max: 300, hint: "Runs scored so far" },
  { key: "wickets", label: "Wickets lost", min: 0, max: 9, hint: "Out of 10 wickets" },
  { key: "overs", label: "Overs bowled", min: 6, max: 19.5, hint: "Use cricket notation, e.g. 12.3" },
  { key: "last30", label: "Runs in last 5 overs", min: 0, max: 150, hint: "Runs from the last 30 balls" },
  { key: "venue_avg", label: "Ground first-innings average", min: 80, max: 250, hint: "Typical first-innings score here" },
];

function StadiumIllustration() {
  const crowd = Array.from({ length: 52 }, (_, index) => index);

  return (
    <svg className="stadium-art" viewBox="0 0 760 400" role="img" aria-label="Illustrated cricket ground with layered stands and a crowd">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#233f36" />
          <stop offset="1" stopColor="#172d27" />
        </linearGradient>
        <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#84a965" />
          <stop offset="1" stopColor="#426f46" />
        </linearGradient>
      </defs>
      <rect width="760" height="400" rx="24" fill="url(#sky)" />
      <circle cx="610" cy="68" r="38" fill="#f7ca78" opacity=".9" />
      <path d="M55 245V132L120 91l65 41v112M705 245V132l-65-41-65 41v112" fill="#d9e6ce" opacity=".78" />
      <path d="M82 246V150l38-27 38 27v96M602 246v-96l38-27 38 27v96" fill="#fff3d6" opacity=".18" />
      <path d="M118 116v105M640 116v105" stroke="#f1f5df" strokeWidth="4" opacity=".65" />
      <path d="M96 151h44M618 151h44" stroke="#f1f5df" strokeWidth="3" opacity=".8" />
      <path d="M92 228Q380 105 668 228L700 311H60Z" fill="#305447" />
      <path d="M78 242Q380 126 682 242l8 22Q380 151 70 264Z" fill="#68866b" />
      <path d="M67 268Q380 158 693 268l10 20Q380 183 57 288Z" fill="#496954" />
      {[0, 1, 2].map((tier) => (
        <g key={tier} opacity={0.75 - tier * 0.12}>
          {crowd.map((person) => {
            const x = 93 + person * 11.1;
            const y = 218 + tier * 20 - Math.sin((person / 51) * Math.PI) * (76 - tier * 17);
            const color = ["#f4c46f", "#d77d5d", "#d8e0c1", "#83a9a0", "#d9a9b0"][person % 5];
            return (
              <g key={`${tier}-${person}`} transform={`translate(${x} ${y})`} opacity=".9">
                <circle cx="0" cy="0" r="2.2" fill={color} />
                <path d="M-2.5 3v5m5-5v5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      ))}
      <path d="M0 318Q380 247 760 318v82H0Z" fill="url(#field)" />
      <ellipse cx="380" cy="322" rx="177" ry="24" fill="#b2c77e" opacity=".5" />
      <path d="M355 289h50l12 63h-74Z" fill="#dccd9c" />
      <path d="M369 306v13m11-13v13m11-13v13" stroke="#fff5d6" strokeWidth="2" />
      <g fill="#17251f">
        <circle cx="295" cy="291" r="7" />
        <path d="M289 300h12l5 27h-22Zm-3 26-6 22h6l8-17 8 17h6l-4-22Z" />
        <circle cx="468" cy="297" r="6" />
        <path d="M463 305h11l3 21h-18Zm-3 20-5 18h5l7-13 6 13h5l-3-18Z" />
      </g>
      <path d="M380 0v34m-12 0h24m-21 7h18m-15 7h12" stroke="#f5f6dc" strokeWidth="3" strokeLinecap="round" opacity=".72" />
    </svg>
  );
}

function App() {
  const [form, setForm] = useState({ score: 92, wickets: 2, overs: 12, last30: 41, venue_avg: 165 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    const [overs, balls = 0] = String(form.overs).split(".").map(Number);
    if (balls > 5) return setError("Balls after the point must be from 0 to 5.");
    setBusy(true);
    try {
      const { overs: _overs, ...rest } = form;
      const body = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, Number(value)]));
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, balls: overs * 6 + balls }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Check the input values.");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="T20 Score Lab home">
          <span className="brand-mark">T20</span>
          <span>Score Lab</span>
        </a>
        <span className="live-label"><span /> FIRST INNINGS MODEL</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">READ THE GAME. PROJECT THE FINISH.</p>
          <h1>Every ball<br />changes the story.</h1>
          <p className="hero-description">A smarter first-innings total estimate, built around the match situation and the ground.</p>
          <div className="hero-note"><span className="note-icon">↗</span> Update the match state to see the projection move.</div>
        </div>
        <div className="hero-visual">
          <StadiumIllustration />
          <div className="stadium-caption"><span>UNDER THE LIGHTS</span><span>THE CROWD IS IN</span></div>
        </div>
        <section className="score-card" aria-live="polite" aria-label="Projected innings total">
          <div className="score-card-top">
            <span>{result ? "PROJECTED TOTAL" : "THE INNINGS FORECAST"}</span>
            <span className="innings-tag">20 OVERS</span>
          </div>
          <p className="big-score">{result ? result.predictions[result.best] : "—"}</p>
          <p className="score-caption">
            {result ? `Best estimate · ${result.best}` : "Your projected first-innings score"}
          </p>
          {result?.data === "synthetic" && <p className="data-notice">Model trained on simulated matches</p>}
        </section>
      </section>

      <div className="content-grid">
        <section className="panel input-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">MATCH SNAPSHOT</p>
              <h2>Where are we now?</h2>
            </div>
            <span className="step-count">01 <i>/ 02</i></span>
          </div>
          <form onSubmit={submit}>
            <div className="fields-grid">
              {FIELDS.map(({ key, label, min, max, hint }) => (
                <label className={`field field-${key}`} key={key} htmlFor={key}>
                  <span className="field-label">{label}</span>
                  <input
                    id={key}
                    type="number"
                    required
                    min={min}
                    max={max}
                    step={key === "overs" ? 0.1 : 1}
                    value={form[key]}
                    onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  />
                  <span className="field-hint">{hint}</span>
                </label>
              ))}
            </div>
            <button className="predict-button" disabled={busy}>
              <span>{busy ? "Reading the match…" : "Project the total"}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          {error && <p className="error-message" role="alert">{error}</p>}
        </section>

        <aside className="panel explain-panel">
          <p className="eyebrow">THE THINKING BEHIND IT</p>
          <h2>It’s more than<br />a run rate.</h2>
          <p className="explain-intro">The model looks at the shape of the innings—not just how quickly the runs are coming.</p>
          <ol className="method-list">
            <li><span>01</span><div><strong>Match position</strong><p>Current score, wickets down, and balls remaining set the game state.</p></div></li>
            <li><span>02</span><div><strong>Recent momentum</strong><p>Runs from the last 30 balls add context on the batting side’s current pace.</p></div></li>
            <li><span>03</span><div><strong>Ground conditions</strong><p>The venue’s typical first-innings score helps adjust the expected finish.</p></div></li>
          </ol>
          <div className="model-footnote">Several models are compared; the one with the lowest validation error gives the headline projection.</div>
        </aside>
      </div>

      {result && (
        <section className="panel results-panel" aria-live="polite">
          <div className="section-heading results-heading">
            <div>
              <p className="eyebrow">MODEL BREAKDOWN</p>
              <h2>How the models see it</h2>
            </div>
            <span className="best-model">BEST FIT <strong>{result.best}</strong></span>
          </div>
          <p className="results-description">Test error is the model’s average absolute miss, measured in runs. Lower is better.</p>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Model</th><th>Projected total</th><th>Test error</th></tr></thead>
              <tbody>
                {Object.entries(result.predictions).map(([name, prediction]) => (
                  <tr key={name} className={name === result.best ? "best-row" : ""}>
                    <td>{name}{name === result.best && <span className="best-pill">TOP MODEL</span>}</td>
                    <td>{prediction} <span className="runs-unit">runs</span></td>
                    <td>{result.metrics[name].test_mae} <span className="runs-unit">runs</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <footer className="page-footer"><span>T20 SCORE LAB</span><span>A projection, not a promise.</span></footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
