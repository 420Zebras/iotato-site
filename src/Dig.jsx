import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Spud from "./Spud.jsx";

/* ============================================================
   THE DIG
   Seven potatoes are buried on the page, only their leaves stick
   out. Pull three times and one pops out and lands in the sack.
   Works the same with mouse, touch and keyboard.
   To add one: put it in CREW and place <Buried id="..."/> inside
   an element with position: relative.
   ============================================================ */

const INK = "#2B140C";
const KEY = "iotato_dug_v1";
const TUGS = 3;

export const Shades = () => (
  <g>
    <path d="M56 104 H164" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M62 102 H104 L98 124 Q84 132 70 124 Z M116 102 H158 L150 124 Q136 132 122 124 Z" fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M72 109 L82 109 M126 109 L136 109" stroke="#C9B6FF" strokeWidth="5" strokeLinecap="round" />
  </g>
);
export const Moustache = () => (
  <g>
    <path d="M110 138 C98 126 74 130 66 148 C82 154 100 154 110 146 C120 154 138 154 154 148 C146 130 122 126 110 138 Z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M68 88 Q82 78 98 88 M122 88 Q138 78 152 88" stroke={INK} strokeWidth="15" strokeLinecap="round" fill="none" />
    <path d="M68 88 Q82 78 98 88 M122 88 Q138 78 152 88" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
  </g>
);
export const Dummy = () => (
  <g stroke={INK} strokeWidth="5">
    <circle cx="110" cy="172" r="12" fill="none" />
    <ellipse cx="110" cy="151" rx="25" ry="14" fill="#C9B6FF" />
    <circle cx="110" cy="151" r="7" fill="#fff" />
  </g>
);
export const Crown = () => (
  <path d="M68 70 L60 30 L88 48 L110 20 L132 48 L160 30 L152 70 Q110 58 68 70 Z" fill="#fff" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
);

export const CREW = [
  { id: "daisy", name: "Daisy", line: "i really thought i was a flower.", hint: "Not every flower is a flower.", look: { flower: true } },
  { id: "tiny", name: "Tiny", line: "wen soup?", hint: "Somebody sits on the sack.", look: { extra: <Dummy />, skin: "#FFD063", shade: "#F5B02E" } },
  { id: "shades", name: "Shades", line: "never sold. mostly because i was asleep.", hint: "Where the page turns to gold.", look: { extra: <Shades /> } },
  { id: "grandpa", name: "Grandpa", line: "back in my day we had a coordinator.", hint: "With the old videos, of course.", look: { extra: <Moustache />, skin: "#D9A35B", shade: "#BD8440" } },
  { id: "chip", name: "Chip", line: "you're about ten minutes late.", hint: "It's dark in there.", look: { fries: true } },
  { id: "sweetie", name: "Sweetie", line: "i'm a sweet potato. is that a problem?", hint: "One floor below the cellar.", look: { skin: "#E8663C", shade: "#C94A26", cheek: "#FFB9A0" } },
  { id: "goldie", name: "Goldie", line: "fine. you may keep me.", hint: "Only comes out when the other six are up.", look: { extra: <Crown />, skin: "#FFE04A", shade: "#FFB81C" } },
];

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((id) => CREW.some((c) => c.id === id)) : [];
  } catch {
    return [];
  }
};
const write = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
};
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const DigContext = createContext(null);

export function DigProvider({ children }) {
  const [found, setFound] = useState(read);
  const [party, setParty] = useState(false);
  const sackRef = useRef(null);

  const add = useCallback((id) => {
    setFound((f) => {
      if (f.includes(id)) return f;
      const next = [...f, id];
      write(next);
      return next;
    });
  }, []);
  const reset = useCallback(() => {
    write([]);
    setFound([]);
    setParty(false);
  }, []);

  const value = useMemo(() => ({ found, add, reset, sackRef, party, setParty }), [found, add, reset, party]);
  return <DigContext.Provider value={value}>{children}</DigContext.Provider>;
}

export function Buried({ id, className = "", bubble = "left" }) {
  const { found, add, sackRef, setParty } = useContext(DigContext);
  const who = CREW.find((c) => c.id === id);
  const [tug, setTug] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const bodyRef = useRef(null);
  const out = tug >= TUGS;

  useEffect(() => {
    if (!out) return;
    let anim;
    const t = setTimeout(() => {
      const done = () => {
        setLeaving(false);
        setTug(0);
        if (id === "goldie") setParty(true);
      };
      const from = bodyRef.current?.getBoundingClientRect();
      const to = sackRef.current?.getBoundingClientRect();
      if (!from || !to || calm() || !bodyRef.current.animate) return done();
      const x = to.left + to.width / 2 - (from.left + from.width / 2);
      const y = to.top + to.height / 2 - (from.top + from.height / 2);
      anim = bodyRef.current.animate(
        [
          { translate: "0 0", scale: 1, rotate: "0deg" },
          { translate: `${x * 0.45}px ${Math.min(0, y) - 90}px`, scale: 0.8, rotate: "160deg", offset: 0.45 },
          { translate: `${x}px ${y}px`, scale: 0.15, rotate: "360deg" },
        ],
        { duration: 800, easing: "ease-in", fill: "forwards" }
      );
      anim.onfinish = done;
    }, 2600);
    return () => {
      clearTimeout(t);
      if (anim) anim.onfinish = null;
    };
  }, [out, id, sackRef, setParty]);

  if (found.includes(id) && !leaving) return null;
  if (id === "goldie" && found.length < CREW.length - 1) return null;

  const pull = () => {
    if (out) return;
    if (tug + 1 >= TUGS) {
      setLeaving(true);
      add(id);
    }
    setTug(tug + 1);
  };

  return (
    <div className={`patch ${className} ${out ? "is-out" : ""}`} data-tug={tug}>
      <button type="button" className="patch-pull" onClick={pull} disabled={out} aria-label={tug ? "Keep pulling" : "Pull the leaves"} />
      <span className="patch-clip">
        <span className="patch-body" ref={bodyRef}>
          <span className="patch-shake" key={tug}>
            <Spud size="100%" big {...who.look} arms={out} legs={out} scared={tug === 2} />
          </span>
        </span>
      </span>
      {out && (
        <>
          <span className="crumbs" aria-hidden="true">
            {[-46, -28, -12, 8, 24, 44].map((dx, i) => (
              <i key={dx} style={{ "--dx": `${dx}px`, "--dy": `${-34 - (i % 3) * 18}px` }} />
            ))}
          </span>
          <span className={`patch-speech from-${bubble}`} role="status">{who.line}</span>
        </>
      )}
    </div>
  );
}

function Rain() {
  const drops = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({
      left: (i * 37 + 5) % 97,
      size: 38 + ((i * 29) % 46),
      delay: ((i * 13) % 20) / 10,
      turn: i % 2 ? 300 : -260,
      look: CREW[i % CREW.length].look,
    })),
    []
  );
  return (
    <div className="rain" aria-hidden="true">
      {drops.map((d, i) => (
        <span key={i} style={{ left: `${d.left}%`, width: d.size, animationDelay: `${d.delay}s`, "--turn": `${d.turn}deg` }}>
          <Spud size="100%" {...d.look} legs={false} />
        </span>
      ))}
    </div>
  );
}

const SHARE = `https://x.com/intent/post?text=${encodeURIComponent("I dug up all 7 potatoes on iotato.xyz 🥔\n\n@IOTATO_TAT")}`;

export function Sack() {
  const { found, reset, sackRef, party, setParty } = useContext(DigContext);
  const [open, setOpen] = useState(false);
  const all = found.length === CREW.length;

  useEffect(() => {
    if (!party) return;
    setOpen(true);
    const t = setTimeout(() => setParty(false), 6500);
    return () => clearTimeout(t);
  }, [party, setParty]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {party && !calm() && <Rain />}
      <div className="sackbar" data-empty={found.length === 0}>
        {open && (
          <section className="stash" id="stash" aria-label="Potatoes you dug up">
            <h2>{all ? "That's all of them" : "Your potatoes"}</h2>
            <p>{all ? "Seven out of seven. The field is empty." : "Look for leaves on the page and pull."}</p>
            {all && (
              <div className="stash-end">
                <a className="btn btn-dark btn-small" href={SHARE} target="_blank" rel="noopener noreferrer">Show it off on X</a>
                <button type="button" className="btn btn-small btn-line" onClick={() => { reset(); setOpen(false); }}>Bury them again</button>
              </div>
            )}
            <ul>
              {CREW.map((c) => {
                const got = found.includes(c.id);
                return (
                  <li key={c.id} className={got ? "" : "is-missing"}>
                    <span className="stash-pic"><Spud size="100%" {...c.look} arms={false} legs={false} /></span>
                    <span>
                      <strong>{got ? c.name : "Still buried"}</strong>
                      <span>{got ? c.line : c.hint}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <button
          type="button"
          ref={sackRef}
          className="sack-button"
          aria-expanded={open}
          aria-controls="stash"
          aria-label={`${found.length} of ${CREW.length} potatoes dug up`}
          onClick={() => setOpen((v) => !v)}
        >
          <svg key={found.length} viewBox="0 0 60 66" aria-hidden="true">
            <path d="M19 15 C14 10 15 5 18 3 C23 6 27 3 30 4 C34 3 38 6 42 3 C45 6 45 11 41 15 Z" fill="#C99A5B" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M19 16 C8 22 3 34 3 46 C3 58 8 63 30 63 C52 63 57 58 57 46 C57 34 52 22 41 16 Z" fill="#DDB274" stroke={INK} strokeWidth="3.5" />
            <path d="M18 16 H42" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </svg>
          <span>{found.length}/{CREW.length}</span>
        </button>
      </div>
    </>
  );
}
