import React, { useEffect, useMemo, useRef, useState } from "react";
import Spud from "./Spud.jsx";
import { CREW } from "./Dig.jsx";
import { calm, useFrame, useSeen } from "./motion.js";
import { useTrades } from "./live.js";

/* ============================================================
   WAVE: a headline whose letters hop once when it comes into
   view, and again under the mouse. Always readable, also before.
   ============================================================ */
export function Wave({ as: Tag = "h2", children }) {
  const ref = useRef(null);
  const seen = useSeen(ref, 0.6);
  let n = 0;
  return (
    <Tag ref={ref} className={seen ? "wave is-seen" : "wave"} aria-label={children}>
      {children.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span className="wave-word" aria-hidden="true">
            {[...w].map((c, j) => <span key={j} style={{ "--n": n++ }}>{c}</span>)}
          </span>
        </React.Fragment>
      ))}
    </Tag>
  );
}

/* ============================================================
   EDGE: the border between two sections. It is soft: scrolling
   makes it wobble and the mouse can push it.
   ============================================================ */
const POINTS = 11;
const REST = Array.from({ length: POINTS }, (_, i) => -20 + (i % 2 ? 9 : -7) + (i % 3) * 3);
const path = (ys) => {
  const w = 1000 / (POINTS - 1);
  let d = `M0 80 V${(ys[0] + 78).toFixed(1)}`;
  for (let i = 1; i < POINTS; i++) {
    const a = ys[i - 1] + 78;
    const b = ys[i] + 78;
    const x = w * i;
    d += ` C${(x - w / 2).toFixed(1)} ${a.toFixed(1)} ${(x - w / 2).toFixed(1)} ${b.toFixed(1)} ${x.toFixed(1)} ${b.toFixed(1)}`;
  }
  return `${d} V80 Z`;
};

export function Edge({ color }) {
  const box = useRef(null);
  const line = useRef(null);
  const s = useRef(REST.map((y) => ({ y, v: 0 })));
  const still = useRef(false);

  useEffect(() => {
    if (calm()) return;
    const onMove = (e) => {
      const r = box.current?.getBoundingClientRect();
      if (!r || Math.abs(e.clientY - r.bottom + 20) > 46) return;
      const at = (e.clientX / r.width) * (POINTS - 1);
      const push = Math.max(-9, Math.min(9, e.movementY * 0.9 || 0));
      s.current.forEach((p, i) => (p.v += push * Math.max(0, 1 - Math.abs(i - at) / 1.6)));
      still.current = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame(box, ({ speed, k }) => {
    const pull = Math.max(-26, Math.min(26, speed)) * 0.11;
    if (still.current && Math.abs(pull) < 0.05) return;
    const p = s.current;
    let energy = 0;
    for (let i = 0; i < POINTS; i++) {
      const left = p[Math.max(0, i - 1)];
      const right = p[Math.min(POINTS - 1, i + 1)];
      const off = p[i].y - REST[i];
      const near = left.y - REST[Math.max(0, i - 1)] + right.y - REST[Math.min(POINTS - 1, i + 1)] - 2 * off;
      p[i].v += (-0.045 * off + 0.05 * near - pull * (i % 2 ? 1 : -0.7)) * k;
      p[i].v *= Math.pow(0.91, k);
    }
    for (let i = 0; i < POINTS; i++) {
      p[i].y = Math.max(-72, Math.min(-2, p[i].y + p[i].v * k));
      energy += Math.abs(p[i].v) + Math.abs(p[i].y - REST[i]) * 0.1;
    }
    still.current = energy < 0.15;
    line.current?.setAttribute("d", path(p.map((q) => q.y)));
  });

  return (
    <svg ref={box} className="edge" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true" style={color ? { fill: color } : undefined}>
      <path ref={line} d={path(REST)} />
    </svg>
  );
}

/* ============================================================
   TAPE: two crossing ribbons. They speed up with the page. One
   carries the last real $TAT trades, read from IOTA.
   ============================================================ */
const SAYINGS = [
  "certified potato",
  "not financial advice, it's a potato",
  "wen soup",
  "low carb gains not included",
  "still in the ground, still fine",
  "touch grass, then dig",
];
const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")} million` : Math.round(n).toLocaleString("en-US"));
const ago = (ms) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 6e4));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};

function Ribbon({ items, dir, className }) {
  const box = useRef(null);
  const row = useRef(null);
  const x = useRef(0);
  const over = useRef(false);
  const rush = useRef(0);
  useFrame(box, ({ speed, k }) => {
    const half = row.current.scrollWidth / 2;
    if (!half) return;
    rush.current += ((over.current ? 0 : 1) - rush.current) * 0.08 * k;
    x.current -= (dir * 1.1 + speed * 0.35 * dir) * rush.current * k;
    x.current = ((x.current % half) - half) % half;
    row.current.style.transform = `translate3d(${x.current.toFixed(1)}px, 0, 0)`;
  });
  const half = (hidden) => (
    <span className="ribbon-half" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <React.Fragment key={i}>
          <span>{t}</span>
          <Spud size={34} {...CREW[i % CREW.length].look} arms={false} legs={false} />
        </React.Fragment>
      ))}
    </span>
  );
  return (
    <div ref={box} className={`ribbon ${className}`} onPointerEnter={() => (over.current = true)} onPointerLeave={() => (over.current = false)}>
      <div className="ribbon-row" ref={row}>
        {half(false)}
        {half(true)}
      </div>
    </div>
  );
}

export function Tape() {
  const [ref, trades] = useTrades();
  const fresh = trades.map((t) =>
    t.buy ? `${ago(t.at)}: ${short(t.iota)} IOTA in, ${short(t.tat)} $TAT dug up` : `${ago(t.at)}: ${short(t.tat)} $TAT put back`
  );
  while (fresh.length && fresh.length < 5) fresh.push(...fresh.slice(0, 5 - fresh.length));
  return (
    <div className="tape" ref={ref}>
      <Ribbon className="ribbon-back" items={SAYINGS} dir={-1} />
      <Ribbon className="ribbon-front" items={fresh} dir={1} />
    </div>
  );
}

/* ============================================================
   PILE: real weight, real bouncing. Drag one and let go.
   `mine` is the potato from the maker, if somebody made one.
   ============================================================ */
const G = 0.62;

function step(list, w, h, k, held) {
  for (const p of list) {
    if (p === held) continue;
    p.vy += G * k;
    p.vx *= Math.pow(0.995, k);
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.a += p.va * k;
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const ma = a === held ? 0 : 1 / (a.r * a.r);
        const mb = b === held ? 0 : 1 / (b.r * b.r);
        const sum = ma + mb || 1;
        const push = ((min - d) * 0.8) / sum;
        a.x -= nx * push * ma;
        a.y -= ny * push * ma;
        b.x += nx * push * mb;
        b.y += ny * push * mb;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn >= 0) continue;
        const bounce = vn < -2.5 ? 1.28 : 1;
        const imp = (-bounce * vn) / sum;
        a.vx -= nx * imp * ma;
        a.vy -= ny * imp * ma;
        b.vx += nx * imp * mb;
        b.vy += ny * imp * mb;
      }
    }
    for (const p of list) {
      if (p === held) continue;
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.45; }
      if (p.x > w - p.r) { p.x = w - p.r; p.vx = -Math.abs(p.vx) * 0.45; }
      if (p.y > h - p.r) {
        p.y = h - p.r;
        if (p.vy > 0) p.vy = p.vy > 3 ? -p.vy * 0.36 : 0;
        p.vx *= Math.pow(0.94, k);
      }
    }
  }
  for (const p of list) p.va += ((p.vx / p.r) * 57.3 - p.va) * 0.25;
}

export function Pile({ mine }) {
  const box = useRef(null);
  const els = useRef([]);
  const world = useRef(null);
  const held = useRef(null);
  const quiet = useRef(0);
  const seen = useSeen(box, 0.15);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width / 40) * 40));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const spuds = useMemo(() => {
    if (!width) return [];
    const n = Math.max(12, Math.min(34, Math.round(width / 50)));
    const unit = width < 620 ? 0.72 : 1;
    const list = Array.from({ length: n }, (_, i) => ({
      key: `p${i}`,
      r: (36 + ((i * 17) % 26)) * unit,
      look: i % 3 === 1 ? {} : CREW[(i * 4) % CREW.length].look,
      asleep: i % 4 === 1,
    }));
    if (mine) list.push({ key: `mine-${mine.stamp}`, r: 66 * unit, look: mine.look, asleep: false });
    return list;
  }, [width, mine]);

  const draw = () => {
    world.current?.forEach((p, i) => {
      const el = els.current[i];
      if (!el) return;
      el.style.visibility = "visible";
      el.style.transform = `translate3d(${(p.x - p.r).toFixed(1)}px, ${(p.y - p.r).toFixed(1)}px, 0) rotate(${p.a.toFixed(1)}deg)`;
    });
  };

  // Potatoes that are already lying there stay, new ones fall in from above
  useEffect(() => {
    if (!spuds.length || !seen) return;
    const w = box.current.clientWidth;
    const h = box.current.clientHeight;
    const old = new Map((world.current || []).map((p) => [p.key, p]));
    world.current = spuds.map((s, i) => old.get(s.key) || {
      key: s.key,
      r: s.r,
      x: s.key[0] === "m" ? w / 2 : s.r + ((i * 0.618) % 1) * (w - 2 * s.r),
      y: -s.r - (s.key[0] === "m" ? 40 : 60 + i * 42),
      vx: ((i * 7) % 5) - 2,
      vy: 0,
      a: (i * 67) % 360,
      va: 0,
    });
    quiet.current = 0;
    if (calm()) for (let i = 0; i < 2400; i++) step(world.current, w, h, 0.5, null);
    draw();
  }, [spuds, seen]);

  useFrame(box, ({ k, speed }) => {
    const list = world.current;
    if (!list) return;
    if (Math.abs(speed) > 9) {
      quiet.current = 0;
      list.forEach((p, i) => {
        if (p !== held.current && p.y > 0) {
          p.vy -= Math.min(2.2, Math.abs(speed) * 0.035) * (0.4 + ((i * 13) % 7) / 10);
          p.vx += (((i * 5) % 9) - 4) * 0.05;
        }
      });
    }
    if (quiet.current > 40 && !held.current) return;
    const w = box.current.clientWidth;
    const h = box.current.clientHeight;
    step(list, w, h, k / 2, held.current);
    step(list, w, h, k / 2, held.current);
    const busy = list.some((p) => Math.abs(p.vx) + Math.abs(p.vy) > 1.1);
    quiet.current = busy ? 0 : quiet.current + 1;
    draw();
  });

  const down = (i) => (e) => {
    const p = world.current?.[i];
    if (!p || calm()) return;
    const r = box.current.getBoundingClientRect();
    held.current = p;
    quiet.current = 0;
    p.vx = p.vy = 0;
    const start = { x: e.clientX, y: e.clientY };
    const grab = { x: e.clientX - r.left - p.x, y: e.clientY - r.top - p.y };
    let was = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    let moved = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = e.currentTarget;
    const move = (m) => {
      const b = box.current.getBoundingClientRect();
      p.x = Math.max(p.r, Math.min(b.width - p.r, m.clientX - b.left - grab.x));
      p.y = Math.min(b.height - p.r, m.clientY - b.top - grab.y);
      const dt = Math.max(4, m.timeStamp - was.t);
      p.vx = p.vx * 0.4 + ((m.clientX - was.x) / dt) * 16.7 * 0.6;
      p.vy = p.vy * 0.4 + ((m.clientY - was.y) / dt) * 16.7 * 0.6;
      was = { x: m.clientX, y: m.clientY, t: m.timeStamp };
      moved ||= Math.hypot(m.clientX - start.x, m.clientY - start.y) > 6;
    };
    const up = (m) => {
      held.current = null;
      quiet.current = 0;
      if (m.type === "pointerup" && (!moved || m.timeStamp - was.t > 90)) {
        // a tap kicks it, a careful drag just puts it down
        p.vx = moved ? 0 : (p.x < r.width / 2 ? 1 : -1) * 4;
        p.vy = moved ? 0 : -15;
      }
      const max = 34;
      p.vx = Math.max(-max, Math.min(max, p.vx));
      p.vy = Math.max(-max, Math.min(max, p.vy));
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  return (
    <div className="pile" ref={box} aria-hidden="true">
      {spuds.map((s, i) => (
        <span
          key={s.key}
          ref={(el) => (els.current[i] = el)}
          style={{ width: s.r * 2, height: s.r * 2, visibility: "hidden" }}
          onPointerDown={down(i)}
        >
          {/* the drawing is 220 wide with a body of about 172, so it is scaled up to fill the circle */}
          <Spud size={s.r * 2.42} {...s.look} asleep={s.asleep} arms={false} legs={false} />
        </span>
      ))}
    </div>
  );
}

/* ============================================================
   ROPE: on wide screens IOTATO climbs down next to the page.
   A click pulls it, and you, back up.
   ============================================================ */
export function Rope() {
  const box = useRef(null);
  const s = useRef({ y: 0, a: 0, va: 0 });
  useFrame(box, ({ speed, y, k }) => {
    const end = document.documentElement.scrollHeight - window.innerHeight;
    const p = s.current;
    const to = end > 0 ? y / end : 0;
    p.y += (to - p.y) * 0.12 * k;
    p.va += (-0.02 * p.a - Math.max(-30, Math.min(30, speed)) * 0.03) * k;
    p.va *= Math.pow(0.95, k);
    // the longer the rope, the smaller the angle, so it never swings off the page
    const most = 1500 / (60 + p.y * window.innerHeight);
    p.a = Math.max(-Math.min(22, most), Math.min(22, most, p.a + p.va * k));
    const el = box.current;
    el.style.setProperty("--y", `${(p.y * (window.innerHeight - 330)).toFixed(1)}px`);
    el.style.setProperty("--a", `${p.a.toFixed(2)}deg`);
    el.dataset.on = y > window.innerHeight * 0.6 ? "1" : "";
  });
  return (
    <button ref={box} type="button" className="rope" aria-label="Back to the top" onClick={() => window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" })}>
      <span className="rope-swing">
        <i />
        <Spud size={74} />
      </span>
    </button>
  );
}

/* Cards lean towards the mouse. One listener for the whole page. */
export function useTilt() {
  useEffect(() => {
    if (calm() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let now = null;
    const clear = () => {
      now?.style.removeProperty("--rx");
      now?.style.removeProperty("--ry");
      now = null;
    };
    const onMove = (e) => {
      const el = e.target.closest?.(".episode-pic, .clip-pic, .sack-label, .polaroid");
      if (el !== now) clear();
      if (!el) return;
      now = el;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(1)}deg`);
      el.style.setProperty("--rx", `${((0.5 - (e.clientY - r.top) / r.height) * 14).toFixed(1)}deg`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", clear);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", clear);
    };
  }, []);
}
