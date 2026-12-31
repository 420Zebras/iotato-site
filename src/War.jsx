import React, { useEffect, useRef, useState } from "react";
import { Edge } from "./Fun.jsx";
import { calm, useFrame } from "./motion.js";

/* ============================================================
   POTATO WAR
   The game is not out yet. Everything that does not exist today
   is written in the future: no dates, no amounts, no prizes.
   ============================================================ */
const X_URL = "https://x.com/IOTATO_TAT";
const ext = { target: "_blank", rel: "noopener noreferrer" };
const asset = (file) => `${import.meta.env.BASE_URL}war/${file}`;

/* Eyes of the front row, in percent of the picture (left, top, blink delay) */
const FRONT = [
  { x: 15.6, y: 73.4, w: 6.4, d: 2.1 },
  { x: 34.65, y: 71.4, w: 6.2, d: 4.4 },
  { x: 65.55, y: 70.9, w: 6.4, d: 0.9 },
  { x: 85.3, y: 70.6, w: 7, d: 5.6 },
];

const CHAMPIONS = [
  { id: "potato", name: "Potato", line: "Wears the pot he was supposed to end up in." },
  { id: "knight", name: "Knight", line: "Very brave. Also very stuck in that helmet." },
  { id: "hunter", name: "Hunter", line: "You won't see him coming. He won't see much either." },
  { id: "chicken", name: "Chicken Rider", line: "The chicken decides where they go." },
  { id: "druid", name: "Druid", line: "Talks to plants. He is one, so it works." },
  { id: "wizard", name: "Wizard", line: "Knows one spell for soup. Refuses to use it." },
  { id: "ogre", name: "Ogre", line: "Didn't fit in the sack." },
];

/* Sparks over the battlefield: warm on the left, cold on the right */
function Sparks() {
  const ref = useRef(null);
  const bits = useRef([]);
  useEffect(() => {
    const c = ref.current;
    const fit = () => {
      c.width = c.offsetWidth;
      c.height = c.offsetHeight;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const n = window.innerWidth < 700 ? 22 : 46;
    bits.current = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.8, v: 0.0005 + Math.random() * 0.0012, p: Math.random() * 6 }));
    return () => ro.disconnect();
  }, []);
  useFrame(ref, ({ t, k, speed }) => {
    const c = ref.current;
    const g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    for (const b of bits.current) {
      b.y -= (b.v + Math.abs(speed) * 0.00006) * k;
      if (b.y < -0.02) {
        b.y = 1.02;
        b.x = Math.random();
      }
      const x = (b.x + Math.sin(t / 1700 + b.p) * 0.012) * c.width;
      g.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t / 600 + b.p));
      g.fillStyle = b.x < 0.5 ? "#ff9a5c" : "#8cc8ff";
      g.beginPath();
      g.arc(x, b.y * c.height, b.r, 0, 7);
      g.fill();
    }
  });
  return <canvas ref={ref} className="war-sparks" aria-hidden="true" />;
}

function Scene() {
  const ref = useRef(null);
  const [startled, setStartled] = useState(0);
  // The picture comes a little closer while you scroll past it
  useFrame(ref, () => {
    const r = ref.current.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, 1 - r.bottom / (window.innerHeight + r.height)));
    ref.current.style.setProperty("--zoom", (1 + p * 0.09).toFixed(4));
  });
  return (
    <div
      ref={ref}
      className={startled ? "war-stage is-startled" : "war-stage"}
      onClick={() => {
        if (calm()) return;
        setStartled(0);
        requestAnimationFrame(() => setStartled((n) => n + 1));
      }}
    >
      <div className="war-scene">
        <img
          src={asset("scene-1200.webp")}
          srcSet={`${asset("scene-1200.webp")} 1200w, ${asset("scene-2000.webp")} 2000w`}
          sizes="(max-width: 700px) 124vw, 100vw"
          width="2000"
          height="1000"
          alt="Two armies of potatoes face each other in the dark under a full moon. You can only see their glowing eyes, red on the left and blue on the right."
          decoding="async"
          fetchPriority="low"
        />
        {FRONT.map((e) => (
          <i key={e.x} className="war-lids" style={{ left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, "--d": `${e.d}s` }} aria-hidden="true" />
        ))}
      </div>
      <Sparks />
    </div>
  );
}

export default function War() {
  const [who, setWho] = useState(null);
  const now = CHAMPIONS.find((c) => c.id === who);
  const draft = () => window.dispatchEvent(new Event("iotato:draft"));
  return (
    <section className="war" id="war">
      <Edge color="#2a0d30" />
      <h2 className="sr-only">Potato War</h2>
      <Scene />

      <div className="wrap war-copy">
        <p className="war-line">Two armies want the same field. Every move will be a transaction on IOTA.</p>
        <div>
          <p>
            Potato War is our own game and the big plan for 2027. You pick a side and one champion. That champion will be
            an NFT, and it grows with you.
          </p>
          <p>We're still building it, so you can't play yet. We'll say when on X.</p>
          <div className="actions">
            <a className="btn btn-gold" href={X_URL} {...ext}>Follow on X</a>
            <a className="btn btn-night" href="#make" onClick={draft}>Draw your own soldier</a>
          </div>
        </div>
      </div>

      <div className="lineup">
        <div className="wrap">
          <h3>Who is standing there in the dark?</h3>
          <div className="lineup-row" role="group" aria-label="Champions">
            {CHAMPIONS.map((c, i) => (
              <button key={c.id} type="button" aria-pressed={who === c.id} aria-label={c.name} onClick={() => setWho(who === c.id ? null : c.id)} style={{ "--i": i }}>
                <img src={asset(`${c.id}.webp`)} width="264" height="252" alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </div>
        <div className="lineup-ground">
          <p className="wrap" role="status">
            {now ? <><strong>{now.name}.</strong> {now.line}</> : "Seven champions. Tap one, they don't bite."}
          </p>
        </div>
      </div>

      <div className="wrap war-needs">
        <h3>What to bring</h3>
        <ul>
          <li>
            <strong>A few $TAT</strong>
            <p>You'll need some to join the fight. How many is still open. <a href="#buy">How to get $TAT</a></p>
          </li>
          <li>
            <strong>Or an empty sack</strong>
            <p>There's an airdrop coming. The details will be on <a href={X_URL} {...ext}>@IOTATO_TAT</a> and nowhere else.</p>
          </li>
          <li>
            <strong>Never your seed phrase</strong>
            <p>We won't ask for it, and we won't ask you to pay for an airdrop. Whoever does is not a potato.</p>
          </li>
        </ul>
      </div>
    </section>
  );
}
