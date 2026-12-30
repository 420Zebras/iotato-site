import React from "react";

/* The IOTATO character. One drawing for the whole site: hero, wandering
   mascot, sleeping potatoes, scoreboard. Flat colours, one outline weight. */

const INK = "#2B140C";
const SKIN = "#FFB81C";
const SHADE = "#F29A0E";
const LEAF = "#3FA34D";

function Limb({ d, w = 13, fill = SKIN }) {
  return (
    <>
      <path d={d} stroke={INK} strokeWidth={w + 9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={fill} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

const ARM_L = "M46 140 C30 135 16 122 9 104 M9 104 L-4 98 M9 104 L6 89 M9 104 L20 92";
const ARM_R = "M174 140 C190 135 204 122 211 104 M211 104 L224 98 M211 104 L214 89 M211 104 L200 92";

export default function Spud({
  size = 130,
  walkPhase = 0,
  running = false,
  moving = false,
  blink = 0,
  lookX = 0,
  lookY = 0,
  scared = false,
  asleep = false,
  arms = true,
  legs = true,
  skin = SKIN,
  shade = SHADE,
  cheek = "#FF6B4A",
  big = false, // oversized leaves, for potatoes that are still buried
  flower = false,
  fries = false,
  extra = null, // drawn on top of the face
  bare = false, // no leaves, for hats
  eyes = asleep ? "closed" : "open", // open, closed, none
  mouth = asleep ? "sleep" : scared ? "oh" : "smile", // smile, oh, sleep, flat, none
  className,
}) {
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * (running ? -7 : -3) : 0;
  const swing = moving ? Math.sin(walkPhase) * (running ? 20 : 8) : 0;
  const open = Math.max(0.08, 1 - blink * 0.92);
  const ex = lookX * 6;
  const ey = lookY * 5;

  const leg = (x, off) => {
    const a = moving ? Math.sin(walkPhase + off) * (running ? 34 : 15) : 0;
    return (
      <g transform={`translate(${x} 200) rotate(${a})`}>
        <Limb d="M0 0 L0 22 L9 24" w={12} fill={skin} />
      </g>
    );
  };

  return (
    <svg
      className={className}
      viewBox="0 0 220 240"
      width={size}
      height={typeof size === "number" ? size * (240 / 220) : undefined}
      style={{ overflow: "visible", display: "block" }}
      aria-hidden="true"
    >
      <g transform={`translate(0 ${bob}) rotate(${running ? 5 : 0} 110 200)`}>
        {legs && leg(88, Math.PI)}
        {legs && leg(130, 0)}
        {arms && (
          <>
            <g transform={`rotate(${-swing} 54 138)`}>
              <Limb d={ARM_L} w={11} fill={skin} />
            </g>
            <g transform={`rotate(${swing} 166 138)`}>
              <Limb d={ARM_R} w={11} fill={skin} />
            </g>
          </>
        )}

        {/* sprout */}
        {!bare && <g transform={big ? "translate(112 46) scale(1.9) translate(-112 -46)" : undefined}>
          <path d="M110 46 C107 32 110 22 118 15" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M118 16 C122 2 138 -3 150 3 C147 16 133 23 118 16 Z" fill={LEAF} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M113 24 C101 23 92 15 91 4 C103 3 113 11 113 24 Z" fill={LEAF} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          {flower && (
            <g transform="translate(116 4)">
              {[0, 72, 144, 216, 288].map((a) => (
                <path key={a} transform={`rotate(${a})`} d="M0 0 C-9 -5 -8 -15 0 -17 C8 -15 9 -5 0 0 Z" fill="#fff" stroke={INK} strokeWidth="3" />
              ))}
              <circle r="5" fill={SKIN} stroke={INK} strokeWidth="3" />
            </g>
          )}
        </g>}

        {fries && (
          <g fill="#FFD063" stroke={INK} strokeWidth="5" strokeLinejoin="round">
            <path d="M58 60 L74 56 L82 120 H62 Z" />
            <path d="M80 44 H97 V120 H80 Z" />
            <path d="M102 52 H119 V120 H102 Z" />
            <path d="M124 42 L141 44 L138 120 H122 Z" />
            <path d="M147 58 L163 63 L156 120 H140 Z" />
          </g>
        )}

        {/* body */}
        {fries ? (
          <path d="M44 88 Q110 112 176 88 L164 204 Q163 212 154 212 H66 Q57 212 56 204 Z" fill="#E5402F" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
        ) : (
          <>
            <path d="M110 40 C150 40 174 68 181 106 C189 154 172 212 110 212 C48 212 31 154 39 106 C46 68 70 40 110 40 Z" fill={skin} />
            <path d="M174 84 C196 146 178 212 110 212 C78 212 58 197 47 174 C92 202 170 184 174 84 Z" fill={shade} />
            <path d="M110 40 C150 40 174 68 181 106 C189 154 172 212 110 212 C48 212 31 154 39 106 C46 68 70 40 110 40 Z" fill="none" stroke={INK} strokeWidth="5.5" />
            <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55">
              <path d="M80 66 q4 3 8 0" />
              <path d="M136 182 q4 3 8 0" />
              <path d="M74 176 q3 2 6 0" />
              <path d="M126 58 q3 2 6 0" />
            </g>
          </>
        )}

        {/* cheeks */}
        <ellipse cx="62" cy="135" rx="11" ry="8" fill={fries ? "#FFB9A0" : cheek} />
        <ellipse cx="158" cy="135" rx="11" ry="8" fill={fries ? "#FFB9A0" : cheek} />

        {/* eyes */}
        {eyes === "none" ? null : eyes === "closed" ? (
          <g stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none">
            <path d="M72 112 q11 9 22 0" />
            <path d="M126 112 q11 9 22 0" />
          </g>
        ) : (
          <g transform={`translate(${ex} ${ey})`}>
            {[84, 136].map((cx) => (
              <g key={cx} transform={`translate(${cx} 110) scale(1 ${open})`}>
                <ellipse rx="14" ry="17" fill={INK} />
                <circle cx={-4 + lookX * 3} cy={-6 + lookY * 3} r="5.5" fill="#fff" />
                <circle cx={5 + lookX * 2} cy={6 + lookY * 2} r="2.6" fill="#fff" />
              </g>
            ))}
          </g>
        )}

        {/* mouth */}
        {mouth === "none" ? null : mouth === "flat" ? (
          <path d="M94 152 Q112 154 128 143" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
        ) : mouth === "sleep" ? (
          <path d="M104 142 q6 5 12 0" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
        ) : mouth === "oh" ? (
          <ellipse cx="110" cy="152" rx="9" ry="12" fill={INK} />
        ) : (
          <>
            <path d="M90 137 Q110 144 130 137 Q129 165 110 165 Q91 165 90 137 Z" fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M99 157 Q110 147 121 157 Q117 163 110 163 Q103 163 99 157 Z" fill="#FF6B4A" />
          </>
        )}
        {extra}
      </g>
    </svg>
  );
}
