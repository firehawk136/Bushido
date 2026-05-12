import { useState, useEffect, useRef, Fragment } from "react";

// ═══════════════════════════════════════════════════════════════
// DATA
// ═══════════════════════════════════════════════════════════════

const VIRTUES = [
  { id: "Gi",     en: "Justice"     },
  { id: "Yu",     en: "Courage"     },
  { id: "Jin",    en: "Benevolence" },
  { id: "Rei",    en: "Respect"     },
  { id: "Makoto", en: "Honesty"     },
  { id: "Meiyo",  en: "Honour"      },
  { id: "Chugi",  en: "Loyalty"     },
];

const VC = {
  Gi: "#e05252", Yu: "#e08a3c", Jin: "#4db874",
  Rei: "#4a8fd4", Makoto: "#9b72d4", Meiyo: "#d4c040", Chugi: "#3abfaa",
};

const SCENARIOS = [
  {
    text: "A samurai stays at his post alone while his castle burns, so his lord can escape.",
    answer: "Yu (Courage) or Chugi (Loyalty)",
    explanation: "Facing certain death to protect another shows Courage under impossible odds, and absolute Loyalty — devotion to his lord above his own life.",
    valid: ["Yu", "Chugi"],
  },
  {
    text: "A samurai is offered gold and his freedom in exchange for revealing his lord's battle plans. He refuses, and reports the bribe.",
    answer: "Meiyo (Honour) or Chugi (Loyalty)",
    explanation: "Refusing to compromise himself for personal gain upholds Honour. Reporting the bribe and remaining faithful is Loyalty in its purest form.",
    valid: ["Meiyo", "Chugi"],
  },
  {
    text: "After victory, a samurai orders his men to leave the defeated village's food stores completely untouched.",
    answer: "Jin (Benevolence) or Rei (Respect)",
    explanation: "Showing mercy and compassion to the defeated — even when power would allow otherwise — is Benevolence. Recognising their humanity and dignity is Respect.",
    valid: ["Jin", "Rei"],
  },
  {
    text: "A samurai tells his lord the battle cannot be won, even knowing the lord desperately wants reassurance.",
    answer: "Makoto (Honesty)",
    explanation: "Delivering an unwelcome truth to someone with power over you, without softening it to protect yourself, is the heart of Honesty.",
    valid: ["Makoto"],
  },
  {
    text: "A senior samurai publicly mocks a young student in front of the entire dojo for failing a sword drill.",
    answer: "Rei (Respect) — violated",
    explanation: "Humiliating someone under your authority, especially publicly, breaks Respect. A true samurai corrects without degrading.",
    valid: ["Rei"],
  },
  {
    text: "A samurai discovers his lord has been secretly overtaxing peasants. He documents it and quietly reports it through proper channels.",
    answer: "Gi (Justice) or Makoto (Honesty)",
    explanation: "Acting to correct a wrong — even when it implicates someone powerful — is Justice. Refusing to stay silent despite personal risk shows Honesty.",
    valid: ["Gi", "Makoto"],
  },
  {
    text: "Badly wounded and barely able to stand, a samurai refuses to be carried from the battlefield and fights on.",
    answer: "Yu (Courage) or Meiyo (Honour)",
    explanation: "This is genuinely arguable. Pushing past physical limits shows Courage. Others would say it is Honour — refusing to be seen as broken. Both are defensible.",
    valid: ["Yu", "Meiyo"],
  },
  {
    text: "A samurai lies to his lord about the outcome of a battle — to protect the lord's reputation from a scandal he knows is true.",
    answer: "Makoto (Honesty) — violated / Chugi (Loyalty) — shown",
    explanation: "Even motivated by Loyalty, deceiving your lord violates Honesty. This shows how virtues can directly conflict — and why that tension is central to Bushido.",
    valid: ["Makoto", "Chugi"],
  },
  {
    text: "A samurai spares an enemy soldier who has thrown down his sword and is openly weeping.",
    answer: "Jin (Benevolence) or Rei (Respect)",
    explanation: "Extending mercy to a defeated, vulnerable enemy is Benevolence. Recognising their humanity in that moment — even after combat — is Respect.",
    valid: ["Jin", "Rei"],
  },
  {
    text: "A samurai's village is attacked while he is away on patrol. He received no orders to defend it — so he continues his route, and the village burns.",
    answer: "Jin (Benevolence) or Gi (Justice) — violated",
    explanation: "The hardest scenario. Following orders might be called Loyalty. But allowing preventable harm when you had the power to act breaks both Benevolence and Justice. What does Bushido truly demand?",
    valid: ["Jin", "Gi"],
  },
];

// ═══════════════════════════════════════════════════════════════
// STORAGE
// ═══════════════════════════════════════════════════════════════

const sGet = async (key, shared = false) => {
  try { return await window.storage.get(key, shared); } catch { return null; }
};
const sSet = async (key, val, shared = false) => {
  try { await window.storage.set(key, JSON.stringify(val), shared); } catch {}
};
const sParse = (r) => {
  if (!r) return null;
  try { return JSON.parse(r.value); } catch { return null; }
};

// ═══════════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════════

const emptyVotes = () => Object.fromEntries(VIRTUES.map(v => [v.id, 0]));
const randCode   = () => Math.random().toString(36).slice(2, 7).toUpperCase();
const randId     = () => Math.random().toString(36).slice(2, 12);

const getMajority = (votes) => {
  const entries = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, c]) => s + c, 0);
  if (!total) return null;
  const [virtue, count] = entries[0];
  const isTie = entries.length > 1 && entries[1][1] === count;
  return { virtue, count, total, pct: Math.round(count / total * 100), isTie };
};

// ═══════════════════════════════════════════════════════════════
// THEME
// ═══════════════════════════════════════════════════════════════

const BG      = "#12100e";
const CARD_BG = "#1c1810";
const BORDER  = "#2e2518";
const TEXT    = "#e8d5b7";
const MUTED   = "#8a7a5a";
const GOLD    = "#c8a96e";
const OK      = "#4db874";
const ERR     = "#e05252";

const page = {
  minHeight: "100vh", background: BG, color: TEXT,
  fontFamily: "'Georgia', serif",
  display: "flex", flexDirection: "column",
  alignItems: "center", justifyContent: "center",
  padding: "24px", boxSizing: "border-box",
};

const card = {
  background: CARD_BG, border: `1px solid ${BORDER}`,
  borderRadius: "14px", padding: "32px",
  width: "100%", maxWidth: "660px", boxSizing: "border-box",
};

function Btn({ children, onClick, variant = "primary", disabled = false, full = false }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: variant === "primary" ? GOLD : "transparent",
      color: variant === "primary" ? "#12100e" : GOLD,
      border: `1.5px solid ${variant === "danger" ? ERR : GOLD}`,
      borderRadius: "8px", padding: "12px 26px",
      fontSize: "0.95rem", cursor: disabled ? "default" : "pointer",
      fontFamily: "Georgia, serif",
      fontWeight: variant === "primary" ? "bold" : "normal",
      opacity: disabled ? 0.45 : 1,
      width: full ? "100%" : "auto",
      letterSpacing: "0.3px", transition: "opacity 0.15s",
    }}>{children}</button>
  );
}

function Chip({ children, color = GOLD }) {
  return (
    <span style={{
      background: color + "1a", color,
      border: `1px solid ${color}40`,
      borderRadius: "6px", padding: "3px 10px",
      fontSize: "0.73rem", letterSpacing: "0.5px", fontFamily: "monospace",
    }}>{children}</span>
  );
}

function Divider() {
  return <div style={{ width: "60px", height: "1px", background: BORDER, margin: "0 auto 28px" }} />;
}

// ═══════════════════════════════════════════════════════════════
// VOTE BARS
// ═══════════════════════════════════════════════════════════════

function VoteBars({ votes, highlight }) {
  const total = Object.values(votes).reduce((a, b) => a + b, 0);
  const sorted = [...VIRTUES].sort((a, b) => (votes[b.id] || 0) - (votes[a.id] || 0));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
      {sorted.map(v => {
        const count = votes[v.id] || 0;
        const pct   = total ? Math.round(count / total * 100) : 0;
        const color = VC[v.id];
        const isTop = v.id === sorted[0].id && count > 0;
        const isHL  = highlight === v.id;

        return (
          <div key={v.id} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "76px", textAlign: "right", fontSize: "0.78rem", flexShrink: 0 }}>
              <span style={{ color: isTop ? color : MUTED, fontWeight: isTop ? "bold" : "normal" }}>{v.id}</span>
              <span style={{ color: "#3a3020", fontSize: "0.67rem" }}> {v.en}</span>
            </div>
            <div style={{
              flex: 1, background: "#0a0906", borderRadius: "4px", height: "20px",
              overflow: "hidden",
              border: `1px solid ${isHL ? color + "55" : BORDER}`,
            }}>
              <div style={{
                width: `${pct}%`, height: "100%",
                background: color, borderRadius: "3px",
                opacity: count > 0 ? 0.85 : 0,
                transition: "width 0.5s ease",
              }} />
            </div>
            <div style={{ width: "58px", flexShrink: 0, fontSize: "0.78rem", color: count > 0 ? color : BORDER }}>
              {pct}<span style={{ color: MUTED }}>%</span>
              <span style={{ color: "#3a3020", fontSize: "0.65rem" }}> ({count})</span>
            </div>
          </div>
        );
      })}
      <p style={{ color: MUTED, fontSize: "0.7rem", textAlign: "right", margin: "2px 0 0" }}>
        {total} vote{total !== 1 ? "s" : ""} cast
      </p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ROUND HISTORY
// ═══════════════════════════════════════════════════════════════

function RoundHistory({ history }) {
  if (!history.length) return null;
  return (
    <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: `1px solid ${BORDER}` }}>
      <p style={{ color: MUTED, fontSize: "0.68rem", letterSpacing: "1.5px", margin: "0 0 10px" }}>VOTE SHIFT</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
        {history.map((h, i) => {
          const color = h.winner ? VC[h.winner] : MUTED;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              {i > 0 && <span style={{ color: MUTED, fontSize: "0.85rem" }}>→</span>}
              <div style={{
                background: color + "15",
                border: `1px solid ${color}35`,
                borderRadius: "8px", padding: "4px 12px", fontSize: "0.78rem",
              }}>
                <span style={{ color: MUTED, fontSize: "0.67rem" }}>R{h.round + 1} </span>
                {h.winner
                  ? <><span style={{ color }}>{h.winner}</span><span style={{ color: MUTED }}> {h.pct}%</span></>
                  : <span style={{ color: MUTED }}>no votes</span>
                }
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SCREENS — TEACHER
// ═══════════════════════════════════════════════════════════════

function HomeScreen({ onTeacher, onStudent }) {
  return (
    <div style={page}>
      <div style={{ ...card, textAlign: "center", maxWidth: "420px" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "6px" }}>⛩️</div>
        <h1 style={{ color: GOLD, fontSize: "1.85rem", letterSpacing: "4px", margin: "0 0 4px" }}>BUSHIDO</h1>
        <p style={{ color: MUTED, fontSize: "0.78rem", letterSpacing: "2.5px", margin: "0 0 24px" }}>VIRTUES CHALLENGE</p>
        <Divider />
        <div style={{ display: "flex", flexDirection: "column", gap: "13px", maxWidth: "290px", margin: "0 auto" }}>
          <Btn onClick={onTeacher} full>🏯  Create Game (Teacher)</Btn>
          <Btn onClick={onStudent} variant="ghost" full>🥷  Join Game (Student)</Btn>
        </div>
        <p style={{ color: "#2e2518", fontSize: "0.72rem", marginTop: "36px" }}>
          10 scenarios · 7 virtues · Discuss. Vote. Reveal.
        </p>
      </div>
    </div>
  );
}

function TeacherLobby({ code, onStart }) {
  return (
    <div style={page}>
      <div style={{ ...card, textAlign: "center", maxWidth: "460px" }}>
        <p style={{ color: MUTED, fontSize: "0.72rem", letterSpacing: "2px", marginBottom: "16px" }}>ROOM CODE — share with your class</p>
        <div style={{
          display: "inline-block", background: "#0a0906",
          border: `2px solid ${GOLD}`, borderRadius: "14px",
          padding: "22px 48px", fontSize: "3rem",
          letterSpacing: "12px", color: GOLD, fontWeight: "bold",
          marginBottom: "28px",
        }}>{code}</div>

        <div style={{
          background: "#0a0906", borderRadius: "10px",
          padding: "14px 18px", marginBottom: "28px", textAlign: "left",
        }}>
          <p style={{ color: MUTED, fontSize: "0.68rem", letterSpacing: "1.5px", margin: "0 0 6px" }}>HOW STUDENTS JOIN</p>
          <p style={{ fontSize: "0.83rem", lineHeight: "1.8", margin: 0 }}>
            Open this game in a new tab → tap <span style={{ color: GOLD }}>Join Game</span> → enter the code above.
          </p>
        </div>

        <Btn onClick={onStart} full>Start Game →</Btn>
      </div>
    </div>
  );
}

function TeacherGame({ scenario, scenarioIdx, phase, votes, topVote, roundHistory, round, onChallenge, onSubmit, onNext }) {
  const isReveal  = phase === "reveal";
  const isCorrect = topVote && scenario.valid.includes(topVote.virtue);

  return (
    <div style={{ ...page, justifyContent: "flex-start", paddingTop: "28px" }}>
      <div style={{ ...card }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
          <Chip>{scenarioIdx + 1} of {SCENARIOS.length}</Chip>
          <Chip color={isReveal ? OK : GOLD}>{isReveal ? "REVEALED" : `ROUND ${round + 1}`}</Chip>
        </div>

        {/* Scenario */}
        <div style={{
          background: "#0a0906", border: `1px solid ${BORDER}`,
          borderRadius: "10px", padding: "18px 22px", marginBottom: "22px",
          fontStyle: "italic", lineHeight: "1.88", fontSize: "1.02rem",
        }}>{scenario.text}</div>

        {/* Bars */}
        <VoteBars votes={votes} highlight={topVote?.virtue} />

        {/* Tie notice */}
        {topVote?.isTie && (
          <p style={{ color: GOLD, fontSize: "0.78rem", marginTop: "8px", textAlign: "center" }}>
            ⚠️ Tied vote — good moment to Challenge
          </p>
        )}

        {/* Reveal block */}
        {isReveal && (
          <div style={{
            marginTop: "20px", background: "#0a0906",
            border: `1px solid ${isCorrect ? OK : ERR}40`,
            borderRadius: "10px", padding: "18px 20px",
          }}>
            <p style={{ color: isCorrect ? OK : ERR, fontWeight: "bold", fontSize: "0.8rem", letterSpacing: "1px", margin: "0 0 8px" }}>
              {isCorrect ? "✓ CLASS GOT IT" : "✗ CLASS MISSED IT"}
            </p>
            <p style={{ color: GOLD, fontWeight: "bold", margin: "0 0 8px", fontSize: "0.95rem" }}>
              {scenario.answer}
            </p>
            <p style={{ color: TEXT, fontSize: "0.87rem", lineHeight: "1.78", margin: 0 }}>
              {scenario.explanation}
            </p>
          </div>
        )}

        {/* Round history */}
        <RoundHistory history={roundHistory} />

        {/* Actions */}
        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "24px" }}>
          {!isReveal && (
            <>
              <Btn variant="ghost" onClick={onChallenge}>⚡ Challenge</Btn>
              <Btn onClick={onSubmit}>Submit →</Btn>
            </>
          )}
          {isReveal && (
            <Btn onClick={onNext}>
              {scenarioIdx + 1 < SCENARIOS.length ? "Next Scenario →" : "Finish ✓"}
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SCREENS — STUDENT
// ═══════════════════════════════════════════════════════════════

function StudentJoin({ input, onChange, onJoin, error }) {
  return (
    <div style={page}>
      <div style={{ ...card, textAlign: "center", maxWidth: "400px" }}>
        <div style={{ fontSize: "2.8rem", marginBottom: "12px" }}>🥷</div>
        <h2 style={{ color: GOLD, letterSpacing: "2px", margin: "0 0 6px" }}>Enter the Dojo</h2>
        <p style={{ color: MUTED, marginBottom: "28px", fontSize: "0.83rem" }}>Enter the room code from your teacher</p>

        <input
          style={{
            background: "#0a0906",
            border: `1.5px solid ${error ? ERR : BORDER}`,
            borderRadius: "10px", padding: "16px",
            color: TEXT, fontSize: "1.6rem", textAlign: "center",
            letterSpacing: "8px", fontFamily: "Georgia, serif",
            width: "100%", boxSizing: "border-box",
            textTransform: "uppercase", outline: "none", marginBottom: "8px",
          }}
          placeholder="XXXXX"
          value={input}
          onChange={e => onChange(e.target.value.toUpperCase().slice(0, 5))}
          onKeyDown={e => e.key === "Enter" && onJoin()}
          maxLength={5}
        />
        {error && <p style={{ color: ERR, fontSize: "0.82rem", margin: "0 0 12px" }}>{error}</p>}
        <Btn onClick={onJoin} full>Enter →</Btn>
      </div>
    </div>
  );
}

function StudentWait() {
  const [d, setD] = useState(".");
  useEffect(() => {
    const t = setInterval(() => setD(p => p.length >= 3 ? "." : p + "."), 600);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={page}>
      <div style={{ ...card, textAlign: "center", maxWidth: "380px" }}>
        <div style={{ fontSize: "3rem", marginBottom: "14px" }}>⛩️</div>
        <p style={{ color: GOLD, fontSize: "1rem", letterSpacing: "2px" }}>Waiting for teacher{d}</p>
        <p style={{ color: MUTED, fontSize: "0.82rem", marginTop: "8px" }}>The game will begin shortly</p>
      </div>
    </div>
  );
}

function VirtueButton({ virtue, selected, disabled, onClick }) {
  const color = VC[virtue.id];
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: selected ? color + "28" : "#0a0906",
      border: `2px solid ${selected ? color : BORDER}`,
      borderRadius: "10px", padding: "12px 8px",
      color: selected ? color : TEXT,
      fontFamily: "Georgia, serif",
      cursor: disabled ? "default" : "pointer",
      textAlign: "center", width: "100%",
      transition: "all 0.15s",
    }}>
      <div style={{ fontWeight: "bold", fontSize: "0.95rem" }}>{virtue.id}</div>
      <div style={{ fontSize: "0.68rem", color: selected ? color : MUTED, marginTop: "2px" }}>{virtue.en}</div>
    </button>
  );
}

function StudentGame({ scenario, phase, votes, myVote, hasVoted, round, roundHistory, onVote }) {
  const [timeLeft, setTimeLeft] = useState(20);

  useEffect(() => {
    if (phase !== "voting" || hasVoted) return;
    setTimeLeft(20);
    const t = setInterval(() => setTimeLeft(p => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, [round, phase]);

  const total = Object.values(votes).reduce((a, b) => a + b, 0);

  // ── Reveal phase ──
  if (phase === "reveal") {
    const last       = roundHistory[roundHistory.length - 1];
    const classVote  = last?.winner;
    const isCorrect  = classVote && scenario.valid.includes(classVote);
    const virtue     = VIRTUES.find(v => v.id === classVote);
    const color      = classVote ? VC[classVote] : MUTED;

    return (
      <div style={page}>
        <div style={{ ...card, maxWidth: "500px" }}>
          <p style={{ color: MUTED, fontSize: "0.7rem", letterSpacing: "1.5px", marginBottom: "14px" }}>CLASS ANSWER</p>

          <div style={{
            background: color + "15", border: `1px solid ${color}40`,
            borderRadius: "12px", padding: "20px",
            textAlign: "center", marginBottom: "18px",
          }}>
            <div style={{ fontSize: "2rem", color, fontWeight: "bold" }}>{classVote || "—"}</div>
            {virtue && <div style={{ color: MUTED, fontSize: "0.83rem" }}>{virtue.en}</div>}
            {last && <div style={{ color: MUTED, fontSize: "0.73rem", marginTop: "4px" }}>{last.pct}% of votes</div>}
          </div>

          <div style={{
            background: "#0a0906",
            border: `1px solid ${isCorrect ? OK : ERR}35`,
            borderRadius: "10px", padding: "16px 18px", marginBottom: "18px",
          }}>
            <p style={{ color: isCorrect ? OK : ERR, fontWeight: "bold", fontSize: "0.8rem", margin: "0 0 6px" }}>
              {isCorrect ? "✓ Correct!" : "✗ Not quite"}
            </p>
            <p style={{ color: GOLD, fontSize: "0.9rem", fontWeight: "bold", margin: "0 0 8px" }}>
              {scenario.answer}
            </p>
            <p style={{ color: TEXT, fontSize: "0.84rem", lineHeight: "1.78", margin: 0 }}>
              {scenario.explanation}
            </p>
          </div>

          <p style={{ color: MUTED, fontSize: "0.76rem", textAlign: "center" }}>Waiting for next scenario...</p>
        </div>
      </div>
    );
  }

  // ── Voting phase ──
  return (
    <div style={{ ...page, justifyContent: "flex-start", paddingTop: "28px" }}>
      <div style={{ ...card, maxWidth: "500px" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <Chip>Round {round + 1}</Chip>
          {hasVoted
            ? <Chip color={OK}>Voted ✓</Chip>
            : <span style={{ color: timeLeft <= 5 ? ERR : MUTED, fontSize: "0.82rem", fontFamily: "monospace" }}>⏱ {timeLeft}s</span>
          }
        </div>

        <div style={{
          background: "#0a0906", border: `1px solid ${BORDER}`,
          borderRadius: "10px", padding: "16px 18px", marginBottom: "18px",
          fontStyle: "italic", lineHeight: "1.88", fontSize: "0.92rem",
        }}>{scenario.text}</div>

        {!hasVoted && (
          <p style={{ color: MUTED, fontSize: "0.76rem", marginBottom: "12px", textAlign: "center" }}>
            Which virtue is being shown — or broken?
          </p>
        )}

        {/* 2-col grid, last virtue spans full width */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: hasVoted ? "20px" : 0 }}>
          {VIRTUES.slice(0, 6).map(v => (
            <VirtueButton
              key={v.id} virtue={v}
              selected={myVote === v.id}
              disabled={hasVoted}
              onClick={() => onVote(v.id)}
            />
          ))}
          <div style={{ gridColumn: "1 / -1" }}>
            <VirtueButton
              virtue={VIRTUES[6]}
              selected={myVote === VIRTUES[6].id}
              disabled={hasVoted}
              onClick={() => onVote(VIRTUES[6].id)}
            />
          </div>
        </div>

        {/* Live bars shown after voting */}
        {hasVoted && (
          <>
            <p style={{ color: MUTED, fontSize: "0.7rem", letterSpacing: "1.5px", margin: "0 0 10px" }}>
              LIVE VOTES — {total} cast
            </p>
            <VoteBars votes={votes} highlight={myVote} />
            <p style={{ color: MUTED, fontSize: "0.76rem", textAlign: "center", marginTop: "16px" }}>
              Waiting for teacher...
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function GameOver({ onNew }) {
  return (
    <div style={page}>
      <div style={{ ...card, textAlign: "center", maxWidth: "380px" }}>
        <div style={{ fontSize: "3rem", marginBottom: "12px" }}>⛩️</div>
        <h2 style={{ color: GOLD, letterSpacing: "3px", margin: "0 0 8px" }}>Game Complete</h2>
        <p style={{ color: MUTED, marginBottom: "32px" }}>All 10 scenarios completed. Well debated.</p>
        {onNew
          ? <Btn onClick={onNew} full>New Game →</Btn>
          : <p style={{ color: MUTED, fontSize: "0.85rem" }}>Thanks for playing.</p>
        }
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════

export default function BushidoGame() {
  const [screen,    setScreen]    = useState("home");
  const [roomCode,  setRoomCode]  = useState("");
  const [joinInput, setJoinInput] = useState("");
  const [gameState, setGameState] = useState(null);
  const [votes,     setVotes]     = useState(emptyVotes());
  const [myVote,    setMyVote]    = useState(null);
  const [error,     setError]     = useState("");
  const prevRoundRef = useRef(null);
  const pollRef      = useRef(null);

  // Persist student ID across refreshes
  const [sid] = useState(randId); // initial fallback
  useEffect(() => {
    (async () => {
      const r = await sGet("bushido:sid");
      // stored ID not used directly but ensures persistence
      if (!r) await sSet("bushido:sid", sid);
    })();
  }, []);

  // ── Polling ──────────────────────────────────────────────────
  useEffect(() => {
    const active = ["teacher-lobby", "teacher-game", "student-wait", "student-game"];
    if (!active.includes(screen) || !roomCode) {
      clearInterval(pollRef.current);
      return;
    }

    const poll = async () => {
      const gs = sParse(await sGet(`bushido:room:${roomCode}`, true));
      if (!gs) return;
      setGameState(gs);

      const vr = sParse(await sGet(`bushido:votes:${roomCode}:${gs.scenarioIndex}:${gs.round}`, true));
      setVotes(vr || emptyVotes());

      if (screen === "student-wait" && gs.phase !== "lobby") setScreen("student-game");
    };

    poll();
    pollRef.current = setInterval(poll, 1500);
    return () => clearInterval(pollRef.current);
  }, [screen, roomCode]);

  // Clear myVote when round or scenario changes
  useEffect(() => {
    if (!gameState) return;
    const key = `${gameState.scenarioIndex}-${gameState.round}`;
    if (prevRoundRef.current && prevRoundRef.current !== key) setMyVote(null);
    prevRoundRef.current = key;
  }, [gameState?.scenarioIndex, gameState?.round]);

  // ── Teacher actions ──────────────────────────────────────────

  const createRoom = async () => {
    const code = randCode();
    const gs = { phase: "lobby", scenarioIndex: 0, round: 0, roundHistory: [] };
    await sSet(`bushido:room:${code}`, gs, true);
    await sSet(`bushido:votes:${code}:0:0`, emptyVotes(), true);
    setRoomCode(code); setGameState(gs); setVotes(emptyVotes()); setMyVote(null);
    setScreen("teacher-lobby");
  };

  const startGame = async () => {
    const gs = { ...gameState, phase: "voting" };
    await sSet(`bushido:room:${roomCode}`, gs, true);
    setGameState(gs); setScreen("teacher-game");
  };

  const doChallenge = async () => {
    const m = getMajority(votes);
    const history = [...(gameState.roundHistory || []), {
      round: gameState.round, votes: { ...votes },
      winner: m?.virtue ?? null, pct: m?.pct ?? 0, total: m?.total ?? 0,
    }];
    const newRound = gameState.round + 1;
    const gs = { ...gameState, round: newRound, roundHistory: history };
    await sSet(`bushido:room:${roomCode}`, gs, true);
    await sSet(`bushido:votes:${roomCode}:${gs.scenarioIndex}:${newRound}`, emptyVotes(), true);
    setGameState(gs); setVotes(emptyVotes());
  };

  const doSubmit = async () => {
    const m = getMajority(votes);
    const history = [...(gameState.roundHistory || []), {
      round: gameState.round, votes: { ...votes },
      winner: m?.virtue ?? null, pct: m?.pct ?? 0, total: m?.total ?? 0,
    }];
    const gs = { ...gameState, phase: "reveal", roundHistory: history };
    await sSet(`bushido:room:${roomCode}`, gs, true);
    setGameState(gs);
  };

  const nextScenario = async () => {
    const next = gameState.scenarioIndex + 1;
    if (next >= SCENARIOS.length) {
      const gs = { ...gameState, phase: "done" };
      await sSet(`bushido:room:${roomCode}`, gs, true);
      setGameState(gs); return;
    }
    const gs = { ...gameState, phase: "voting", scenarioIndex: next, round: 0, roundHistory: [] };
    await sSet(`bushido:room:${roomCode}`, gs, true);
    await sSet(`bushido:votes:${roomCode}:${next}:0`, emptyVotes(), true);
    setGameState(gs); setVotes(emptyVotes()); setMyVote(null);
  };

  // ── Student actions ──────────────────────────────────────────

  const joinRoom = async () => {
    const code = joinInput.trim().toUpperCase();
    if (code.length < 3) return setError("Enter the room code from your teacher.");
    const gs = sParse(await sGet(`bushido:room:${code}`, true));
    if (!gs) return setError("Room not found. Double-check the code.");
    setRoomCode(code); setGameState(gs); setError("");
    setScreen(gs.phase === "lobby" ? "student-wait" : "student-game");
  };

  const castVote = async (virtueId) => {
    if (!gameState || gameState.phase !== "voting" || myVote) return;
    const vKey = `bushido:votes:${roomCode}:${gameState.scenarioIndex}:${gameState.round}`;
    const curr = sParse(await sGet(vKey, true)) || emptyVotes();
    curr[virtueId] = (curr[virtueId] || 0) + 1;
    await sSet(vKey, curr, true);
    setVotes(curr); setMyVote(virtueId);
  };

  // ── Render ───────────────────────────────────────────────────

  const scenario = gameState ? SCENARIOS[gameState.scenarioIndex] : null;
  const topVote  = getMajority(votes);

  if (screen === "home")          return <HomeScreen onTeacher={createRoom} onStudent={() => setScreen("student-join")} />;
  if (screen === "teacher-lobby") return <TeacherLobby code={roomCode} onStart={startGame} />;

  if (screen === "teacher-game" && gameState) {
    if (gameState.phase === "done") return <GameOver onNew={createRoom} />;
    return (
      <TeacherGame
        scenario={scenario}
        scenarioIdx={gameState.scenarioIndex}
        phase={gameState.phase}
        votes={votes}
        topVote={topVote}
        roundHistory={gameState.roundHistory || []}
        round={gameState.round}
        onChallenge={doChallenge}
        onSubmit={doSubmit}
        onNext={nextScenario}
      />
    );
  }

  if (screen === "student-join") return <StudentJoin input={joinInput} onChange={setJoinInput} onJoin={joinRoom} error={error} />;
  if (screen === "student-wait") return <StudentWait />;

  if (screen === "student-game" && gameState) {
    if (gameState.phase === "done") return <GameOver />;
    return (
      <StudentGame
        scenario={scenario}
        phase={gameState.phase}
        votes={votes}
        myVote={myVote}
        hasVoted={!!myVote}
        round={gameState.round}
        roundHistory={gameState.roundHistory || []}
        onVote={castVote}
      />
    );
  }

  return <HomeScreen onTeacher={createRoom} onStudent={() => setScreen("student-join")} />;
}
