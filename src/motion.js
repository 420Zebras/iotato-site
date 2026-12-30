/* ============================================================
   One clock for everything that moves by script. A part only gets
   ticks while it is on screen, and nothing runs at all for people
   who asked their device for less motion.
   ============================================================ */
import { useEffect, useRef, useState } from "react";

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const subs = new Set();
let raf = 0;
let lastT = 0;
let lastY = 0;
let speed = 0; // smoothed scroll speed in pixels per frame, positive = down

function frame(t) {
  const dt = Math.min(48, t - lastT || 16.7);
  lastT = t;
  const y = window.scrollY;
  speed += (((y - lastY) / dt) * 16.7 - speed) * 0.22;
  if (Math.abs(speed) < 0.01) speed = 0;
  lastY = y;
  subs.forEach((fn) => fn({ t, k: dt / 16.7, speed, y }));
  raf = subs.size ? requestAnimationFrame(frame) : 0;
}
function subscribe(fn) {
  subs.add(fn);
  if (!raf) {
    lastY = window.scrollY;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }
  return () => subs.delete(fn);
}

/* fn runs on every frame while the element is on screen */
export function useFrame(ref, fn) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    if (calm() || !ref.current) return;
    let stop = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = subscribe((f) => latest.current(f));
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    }, { rootMargin: "80px" });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [ref]);
}

/* true from the moment the element was first seen */
export function useSeen(ref, threshold = 0.3) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    }, { threshold });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, threshold]);
  return seen;
}

/* A handful of soil and leaves flying off a point on the screen */
export function burst(el, colors = ["#7a4527", "#ffc02e", "#3fa34d"], count = 16) {
  if (!el?.animate || calm()) return;
  const r = el.getBoundingClientRect();
  const box = document.createElement("div");
  box.className = "burst";
  box.style.left = `${r.left + r.width / 2}px`;
  box.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(box);
  let last;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const a = -Math.PI * (0.08 + 0.84 * (i / (count - 1)));
    const far = Math.max(60, r.width * 0.5) + Math.random() * 90;
    const x = Math.cos(a) * far;
    const y = Math.sin(a) * far;
    bit.style.background = colors[i % colors.length];
    bit.style.borderRadius = i % 3 ? "45%" : "50% 0";
    box.appendChild(bit);
    last = bit.animate(
      [
        { transform: "translate(0, 0) scale(1)" },
        { transform: `translate(${x}px, ${y}px) rotate(${x * 3}deg) scale(1)`, offset: 0.45, easing: "ease-in" },
        { transform: `translate(${x * 1.3}px, ${y + 190}px) rotate(${x * 6}deg) scale(0.3)` },
      ],
      { duration: 850 + Math.random() * 250, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)", fill: "forwards" }
    );
  }
  setTimeout(() => box.remove(), 1200);
  return last;
}
