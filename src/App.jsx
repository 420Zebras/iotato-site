import React, { Suspense, lazy, useState, useEffect, useRef } from "react";
import Spud from "./Spud.jsx";
import { DigProvider, Buried, Sack } from "./Dig.jsx";
import { fetchLeaderboard, insertScore } from "./supabase.js";

// The game is big, so it only loads when somebody opens it
const PotatoDodge = lazy(() => import("./PotatoDodge.jsx"));

/* ============================================================
   IOTATO main site
   The page runs from the sky down into the soil and back up.
   ============================================================ */

/* ---------- Constants ---------- */
const X_URL = "https://x.com/IOTATO_TAT";
const CONTRACT_ADDRESS = "0x3493d6a80b40178d896ff5780f07ed46c940e0b3a64479839ad20cc6a1718af3";
const TOKENLABS_BUY_URL = `https://tokenlabs.network/forge/${CONTRACT_ADDRESS}`;
const WALLET_URL = "https://docs.iota.org/users/iota-wallet/getting-started";
// Donation wallet (IOTA Rebased)
const DONATE_ADDRESS = "0x34f6947ac4cc834dbc83f5f2d8f4c3f0339abd6a7cb7572de141abbc86f13d95";

// Competitions run irregularly. Set to true and update the end date when one starts.
const COMPETITION_ACTIVE = false;
const COMPETITION_END = "2026-06-14T11:30:00+02:00";

const asset = (file) => `${import.meta.env.BASE_URL}${file}`;
const ext = { target: "_blank", rel: "noopener noreferrer" };

/* Result of the first Potato Dodge competition */
const FIRST_HARVEST = [
  { handle: "@HnasW3765", score: 121876 },
  { handle: "@Nakanozzc", score: 118364 },
  { handle: "@Powerplaytz", score: 112010 },
  { handle: "@Stnkschltz3000", score: 65809 },
  { handle: "@andres_maki", score: 61540 },
];

/* The current series. Newest episode first. When a new one is out, add it on top
   and update NEXT_EPISODE. Posters go into /public. */
const EPISODES = [
  {
    title: "The coffee is sold. Now who pays?",
    text: "How the first coffee trade from Nairobi to New Orleans was financed on IOTA.",
    length: "0:52",
    link: "https://x.com/IOTATO_TAT/status/2135112711965147609",
    poster: "ep2.webp",
  },
  {
    title: "Same route. Paper or TWIN?",
    text: "Kenya to the UK by sea. On paper the trade documents took 3 weeks. On TWIN, under 5 minutes.",
    length: "0:45",
    link: "https://x.com/IOTATO_TAT/status/2133628806837539090",
    poster: "ep1.webp",
  },
];
const NEXT_EPISODE = "Two identical certificates. One is fake. Can you tell?";

const OLDER_VIDEOS = [
  { title: "Meet the lab behind $TLN", link: "https://x.com/IOTATO_TAT/status/2055672428794142748/video/1", poster: "video-tokenlabs.webp" },
  { title: "From a farm to a global ledger", link: "https://x.com/IOTATO_TAT/status/2055230477485683060/video/1", poster: "video-twin.webp" },
  { title: "Alima waited days for a stamp", link: "https://x.com/IOTATO_TAT/status/1991847800095572024/video/1", poster: "video-trader.webp" },
  { title: "What sits behind the containers", link: "https://x.com/IOTATO_TAT/status/1986035918285803889/video/1", poster: "video-grey.webp" },
  { title: "Dominik at the forge", link: "https://x.com/IOTATO_TAT/status/1943423404545335314/video/1", poster: "video-smith.webp" },
];

/* ---------- Personal best (localStorage) ---------- */
function loadPB() {
  try {
    const r = localStorage.getItem("iotato_pb_v3");
    return r ? JSON.parse(r) : null;
  } catch {
    return null;
  }
}
function savePB(pb) {
  try {
    localStorage.setItem("iotato_pb_v3", JSON.stringify(pb));
  } catch {}
}

/* ---------- Anti-cheat helpers ---------- */
function generateSessionId() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "S-";
  for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
function generateVerificationToken(score, time, level, sessionId) {
  const raw = `${sessionId}:${Math.floor(score)}:${Math.floor(time * 10)}:${level}:IOTATO`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  return `V-${Math.abs(hash).toString(36).toUpperCase().slice(0, 6)}`;
}

function dedupeByHandle(rows) {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const key = (r.xHandle || "").trim().toLowerCase().replace(/^@/, "");
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    out.push(r);
  }
  return out;
}


const fmtScore = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");

/* ============================================================
   SMALL PIECES
   ============================================================ */
function useCopy(text) {
  const [state, setState] = useState("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  };
  return [state, copy];
}

function CopyAddress({ address, label }) {
  const [state, copy] = useCopy(address);
  return (
    <div className="address">
      <code>{address}</code>
      <button type="button" className="btn btn-dark btn-small" onClick={copy} aria-label={`Copy ${label}`}>
        {state === "done" ? "Copied" : state === "failed" ? "Select it" : "Copy"}
      </button>
    </div>
  );
}

/* Just decoration, but people will pull it anyway */
function Sprout({ x, delay, flip }) {
  const [pulled, setPulled] = useState(0);
  useEffect(() => {
    if (!pulled) return;
    const t = setTimeout(() => setPulled(0), 1800);
    return () => clearTimeout(t);
  }, [pulled]);
  return (
    <button type="button" className="sprout" style={{ left: x }} aria-label="Pull the leaves" onClick={() => setPulled((n) => n + 1)}>
      {pulled > 0 && <span className="patch-speech from-left" role="status">nope. just leaves.</span>}
      <svg key={pulled} className={pulled ? "is-pulled" : ""} viewBox="0 0 60 80" style={{ animationDelay: pulled ? undefined : `${delay}s` }} aria-hidden="true">
        <g transform={flip ? "translate(60 0) scale(-1 1)" : undefined} strokeLinejoin="round" strokeLinecap="round">
          <path d="M30 82 C29 60 31 44 34 30" stroke="#2F8A3E" strokeWidth="6" fill="none" />
          <path d="M31 58 C16 58 7 49 5 36 C20 35 30 44 31 58 Z" fill="#3FA34D" />
          <path d="M32 48 C46 48 55 40 57 27 C43 26 33 35 32 48 Z" fill="#3FA34D" />
          <path d="M34 32 C26 24 27 13 35 6 C43 14 43 25 34 32 Z" fill="#57BD63" />
        </g>
      </svg>
    </button>
  );
}

/* ============================================================
   HERO
   ============================================================ */
const POKES = [
  "hey. i just woke up.",
  "seven others are still buried here.",
  "pull that flower up there. go on.",
  "careful, i bruise.",
  "do i look like fries to you?",
  "again? really?",
];

function HeroSpud() {
  const ref = useRef(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(0);
  const [poke, setPoke] = useState(0);

  useEffect(() => {
    let frame = 0;
    const onMove = (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = ref.current?.getBoundingClientRect();
        if (!r || r.bottom < 0) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.45);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 160);
        setLook({ x: (dx / d) * k, y: (dy / d) * k });
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    let off;
    const blinker = setInterval(() => {
      setBlink(1);
      off = setTimeout(() => setBlink(0), 130);
    }, 3900);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      clearInterval(blinker);
      clearTimeout(off);
    };
  }, []);

  useEffect(() => {
    if (!poke) return;
    const t = setTimeout(() => setPoke(0), 2600);
    return () => clearTimeout(t);
  }, [poke]);
  const count = useRef(0);

  return (
    <button
      type="button"
      ref={ref}
      className="hero-spud"
      aria-label="Poke the potato"
      onClick={() => {
        count.current += 1;
        setPoke(count.current);
      }}
    >
      {poke > 0 && (
        <span className="speech" key={`s${poke}`} role="status">
          {POKES[(poke - 1) % POKES.length]}
        </span>
      )}
      <span key={poke} className={poke ? "squish is-poked" : "squish"}>
        <Spud size="100%" lookX={look.x} lookY={look.y} blink={blink} scared={poke > 0 && poke % 3 === 0} />
      </span>
    </button>
  );
}

function Sleeper({ className, tilt }) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!awake) return;
    const t = setTimeout(() => setAwake(false), 2200);
    return () => clearTimeout(t);
  }, [awake]);
  return (
    <button
      type="button"
      className={`sleeper ${className}`}
      style={{ "--tilt": `${tilt}deg` }}
      onClick={() => setAwake(true)}
      aria-label={awake ? "Awake potato" : "Wake this potato"}
    >
      <Spud size="100%" asleep={!awake} scared={awake} arms={false} legs={false} />
    </button>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <nav className="nav wrap" aria-label="Main">
        <a className="nav-home" href="#top">
          <Spud size={38} arms={false} legs={false} />
          <span>$TAT</span>
        </a>
        <div className="nav-links">
          <a href="#buy">Buy</a>
          <a href="#videos">Videos</a>
          <a href="/tracker">Tracker</a>
          <a href={X_URL} {...ext}>X</a>
        </div>
      </nav>

      <div className="hero-copy wrap">
        <p className="hero-line">
          Tiny potato.
          <br />
          Serious onchain ambitions.
        </p>
        <div className="hero-side">
          <p>
            IOTATO is the meme coin on IOTA that went quiet for months. Potatoes do that. You leave them in the dark and
            one day they sprout. So here we are.
          </p>
          <div className="actions">
            <a className="btn btn-dark" href={TOKENLABS_BUY_URL} {...ext}>Buy $TAT</a>
            <a className="btn btn-light" href={X_URL} {...ext}>Follow on X</a>
          </div>
        </div>
      </div>

      <h1 className="sr-only">IOTATO</h1>
      <div className="word">
        <span className="letters letters-a">
          <span aria-hidden="true">IOTA</span>
          <Sprout x="7%" delay={0.5} />
          <Buried id="daisy" className="at-letter" bubble="right" />
        </span>
        <span className="letters letters-b">
          <span className="letters">
            <span aria-hidden="true">T</span>
            <Sprout x="52%" delay={0.95} flip />
          </span>
          <HeroSpud />
        </span>
      </div>

      <div className="ground">
        <svg className="furrows" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40 V24 Q50 -2 100 24 T200 24 Q250 0 300 24 T400 22 Q460 -4 520 24 T640 24 Q690 2 740 24 T860 22 Q910 -2 960 24 T1080 24 Q1130 0 1200 24 V40 Z" />
        </svg>
        <svg className="roots" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
          <g fill="none" stroke="#7A4527" strokeWidth="5" strokeLinecap="round">
            <path d="M150 0 C156 40 128 62 138 104 M146 48 C170 66 176 84 172 112" />
            <path d="M430 0 C424 52 452 70 440 128 M432 60 C410 76 404 90 398 118" />
            <path d="M700 0 C706 30 690 58 704 92 M701 44 C722 58 734 62 744 90" />
            <path d="M1010 0 C1000 46 1030 66 1018 140 M1014 58 C988 80 990 100 976 126 M1020 84 C1040 96 1046 110 1050 130" />
          </g>
          <g fill="#7A4527">
            <ellipse cx="60" cy="70" rx="13" ry="8" /><ellipse cx="320" cy="60" rx="9" ry="6" />
            <ellipse cx="575" cy="44" rx="11" ry="7" /><ellipse cx="860" cy="60" rx="10" ry="7" />
            <ellipse cx="1140" cy="90" rx="14" ry="9" />
          </g>
        </svg>
        <Sleeper className="s1" tilt={-24} />
        <Sleeper className="s2" tilt={78} />
        <Sleeper className="s3" tilt={14} />
        <Sleeper className="s4" tilt={-70} />
      </div>
    </header>
  );
}

/* ============================================================
   BUY
   ============================================================ */
function Buy() {
  return (
    <section className="band band-soil" id="buy">
      <div className="wrap buy">
        <div className="sack">
          <svg className="sack-shape" viewBox="0 0 440 520" preserveAspectRatio="none" aria-hidden="true">
            <path d="M150 74 C120 52 116 22 132 8 C160 20 180 8 206 14 C236 4 262 20 306 8 C322 26 316 54 290 74 Z" fill="#C99A5B" />
            <path d="M148 74 C70 104 20 190 14 320 C10 420 22 500 60 510 C140 524 300 524 380 510 C418 500 430 420 426 320 C420 190 370 104 292 74 Z" fill="#DDB274" />
            <path d="M372 150 C412 210 426 270 426 320 C430 420 418 500 380 510 C340 517 300 519 262 520 C370 470 404 330 372 150 Z" fill="#C99A5B" />
            <path d="M140 74 H300" stroke="#2B140C" strokeWidth="13" strokeLinecap="round" />
            <path d="M296 74 C330 70 344 92 332 112 M296 76 C318 92 316 112 304 126" stroke="#2B140C" strokeWidth="6" fill="none" strokeLinecap="round" />
          </svg>
          <Buried id="tiny" className="at-sack" />
          <div className="sack-label">
            <p className="sack-name">$TAT</p>
            <dl>
              <div><dt>Name</dt><dd>IOTATO</dd></div>
              <div><dt>Grown on</dt><dd>IOTA Rebased</dd></div>
              <div><dt>Sold at</dt><dd>TokenLabs</dd></div>
            </dl>
            <p className="sack-ca">Contract address</p>
            <CopyAddress address={CONTRACT_ADDRESS} label="contract address" />
          </div>
        </div>

        <div className="buy-steps">
          <h2>How to get a potato</h2>
          <ol>
            <li>
              <h3>Get the IOTA wallet</h3>
              <p>It lives in your browser. <a href={WALLET_URL} {...ext}>Here is the official guide.</a></p>
            </li>
            <li>
              <h3>Put some IOTA in it</h3>
              <p>That is what you swap. Keep a little for gas.</p>
            </li>
            <li>
              <h3>Swap it on TokenLabs</h3>
              <p>Compare the contract address with the one on the sack first.</p>
            </li>
          </ol>
          <a className="btn btn-gold" href={TOKENLABS_BUY_URL} {...ext}>Buy $TAT on TokenLabs</a>
          <p className="small">It is a meme coin. No roadmap, no promises. Don't put your fries money in.</p>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   VIDEOS
   ============================================================ */
function PlayMark() {
  return (
    <span className="play" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
    </span>
  );
}

function Videos() {
  return (
    <section className="band band-gold" id="videos">
      <Buried id="shades" className="at-gold" bubble="right" />
      <div className="wrap">
        <div className="videos-head">
          <h2>IOTA in the real world</h2>
          <p>What the potato does all day: short films about who already uses IOTA, and for what. New ones go up on X.</p>
        </div>
        <div className="episodes">
          {EPISODES.map((v) => (
            <a key={v.link} className="episode" href={v.link} {...ext}>
              <span className="episode-pic">
                <img src={asset(v.poster)} alt="" width="640" height="640" loading="lazy" decoding="async" />
                <PlayMark />
                <span className="episode-len">{v.length}</span>
              </span>
              <strong>{v.title}</strong>
              <span>{v.text}</span>
            </a>
          ))}
          <a className="episode episode-next" href={X_URL} {...ext}>
            <span className="episode-pic">
              <span className="next-spud"><Spud size="100%" asleep arms={false} legs={false} /></span>
            </span>
            <strong>Still growing</strong>
            <span>{NEXT_EPISODE}</span>
          </a>
        </div>

        <h3 className="older-head">Older ones</h3>
        <ul className="older">
          {OLDER_VIDEOS.map((v, i) => (
            <li key={v.link}>
              {i === 1 && <Buried id="grandpa" className="at-old" />}
              <a href={v.link} {...ext}>
                <img src={asset(v.poster)} alt="" width="480" height="320" loading="lazy" decoding="async" />
                <span>{v.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================
   CELLAR: Potato Dodge, kept but out of the way
   ============================================================ */
function Countdown({ end }) {
  const [left, setLeft] = useState(() => new Date(end) - Date.now());
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(end) - Date.now()), 1000);
    return () => clearInterval(t);
  }, [end]);
  if (left <= 0) return <>The competition is over. Scores are being checked.</>;
  const d = Math.floor(left / 864e5);
  const h = Math.floor((left % 864e5) / 36e5);
  const m = Math.floor((left % 36e5) / 6e4);
  return <>Competition is on. {d}d {h}h {m}m left.</>;
}

function Board({ entries, latestId }) {
  return (
    <table className="board">
      <caption>Best runs</caption>
      <thead>
        <tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Level</th><th scope="col">Score</th></tr>
      </thead>
      <tbody>
        {entries.slice(0, 10).map((e, i) => (
          <tr key={e.id} className={e.id === latestId ? "is-you" : undefined}>
            <td>{i + 1}</td>
            <td>{e.xHandle}</td>
            <td>{e.level}</td>
            <td>{fmtScore(e.score)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Cellar() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState([]);
  // The online board is optional. If the database is paused the game still
  // works, it just doesn't ask for a handle.
  const [online, setOnline] = useState(false);
  const [latestId, setLatestId] = useState(null);
  const [personalBest, setPersonalBest] = useState(loadPB);
  const cabinetRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    cabinetRef.current?.scrollIntoView({ block: "start" });
    let gone = false;
    fetchLeaderboard(200)
      .then((rows) => {
        if (gone) return;
        setEntries(rows);
        setOnline(true);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [open]);

  const saveBest = ({ score, time }) => {
    if (personalBest && score <= personalBest.score) return;
    const pb = { score, time, date: new Date().toLocaleDateString() };
    savePB(pb);
    setPersonalBest(pb);
  };

  const submitScore = async ({ xHandle, score, time, level }) => {
    const sessionId = generateSessionId();
    const verificationToken = generateVerificationToken(score, time, level, sessionId);
    try {
      const inserted = await insertScore({ xHandle, score, time, level, sessionId, verificationToken, plausible: true });
      setLatestId(inserted.id);
      const fresh = await fetchLeaderboard(200);
      setEntries(fresh);
      const rank = fresh.findIndex((e) => e.id === inserted.id) + 1;
      return rank > 0 ? rank : null;
    } catch (e) {
      console.warn("submitScore error:", e);
      return null;
    }
  };

  return (
    <section className="band band-deep" id="cellar">
      <Buried id="chip" className="at-cellar" bubble="right" />
      <div className="wrap">
        <div className="cellar">
          <div>
            <h2>Down in the cellar</h2>
            <p>
              Potato Dodge, our little game from June. Dodge the candles, shoot sprouts at the bear.{" "}
              {COMPETITION_ACTIVE && <strong><Countdown end={COMPETITION_END} /></strong>}
            </p>
            <button type="button" className="btn btn-cream" aria-expanded={open} aria-controls="cabinet" onClick={() => setOpen((v) => !v)}>
              {open ? "Put the game away" : "Dig out the game"}
            </button>
          </div>
          <div>
            <h3>Its first and only champions so far</h3>
            <ol className="champions">
              {FIRST_HARVEST.map((p) => (
                <li key={p.handle}>
                  <a href={`https://x.com/${p.handle.slice(1)}`} {...ext}>{p.handle}</a>
                  <span>{fmtScore(p.score)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div id="cabinet" ref={cabinetRef}>
          {open && (
            <div className="cabinet">
              <Suspense fallback={<p className="cabinet-wait">Dusting it off…</p>}>
                <PotatoDodge onSubmitScore={online ? submitScore : null} onFinish={saveBest} personalBest={personalBest} />
              </Suspense>
              {entries.length > 0 && <Board entries={dedupeByHandle(entries)} latestId={latestId} />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FOOTER
   ============================================================ */
function Footer() {
  return (
    <footer className="band band-soil footer">
      <Buried id="sweetie" className="at-footer" bubble="right" />
      <div className="wrap footer-top">
        <div className="footer-spud"><Spud size="100%" asleep arms={false} legs={false} /></div>
        <div>
          <h2>Water the potato</h2>
          <p>
            IOTATO is a community project built for fun. Tips go into giveaways, this site and the tools that keep it
            going. This is the donation address on IOTA:
          </p>
          <CopyAddress address={DONATE_ADDRESS} label="donation address" />
        </div>
      </div>
      <div className="wrap footer-end">
        <Buried id="goldie" className="at-end" bubble="right" />
        <div className="footer-links">
          <a href={X_URL} {...ext}>@IOTATO_TAT on X</a>
          <a href={TOKENLABS_BUY_URL} {...ext}>TokenLabs</a>
          <a href="/tracker">IOTA network tracker</a>
        </div>
        <p className="small">
          IOTATO is a community meme coin. Nothing on this site is financial advice. Crypto is risky and you can lose
          what you put in. Do your own research.
        </p>
      </div>
    </footer>
  );
}

/* ============================================================
   APP
   ============================================================ */
export default function App() {
  return (
    <DigProvider>
      <Hero />
      <main>
        <Buy />
        <Videos />
        <Cellar />
      </main>
      <Footer />
      <Sack />
    </DigProvider>
  );
}
