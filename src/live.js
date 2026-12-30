/* ============================================================
   Live numbers, read straight from IOTA through /api/iota.
   If that doesn't answer, the page shows the last numbers we
   wrote down (SNAPSHOT) together with their date.
   ============================================================ */
import { useEffect, useRef, useState } from "react";

// The two objects in the TokenLabs launchpad that belong to $TAT
const TAT_STATE = "0x5b0324e8e4e2c3b373fcc04d23603eecf632cf30810a865127ee1954e8210561";
const TAT_POOL = "0x074c8eda7e358993409fa1dad87c44fcc131264f991aee0dc5258dc90f5b0cb9";
// Target of the launch curve $TAT uses, fixed when it was launched
export const TARGET_IOTA = 24998.5;

const SNAPSHOT = {
  field: { iota: 8751, dug: 308610635, done: false, live: false },
  trades: [
    { at: 1798664775307, buy: true, iota: 188, tat: 4597278 },
    { at: 1798664725505, buy: true, iota: 500, tat: 12424579 },
    { at: 1798664510806, buy: true, iota: 999, tat: 25812914 },
    { at: 1797894210750, buy: true, iota: 3362, tat: 100024295 },
  ],
  net: { page: 237022953, entries: 1172098269, pagesPerSec: 4.97, entriesPerSec: 39, at: Date.UTC(2026, 11, 30, 21, 32, 17), live: false },
};
export const SNAPSHOT_DATE = "December 30, 2026";

async function rpc(method, params) {
  const r = await fetch("/api/iota?network=mainnet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  if (j.error || j.result == null) throw new Error("no result");
  return j.result;
}

async function readField() {
  const [state, pool] = await Promise.all([
    rpc("iota_getObject", [TAT_STATE, { showContent: true }]),
    rpc("iota_getObject", [TAT_POOL, { showContent: true }]),
  ]);
  const s = state.data.content.fields.value.fields;
  const left = Number(pool.data.content.fields.value) / 1e9;
  const field = {
    iota: Number(s.iota_accumulated) / 1e9,
    dug: Number(s.curve_supply) / 1e9 - left,
    done: Boolean(s.has_launched || s.ready_to_graduate),
    live: true,
  };
  if (!Number.isFinite(field.iota) || !Number.isFinite(field.dug)) throw new Error("unexpected data");
  return field;
}

const readPage = (c) => ({ page: Number(c.sequenceNumber), entries: Number(c.networkTotalTransactions), at: Number(c.timestampMs) });

async function readNet() {
  const now = readPage((await rpc("iota_getCheckpoints", [null, 1, true])).data[0]);
  const before = readPage(await rpc("iota_getCheckpoint", [String(now.page - 300)]));
  const secs = (now.at - before.at) / 1000;
  if (!(secs > 0)) throw new Error("unexpected data");
  return { ...now, pagesPerSec: 300 / secs, entriesPerSec: (now.entries - before.entries) / secs, live: true };
}

/* The launchpad reports every swap. We keep the ones that are $TAT. */
const SWAPS = "0x89c445e60dd5f4fd7586c400c8b37c339851efa847634a042ef7b4de376efa22::events::SwapEvent";
const TAT_TYPE = "3493d6a80b40178d896ff5780f07ed46c940e0b3a64479839ad20cc6a1718af3::tat::TAT";
async function readTrades() {
  const list = (await rpc("iotax_queryEvents", [{ MoveEventType: SWAPS }, null, 50, true])).data
    .filter((e) => e.parsedJson?.token_type?.name === TAT_TYPE)
    .slice(0, 8)
    .map(({ parsedJson: j, timestampMs }) => {
      const [i, o] = [Number(j.amount_in) / 1e9, Number(j.amount_out) / 1e9];
      return { at: Number(timestampMs), buy: j.is_buy, iota: j.is_buy ? i : o, tat: j.is_buy ? o : i };
    });
  if (!list.length || list.some((t) => !Number.isFinite(t.iota + t.tat + t.at))) throw new Error("no trades");
  return list;
}

/* Runs `read` once the element is on screen, then again every `every` ms
   while it stays there and the tab is in front. */
function useOnScreen(read, start, every) {
  const ref = useRef(null);
  const [value, setValue] = useState(start);
  useEffect(() => {
    let gone = false;
    let seen = false;
    let last = 0;
    const go = () => {
      if (!seen || document.hidden || Date.now() - last < every) return;
      last = Date.now();
      read().then((v) => !gone && setValue(v)).catch(() => {});
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      go();
    }, { rootMargin: "300px" });
    if (ref.current) io.observe(ref.current);
    const t = setInterval(go, 5000);
    return () => {
      gone = true;
      io.disconnect();
      clearInterval(t);
    };
  }, [read, every]);
  return [ref, value];
}

export const useField = () => useOnScreen(readField, SNAPSHOT.field, 120000);
export const useNet = () => useOnScreen(readNet, SNAPSHOT.net, 60000);
export const useTrades = () => useOnScreen(readTrades, SNAPSHOT.trades, 120000);
