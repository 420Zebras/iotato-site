import React, { useEffect, useRef, useState } from "react";
import Spud from "./Spud.jsx";
import { Shades, Moustache, Dummy, Crown } from "./Dig.jsx";
import { Edge, Wave } from "./Fun.jsx";
import { burst, calm } from "./motion.js";

/* ============================================================
   THE POTATO MAKER
   Pick parts, write something, save it as a picture. Everything
   happens in the browser, nothing is uploaded.
   New part: add an entry to the list. `draw` is SVG inside the
   potato's 220 x 240 box (eyes at 84/110 and 136/110, mouth 110/150).
   ============================================================ */
const INK = "#2B140C";
const line = { stroke: INK, strokeWidth: 5.5, strokeLinejoin: "round", strokeLinecap: "round" };

const SKINS = [
  { name: "Classic", skin: "#FFB81C", shade: "#F29A0E" },
  { name: "Old spud", skin: "#D9A35B", shade: "#BD8440" },
  { name: "Sweet potato", skin: "#E8663C", shade: "#C94A26", cheek: "#FFB9A0" },
  { name: "Purple potato", skin: "#9A6BE0", shade: "#7A4CC2", cheek: "#FFB0D0" },
  { name: "Left in the sun", skin: "#9CC957", shade: "#7DAA3B" },
  { name: "Baby potato", skin: "#FFDF8A", shade: "#F3C55F" },
  { name: "Burnt", skin: "#6B4030", shade: "#4F2C1F", cheek: "#C9583A" },
];
/* The angry glowing eyes from Potato War */
const WarEyes = ({ color, light }) => (
  <g {...line}>
    <path d="M64 96 L104 112 C104 130 92 134 82 132 C70 130 62 116 64 96 Z" fill={color} />
    <path d="M156 96 L116 112 C116 130 128 134 138 132 C150 130 158 116 156 96 Z" fill={color} />
    <circle cx="86" cy="118" r="6" fill={light} stroke="none" />
    <circle cx="134" cy="118" r="6" fill={light} stroke="none" />
  </g>
);
const EYES = [
  { name: "Wide open", eyes: "open" },
  { name: "Asleep", eyes: "closed" },
  { name: "Shades", eyes: "none", draw: <Shades /> },
  {
    name: "Laser",
    eyes: "none",
    draw: (
      <g>
        <path d="M84 110 L-420 330 L-420 400 Z M136 110 L640 330 L640 400 Z" fill="#FF3B30" />
        <path d="M84 110 L-420 356 L-420 374 Z M136 110 L640 356 L640 374 Z" fill="#fff" />
        {[84, 136].map((x) => (
          <g key={x}>
            <circle cx={x} cy="110" r="19" fill="#FF3B30" {...line} />
            <circle cx={x} cy="110" r="8" fill="#fff" />
          </g>
        ))}
      </g>
    ),
  },
  {
    name: "3D glasses",
    eyes: "open",
    draw: (
      <g {...line}>
        <path d="M44 98 L60 100 M176 98 L160 100" fill="none" />
        <path d="M58 90 H162 V128 H122 L116 118 H104 L98 128 H58 Z" fill="#fff" />
        <path d="M66 98 H98 V120 H66 Z" fill="#FF4B3E" strokeWidth="4" />
        <path d="M122 98 H154 V120 H122 Z" fill="#3BA7FF" strokeWidth="4" />
      </g>
    ),
  },
  {
    name: "Monocle",
    eyes: "open",
    draw: (
      <g fill="none" {...line}>
        <circle cx="136" cy="110" r="25" stroke={INK} strokeWidth="11" />
        <circle cx="136" cy="110" r="25" stroke="#FFE04A" strokeWidth="4.5" />
        <path d="M160 118 C172 140 168 168 176 186" strokeWidth="3.5" />
        <path d="M66 88 L94 82" strokeWidth="7" />
      </g>
    ),
  },
  {
    name: "Dollar signs",
    eyes: "none",
    draw: (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[84, 136].map((x) => (
          <g key={x} transform={`translate(${x} 110)`}>
            <circle r="20" fill="#fff" stroke={INK} strokeWidth="5" />
            <path d="M7 -7 C3 -12 -8 -11 -8 -4 C-8 3 8 -2 8 5 C8 12 -4 12 -8 7 M0 -15 V15" stroke="#2F8A3E" strokeWidth="4.5" />
          </g>
        ))}
      </g>
    ),
  },
  { name: "Red army", eyes: "none", draw: <WarEyes color="#FF5A3C" light="#FFD0C0" /> },
  { name: "Blue army", eyes: "none", draw: <WarEyes color="#3BA0FF" light="#CFE8FF" /> },
];
const MOUTHS = [
  { name: "Happy", mouth: "smile" },
  { name: "Unimpressed", mouth: "flat" },
  { name: "Shocked", mouth: "oh" },
  { name: "Tiny smile", mouth: "sleep" },
  { name: "Moustache", mouth: "smile", draw: <path d="M110 138 C98 126 74 130 66 148 C82 154 100 154 110 146 C120 154 138 154 154 148 C146 130 122 126 110 138 Z" fill="#fff" {...line} strokeWidth="5" /> },
  { name: "Dummy", mouth: "none", draw: <Dummy /> },
  {
    name: "Tongue out",
    mouth: "none",
    draw: (
      <g {...line}>
        <path d="M86 138 Q110 148 134 138" fill="none" strokeWidth="6" />
        <path d="M108 145 V162 Q109 174 119 173 Q129 172 128 160 L127 142 Q118 145 108 145 Z" fill="#FF7A8A" strokeWidth="5" />
        <path d="M118 148 V160" strokeWidth="3" />
      </g>
    ),
  },
];
const HATS = [
  { name: "Just leaves" },
  { name: "Flower", flower: true },
  { name: "Crown", draw: <Crown /> },
  {
    name: "Cowboy hat",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M66 58 C62 10 84 -8 98 4 Q110 12 122 4 C138 -8 160 10 154 58 Z" fill="#A5622F" />
        <path d="M65 46 Q110 60 155 46 L154 64 Q110 76 66 64 Z" fill="#E5402F" />
        <path d="M14 46 C36 70 74 72 110 72 C146 72 184 70 206 46 C204 80 160 88 110 88 C60 88 16 80 14 46 Z" fill="#A5622F" />
      </g>
    ),
  },
  {
    name: "Beanie",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M52 74 C50 24 78 4 110 4 C142 4 170 24 168 74 Z" fill="#3B6FE0" />
        <path d="M88 8 C80 30 78 50 78 72 M132 8 C140 30 142 50 142 72" fill="none" strokeWidth="4" />
        <path d="M46 62 Q110 46 174 62 V84 Q110 68 46 84 Z" fill="#fff" />
        <circle cx="110" cy="0" r="15" fill="#fff" />
      </g>
    ),
  },
  {
    name: "Chef hat",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M66 50 C32 44 36 0 70 4 C80 -26 140 -26 150 4 C184 0 188 44 154 50 V76 Q110 64 66 76 Z" fill="#fff" />
        <path d="M66 54 Q110 42 154 54 M92 14 V32 M128 14 V32" fill="none" strokeWidth="4" />
      </g>
    ),
  },
  {
    name: "Party hat",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M74 62 L114 -28 L148 62 Q110 74 74 62 Z" fill="#FF6FB1" />
        <path d="M88 32 L134 24 M98 8 L125 1 M80 52 L143 46" stroke="#fff" strokeWidth="7" fill="none" />
        <path d="M74 62 L114 -28 L148 62 Q110 74 74 62 Z" fill="none" />
        <circle cx="114" cy="-30" r="12" fill="#FFE04A" />
      </g>
    ),
  },
  {
    name: "Traffic cone",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M78 56 L100 -24 Q110 -30 120 -24 L142 56 Z" fill="#FF7A1A" />
        <path d="M90 14 Q110 20 130 14 L136 36 Q110 44 84 36 Z" fill="#fff" />
        <path d="M56 54 Q110 66 164 54 L168 72 Q110 86 52 72 Z" fill="#FF7A1A" />
      </g>
    ),
  },
  {
    name: "Cooking pot",
    bare: true,
    draw: (
      <g {...line}>
        <path d="M48 34 H14 Q6 34 6 42 Q6 50 14 50 H48 Z" fill="#6E7A8A" />
        <path d="M50 20 Q110 8 170 20 L166 70 Q110 84 54 70 Z" fill="#AEBBCB" />
        <path d="M44 62 Q110 78 176 62 V80 Q110 96 44 80 Z" fill="#8492A3" />
        <path d="M152 32 V54" stroke="#fff" strokeWidth="7" fill="none" />
      </g>
    ),
  },
];
const HANDS = [
  { name: "Nothing" },
  {
    name: "Diamond",
    draw: (
      <g transform="translate(212 66)" {...line}>
        <path d="M-30 -12 L-16 -30 H16 L30 -12 L0 26 Z" fill="#8FE3FF" />
        <path d="M-30 -12 H30 M-10 -12 L0 26 L10 -12 L0 -30 Z" fill="none" strokeWidth="3.5" />
      </g>
    ),
  },
  {
    name: "$TAT coin",
    draw: (
      <g transform="translate(213 64)" {...line}>
        <circle r="31" fill="#FFE04A" />
        <circle r="22" fill="#FFC02E" strokeWidth="3" />
        <path d="M-10 -9 H10 M0 -9 V12" fill="none" strokeWidth="7" />
      </g>
    ),
  },
  {
    name: "Fork",
    draw: (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M211 150 V52 M196 14 V38 Q196 52 211 52 Q226 52 226 38 V14 M211 14 V52" stroke={INK} strokeWidth="15" />
        <path d="M211 150 V52 M196 14 V38 Q196 52 211 52 Q226 52 226 38 V14 M211 14 V52" stroke="#E9E4F5" strokeWidth="6" />
      </g>
    ),
  },
  {
    name: "Balloon",
    draw: (
      <g transform="translate(211 96) scale(0.82) translate(-211 -96)" {...line}>
        <path d="M211 96 C204 66 220 52 212 24" fill="none" strokeWidth="4" />
        <path d="M212 24 L204 32 H220 Z" fill="#E5402F" />
        <path d="M212 24 C178 4 176 -52 212 -54 C248 -52 246 4 212 24 Z" fill="#E5402F" />
        <path d="M196 -34 Q199 -42 207 -44" fill="none" stroke="#fff" strokeWidth="5" />
      </g>
    ),
  },
  {
    name: "Ice cream",
    draw: (
      <g transform="translate(212 74)" {...line}>
        <path d="M-17 -10 L0 34 L17 -10 Z" fill="#E0A458" />
        <path d="M-10 6 L8 12 M-4 -8 L4 24" fill="none" strokeWidth="3" />
        <path d="M-23 -10 C-28 -46 28 -46 23 -10 Q14 -2 8 -10 Q0 0 -8 -10 Q-15 -2 -23 -10 Z" fill="#FFB0D0" />
      </g>
    ),
  },
];
const GROUNDS = [
  { name: "Mint", color: "#8FE0A8", light: "#A9EBBD" },
  { name: "Bubblegum", color: "#FF9FC6", light: "#FFB7D5" },
  { name: "Sky", color: "#8CCBFF", light: "#A9D8FF" },
  { name: "Sunset", color: "#FF9A5C", light: "#FFAF7C" },
  { name: "Lilac", color: "#C9B6FF", light: "#D8CAFF" },
  { name: "Butter", color: "#FFE58A", light: "#FFEEAF" },
  { name: "Night", color: "#4B2A6B", light: "#6A3F92", dark: true },
];

const PARTS = [
  { key: "skin", label: "Potato", list: SKINS },
  { key: "hat", label: "On top", list: HATS },
  { key: "eyes", label: "Eyes", list: EYES },
  { key: "mouth", label: "Mouth", list: MOUTHS },
  { key: "hand", label: "In hand", list: HANDS },
  { key: "ground", label: "Background", list: GROUNDS },
];
const COMBOS = PARTS.reduce((n, p) => n * p.list.length, 1);
const LINES = ["gm", "wen soup?", "still early. still dirty.", "i was here before the fries", "diamond hands, no hands", "it's not a phase", "certified potato", "buy high, fry low", "ready for war", "i brought a fork"];
const START = { skin: 0, hat: 3, eyes: 2, mouth: 1, hand: 1, ground: 0, text: "gm" };
const KEY = "iotato_mine_v1";
const MAX = 36;

const at = (list, name) => list.findIndex((x) => x.name === name);
const draft = () => ({
  skin: 0,
  hat: at(HATS, "Cooking pot"),
  eyes: at(EYES, Math.random() < 0.5 ? "Red army" : "Blue army"),
  mouth: at(MOUTHS, "Unimpressed"),
  hand: at(HANDS, "Fork"),
  ground: at(GROUNDS, "Night"),
  text: "ready for war",
});

const pick = (list) => Math.floor(Math.random() * list.length);
const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    const ok = v && PARTS.every((p) => Number.isInteger(v[p.key]) && p.list[v[p.key]]) && typeof v.text === "string";
    return ok ? { ...v, text: v.text.slice(0, MAX) } : null;
  } catch {
    return null;
  }
};

export function lookOf(m) {
  const [skin, hat, eyes, mouth] = [SKINS[m.skin], HATS[m.hat], EYES[m.eyes], MOUTHS[m.mouth]];
  return {
    skin: skin.skin,
    shade: skin.shade,
    cheek: skin.cheek,
    bare: hat.bare,
    flower: hat.flower,
    eyes: eyes.eyes,
    mouth: mouth.mouth,
    extra: <>{mouth.draw}{eyes.draw}{hat.draw}</>,
  };
}

export const SOLDIER = lookOf(draft());

/* ---------- the picture, 1080 x 1080 ---------- */
let pen = null;
function textWidth(text, size) {
  pen ||= document.createElement("canvas").getContext("2d");
  pen.font = `${size}px "Bowlby One", "Arial Black", sans-serif`;
  return pen.measureText(text).width;
}
function layout(text) {
  const t = text.trim();
  if (!t) return null;
  const size = t.length <= 12 ? 78 : t.length <= 22 ? 62 : 52;
  let lines = [t];
  if (textWidth(t, size) > 820) {
    const words = t.split(/\s+/);
    if (words.length > 1) {
      // the split where the longer line is shortest
      const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
      const wide = (c) => Math.max(...c.map((l) => textWidth(l, size)));
      lines = cuts.reduce((a, b) => (wide(b) < wide(a) ? b : a));
    }
  }
  const widest = Math.max(...lines.map((l) => textWidth(l, size)));
  const fit = Math.min(1, 860 / widest);
  const s = size * fit;
  const h = lines.length * s * 1.12 + 62;
  return { lines, size: s, w: widest * fit + 100, h, top: 264 - h };
}

function Picture({ m }) {
  const l = layout(m.text);
  const ground = GROUNDS[m.ground];
  const k = l ? 2.5 : 3.05;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">
      <rect width="1080" height="1080" fill={ground.color} />
      <circle cx="540" cy={l ? 650 : 560} r="410" fill={ground.light} />
      <path d="M0 958 C150 900 260 930 400 916 C560 900 660 930 800 912 C930 896 1010 920 1080 944 V1080 H0 Z" fill="#4A2416" />
      <g fill="#7A4527">
        <ellipse cx="120" cy="1010" rx="20" ry="12" /><ellipse cx="930" cy="1000" rx="24" ry="13" /><ellipse cx="800" cy="1048" rx="13" ry="8" /><ellipse cx="250" cy="1052" rx="12" ry="7" />
      </g>
      <g transform={`translate(${540 - 110 * k} ${976 - 238 * k}) scale(${k})`}>
        <Spud size={220} {...lookOf(m)} extra={<>{HANDS[m.hand].draw}{lookOf(m).extra}</>} />
      </g>
      {l && (
        <g>
          <rect x={540 - l.w / 2} y={l.top} width={l.w} height={l.h} rx="40" fill="#fff" stroke={INK} strokeWidth="13" />
          <path d={`M508 ${l.top + l.h - 1} L546 ${l.top + l.h + 38} L580 ${l.top + l.h - 1}`} fill="#fff" stroke={INK} strokeWidth="13" strokeLinejoin="round" />
          <path d={`M510 ${l.top + l.h - 14} H578 V${l.top + l.h + 1} H510 Z`} fill="#fff" />
        </g>
      )}
      <g data-words="" fontFamily="'Bowlby One', 'Arial Black', sans-serif" textAnchor="middle">
          {l?.lines.map((t, i) => (
            <text key={i} x="540" y={lineY(l, i)} fontSize={l.size} fill={INK}>{t}</text>
          ))}
          <text x="540" y="1048" fontSize="38" fill="#FFE9C7">iotato.xyz</text>
      </g>
    </svg>
  );
}
const lineY = (l, i) => l.top + 31 + l.size * (0.92 + i * 1.12);

/* The drawing goes through an image, the words are written on top,
   because fonts don't travel inside an SVG image. */
async function toPng(m, drawing) {
  await document.fonts.load('60px "Bowlby One"');
  const copy = drawing.cloneNode(true);
  copy.querySelector("[data-words]")?.remove();
  const svg = new XMLSerializer().serializeToString(copy);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 1080;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, 1080, 1080);
  g.textAlign = "center";
  const l = layout(m.text);
  g.fillStyle = INK;
  l?.lines.forEach((t, i) => {
    g.font = `${l.size}px "Bowlby One", "Arial Black", sans-serif`;
    g.fillText(t, 540, lineY(l, i));
  });
  g.font = '38px "Bowlby One", "Arial Black", sans-serif';
  g.fillStyle = "#FFE9C7";
  g.fillText("iotato.xyz", 540, 1048);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}

const postUrl = (m) => {
  const army = / army$/.test(EYES[m.eyes].name);
  const text = army ? "Reporting for duty in the Potato War 🥔\n\niotato.xyz @IOTATO_TAT" : "I grew my own potato on iotato.xyz 🥔\n\n@IOTATO_TAT";
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
};
const canShare = () => {
  try {
    return window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] });
  } catch {
    return false;
  }
};

export default function Maker({ onMade }) {
  const [m, setM] = useState(() => load() || START);
  const [rolling, setRolling] = useState(false);
  const [state, setState] = useState("idle");
  const [, fontsReady] = useState(false);
  const [base, setBase] = useState(GROUNDS[m.ground].color);
  const frame = useRef(null);
  const timer = useRef(0);
  const touched = useRef(false);
  const color = GROUNDS[m.ground].color;

  useEffect(() => {
    let gone = false;
    document.fonts.load('60px "Bowlby One"').then(() => !gone && fontsReady(true)).catch(() => {});
    return () => {
      gone = true;
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!touched.current || rolling) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(m));
    } catch {}
  }, [m, rolling]);

  // "Draw your own soldier" further up puts on the pot and the angry eyes
  useEffect(() => {
    const enlist = () => {
      clearTimeout(timer.current);
      setRolling(false);
      touched.current = true;
      setState("idle");
      setM(draft());
    };
    window.addEventListener("iotato:draft", enlist);
    return () => window.removeEventListener("iotato:draft", enlist);
  }, []);

  const change = (next) => {
    touched.current = true;
    setState("idle");
    setM((v) => ({ ...v, ...next }));
  };
  const squish = () => {
    if (calm()) return;
    frame.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.05, 0.93)", offset: 0.3 }, { transform: "scale(0.97, 1.04)", offset: 0.65 }, { transform: "scale(1)" }],
      { duration: 340, easing: "ease-out" }
    );
  };
  const turn = (p, by) => {
    change({ [p.key]: (m[p.key] + by + p.list.length) % p.list.length });
    squish();
  };

  // Like a slot machine: fast first, then slower, then it lands
  const surprise = () => {
    if (rolling) return;
    const roll = (keepGround) => ({
      ...Object.fromEntries(PARTS.map((p) => [p.key, pick(p.list)])),
      ...(keepGround ? { ground: m.ground } : {}),
      text: LINES[pick(LINES)],
    });
    if (calm()) return change(roll());
    setRolling(true);
    let n = 0;
    const go = () => {
      n += 1;
      const last = n >= 13;
      change(roll(!last));
      squish();
      if (last) {
        setRolling(false);
        burst(frame.current, ["#fff", "#ffc02e", "#3fa34d", "#e5402f"], 26);
      } else timer.current = setTimeout(go, 55 + n * n * 1.9);
    };
    go();
  };

  const save = async () => {
    setState("busy");
    try {
      const file = new File([await toPng(m, frame.current.querySelector("svg"))], "my-potato.png", { type: "image/png" });
      if (canShare()) {
        await navigator.share({ files: [file] });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      }
      setState("saved");
      burst(frame.current, ["#fff", "#ffc02e", "#3fa34d"], 22);
      onMade({ look: lookOf(m), stamp: Date.now() });
    } catch (e) {
      setState(e?.name === "AbortError" ? "idle" : "failed");
    }
  };

  return (
    <section className={GROUNDS[m.ground].dark ? "band maker is-night" : "band maker"} id="make" style={{ background: base }}>
      <Edge color={color} />
      {color !== base && <span key={color} className="wipe" style={{ background: color }} onAnimationEnd={() => setBase(color)} aria-hidden="true" />}
      <div className="wrap maker-grid">
        <div className="maker-head">
          <Wave>Grow your own potato</Wave>
          <p>{COMBOS.toLocaleString("en-US")} possible potatoes. Build yours, save the picture and use it wherever you like.</p>
        </div>
        <div className="polaroid-place">
          <div className="polaroid">
            <div className="polaroid-pic" ref={frame} role="img" aria-label={`Your potato: ${PARTS.map((p) => p.list[m[p.key]].name).join(", ")}`}>
              <Picture m={m} />
            </div>
          </div>
        </div>
        <div className="maker-panel">
          {PARTS.map((p) => (
            <div className="dial" key={p.key} role="group" aria-label={p.label}>
              <span className="dial-label">{p.label}</span>
              <button type="button" aria-label={`Previous: ${p.label}`} onClick={() => turn(p, -1)} disabled={rolling}><Arrow left /></button>
              <span className="dial-value" key={m[p.key]}>{p.list[m[p.key]].name}</span>
              <button type="button" aria-label={`Next: ${p.label}`} onClick={() => turn(p, 1)} disabled={rolling}><Arrow /></button>
            </div>
          ))}
          <label className="dial dial-text" htmlFor="maker-text">
            <span className="dial-label">Says</span>
            <input id="maker-text" type="text" maxLength={MAX} value={m.text} placeholder="nothing" autoComplete="off" onChange={(e) => change({ text: e.target.value })} disabled={rolling} />
          </label>
          <div className="actions">
            <button type="button" className="btn btn-dark" onClick={surprise} disabled={rolling}>Surprise me</button>
            <button type="button" className="btn btn-light" onClick={save} disabled={rolling || state === "busy"}>Save the picture</button>
          </div>
          <p className="maker-note" role="status">
            {state === "failed" ? (
              "Your browser didn't let me save it. A screenshot works too."
            ) : state === "saved" ? (
              <>Saved. It also fell into the pile at the end of this page. <a href={postUrl(m)} target="_blank" rel="noopener noreferrer">Post it on X</a> and attach the picture.</>
            ) : (
              "Free, no wallet needed. It stays on your device."
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

function Arrow({ left }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={left ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M8 5 L16 12 L8 19" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
