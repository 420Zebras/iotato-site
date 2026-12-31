import React, { useEffect, useRef, useState } from "react";
import Spud from "./Spud.jsx";
import { CREW } from "./Dig.jsx";
import { SOLDIER } from "./Maker.jsx";
import { Edge, Wave } from "./Fun.jsx";
import { useNet, SNAPSHOT_DATE } from "./live.js";

/* ============================================================
   ASK A POTATO
   Every question gets answered by one of the potatoes. Keep the
   answers short and true, and check the facts before changing them.
   ============================================================ */
const look = (id) => CREW.find((c) => c.id === id)?.look || {};
const ext = { target: "_blank", rel: "noopener noreferrer" };

const QUESTIONS = [
  {
    q: "What is IOTA?",
    who: "Grandpa",
    look: look("grandpa"),
    a: "a public record book. people write down who owns what, or that a document exists, and nobody can quietly change it later. back in my day we had a coordinator. now about 60 validators check every entry.",
  },
  {
    q: "Who really uses it?",
    who: "Daisy",
    look: look("daisy"),
    a: "a coffee trade from Nairobi. certificates by Turing Certs. signatures at Argentina's transplant authority. some of it is live, some is still a pilot. the films tell you which is which.",
    link: { href: "#videos", text: "Show me the films" },
  },
  {
    q: "Is it fast?",
    who: "Shades",
    look: look("shades"),
    a: "about a second. the coffee document from our long film was in after 1.08 seconds. i have blinked slower than that.",
    link: { href: "https://explorer.iota.org/txblock/3QK9fFpD8jZd2PLRXkTT2BiAnEd6eWCocY14FGGEjokm?network=mainnet", text: "Look the entry up", out: true },
  },
  {
    q: "What does it cost?",
    who: "Tiny",
    look: look("tiny"),
    a: "sending something usually costs a few thousandths of an IOTA. so keep a little IOTA in your wallet. i have none. i am a baby.",
  },
  {
    q: "When can I play Potato War?",
    who: "Private Potato",
    look: SOLDIER,
    a: "when it's done. it isn't yet. you will hear it on X first, and there's an airdrop coming too. if somebody sends you a link before that, it's not from us.",
    link: { href: "#war", text: "What we know so far" },
  },
  {
    q: "What is $TAT for?",
    who: "Sweetie",
    look: look("sweetie"),
    a: "mostly fun. it's a meme coin with a potato on it, one billion were made in May 2026. later you will need a few to play Potato War. it pays nothing, and it's nice to look at. like me.",
  },
  {
    q: "Will it make me rich?",
    who: "Chip",
    look: look("chip"),
    a: "nobody knows, and whoever says yes wants to sell you something. most meme coins lose value. your fries money stays in the fries jar.",
  },
  {
    q: "I still have the old $TAT",
    who: "IOTATO",
    look: {},
    a: "that was my first life, on IOTA EVM. that network shuts down on January 31, 2027, and the old coins can't move over by themselves. if you still have IOTA there, get it out before that.",
    link: { href: "https://blog.iota.org/iota-evm-sunset/", text: "Official guide", out: true },
  },
];

const fmt = (n) => Math.floor(n).toLocaleString("en-US");

/* The counters keep running between two readings, at the speed just measured */
function Ticker() {
  const [ref, net] = useNet();
  const page = useRef(null);
  const entries = useRef(null);
  useEffect(() => {
    if (!net.live) return;
    const draw = () => {
      const s = Math.max(0, (Date.now() - net.at) / 1000);
      if (page.current) page.current.textContent = fmt(net.page + s * net.pagesPerSec);
      if (entries.current) entries.current.textContent = fmt(net.entries + s * net.entriesPerSec);
    };
    draw();
    const t = setInterval(draw, 200);
    return () => clearInterval(t);
  }, [net]);
  return (
    <div className="ticker" ref={ref}>
      <h3>{net.live ? "IOTA, while you read this" : `IOTA on ${SNAPSHOT_DATE}`}</h3>
      <dl>
        <div>
          <dt>Page the book is on</dt>
          <dd ref={page}>{fmt(net.page)}</dd>
        </div>
        <div>
          <dt>Entries since the start</dt>
          <dd ref={entries}>{fmt(net.entries)}</dd>
        </div>
        <div>
          <dt>New entries per second</dt>
          <dd>{fmt(net.entriesPerSec)}</dd>
        </div>
      </dl>
      <p className="small">
        A page is what IOTA calls a checkpoint. {net.live ? "Read from the network just now, the counters run on at that speed. " : ""}
        <a href="/tracker">More in the tracker</a>
      </p>
    </div>
  );
}

export default function Ask() {
  const [at, setAt] = useState(0);
  const now = QUESTIONS[at];
  return (
    <section className="band band-sky" id="ask">
      <Edge color="var(--sky)" />
      <div className="wrap">
        <Wave>Ask a potato</Wave>
        <div className="ask">
          <div className="ask-list" role="group" aria-label="Questions">
            {QUESTIONS.map((x, i) => (
              <button key={x.q} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{x.q}</button>
            ))}
          </div>
          <div className="ask-stage">
            <div className="ask-bubble" role="status" key={`a${at}`}>
              <p>{now.a}</p>
              {now.link && <a href={now.link.href} {...(now.link.out ? ext : {})}>{now.link.text}</a>}
            </div>
            <div className="ask-who" key={`w${at}`}>
              <Spud size="100%" {...now.look} />
            </div>
            <p className="ask-name">{now.who}</p>
          </div>
        </div>
        <Ticker />
      </div>
    </section>
  );
}
