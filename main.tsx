import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/fraunces/latin-800-italic.css";
import "./style.css";

import { useEffect, useRef, useState } from "react";
import {
  Pencil,
  Play,
  Undo2,
  Share2,
  Copy,
  RotateCcw,
  Eye,
  House,
} from "lucide-react";
type Point = [number, number];
type Game = {
  id: string;
  lines: Point[][];
  active?: boolean;
  next?: string;
  token?: string;
};
const colors = ["#7242ed", "#f35058", "#1284db", "#0b9266", "#e97808"];
function path(points: Point[]) {
  return "M" + points.map((p) => p.join(",")).join(" L");
}
function url(id: string, token?: string) {
  return location.origin + "/?id=" + id + (token ? "#" + token : "");
}
const illustration = [
  [
    "#ffab76",
    "M412 104 C490 88 522 197 461 228 C378 268 323 174 365 128 C384 106 407 105 431 105",
  ],
  [
    "#b3b2ff",
    "M-40 421 Q60 388 112 333 L169 361 L217 334 L298 390 L350 376 Q438 348 484 311 L511 327 L555 304 L655 358",
  ],
  [
    "#ffda73",
    "M-10 208 C89 256 185 209 163 177 C144 149 88 217 174 235 Q208 244 250 235",
  ],
  [
    "#83e6cb",
    "M-16 474 Q28 445 111 451 T316 443 Q407 426 500 447 T654 422 Q467 456 503 466 Q541 479 414 481 T178 500 Q89 489 38 506 Q369 496 347 526 Q326 541 214 543",
  ],
  [
    "#fffdf2",
    "M71 380 Q143 349 221 304 C246 288 238 292 216 285 Q120 253 76 126 Q103 158 144 173 Q107 134 99 91 Q129 119 168 137 Q149 112 146 72 Q167 110 225 138 Q295 171 314 258 C364 215 389 251 422 246 Q449 240 468 209 Q484 183 505 195 L566 210 L507 209 C491 209 501 249 451 282 Q400 314 320 310 Q289 324 261 320 L110 405 L236 323 Q192 329 71 380",
  ],
];
function Artwork() {
  const [run, restart] = useState(0);
  return (
    <aside>
      <svg
        viewBox="0 0 600 600"
        role="img"
        aria-label="Five lines form a bird flying over mountains at sunset"
      >
        <g key={run} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {illustration.map(([color, d], i) => (
            <path
              className="reveal"
              key={color}
              d={d}
              pathLength="1"
              stroke={color}
              strokeWidth={i === 4 ? 6 : 4.5}
              style={{ animationDelay: i * 0.65 + "s" }}
            />
          ))}
        </g>
      </svg>
      <footer>
        <div className="swatches">
          {illustration.map(([color]) => (
            <i key={color} style={{ background: color }} />
          ))}
          <span>5 lines</span>
        </div>
        <button className="again" onClick={() => restart(run + 1)}>
          <RotateCcw />
          Replay
        </button>
      </footer>
    </aside>
  );
}
function Margins() {
  return (
    <div aria-hidden="true" className="margins">
      <svg
        className="plane"
        viewBox="0 0 220 100"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          stroke="#2540ce"
          strokeDasharray="5 7"
          d="M6 74C72 90 98 32 69 33S62 104 146 56"
        />
        <path
          stroke="#2540ce"
          d="M129 37L209 9L178 78L161 53L198 19L151 45Z M151 45L151 70L164 58"
        />
      </svg>
      <svg
        className="flower"
        viewBox="0 0 145 135"
        fill="none"
        stroke="#ef684c"
        strokeWidth="3.5"
        strokeLinecap="round"
      >
        <path d="M71 71C14 48 44 14 71 56C48 -3 107 6 83 57C120 5 146 48 92 65C157 58 141 106 89 79C139 127 89 139 79 86C82 146 31 125 64 83C17 123 -2 81 56 75C3 84 6 43 71 71Z" />
      </svg>
      <svg
        className="orbit"
        viewBox="0 0 158 108"
        fill="none"
        stroke="#078568"
        strokeWidth="3.3"
        strokeLinecap="round"
      >
        <path d="M56 40C75 6 121 33 107 68S36 91 56 40ZM51 52C-31 104 100 65 132 31Q146 13 106 28M18 24L38 23M28 12L27 35M128 74L140 77M135 69L132 83" />
      </svg>
    </div>
  );
}
export default function Page() {
  const [game, setGame] = useState<Game>();
  const [draft, setDraft] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [replay, play] = useState(0);
  const submission = useRef("");
  const pointer = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const lines = game?.lines ?? [];
  const count = lines.length;
  const done = count === 5;
  const drawing = game?.active && !done;
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) {
      setLoading(false);
      return;
    }
    // Opening another turn for this drawing changes only the URL fragment.
    const reopen = () => location.reload();
    window.addEventListener("hashchange", reopen);
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const res = await fetch("/api/game?id=" + encodeURIComponent(id!), {
          headers: { "x-turn": location.hash.slice(1) },
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!alive) return;
        if (data.active) data.token = location.hash.slice(1);
        if (!location.hash && history.state?.count === data.lines.length) {
          data.next = history.state.next;
        }
        setGame(data);
        if (!data.active && data.lines.length < 5)
          timer = setTimeout(read, 5000);
      } catch {
        if (alive)
          notify("Couldn’t open this doodle. Check the link and refresh.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    read();
    return () => {
      window.removeEventListener("hashchange", reopen);
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  async function submit(sample = false) {
    if (busy || pointer.current !== null) return;
    setBusy(true);
    notify("");
    try {
      if (!game) {
        const res = await fetch("/api/game" + (sample ? "?sample" : ""), {
          method: "POST",
        });
        if (!res.ok) throw Error();
        const created = await res.json();
        location.assign(url(created.id, created.token));
        return;
      }
      const endpoint = "/api/game?id=" + game.id;
      submission.current ||= crypto.randomUUID();
      const headers = {
        "Content-Type": "application/json",
        "x-turn": game.token!,
        "x-submission": submission.current,
      };
      async function saveStroke() {
        for (let attempt = 0; attempt < 3; attempt++) {
          if (attempt)
            await new Promise((resolve) => setTimeout(resolve, attempt * 450));
          const res = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify(draft),
          }).catch(() => null);
          if (!res || res.status === 409 || res.status >= 500) continue;
          if (!res.ok) throw Error();
          const result = await res.json();
          if (result.lines.length > count) return result;
        }
        throw Error();
      }
      const data = await saveStroke();
      if (data.active === false) {
        notify("Someone else finished this turn first.");
        setGame(data);
        setDraft([]);
        window.setTimeout(() => location.replace(url(data.id)), 1800);
        return;
      }
      history.replaceState(
        { next: data.next, count: data.lines.length },
        "",
        url(data.id),
      );
      setGame(data);
      setDraft([]);
    } catch {
      notify("Couldn’t save. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function share(link: string, copy = false) {
    try {
      if (!copy && navigator.share) {
        await navigator.share({ url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      notify("Link copied!");
    } catch (error) {
      if ((error as Error).name !== "AbortError")
        window.prompt("Copy this link", link);
    }
  }
  function point(e: React.PointerEvent<SVGSVGElement>): Point {
    const box = e.currentTarget.getBoundingClientRect();
    const scale = (v: number) =>
      Math.max(0, Math.min(1000, Math.round((v / box.width) * 1000)));
    return [scale(e.clientX - box.left), scale(e.clientY - box.top)];
  }
  if (loading) return <main>Opening doodle…</main>;
  if (!game)
    return (
      <main className="landing">
        <Margins />
        <section className="home">
          <header>
            <svg viewBox="0 0 90 42" width="78" aria-hidden="true">
              {colors.map((c, i) => (
                <path
                  key={c}
                  stroke={c}
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  d={`M${4 + 15 * i} 35 q19 -40 23 -27 t-12 18`}
                />
              ))}
            </svg>{" "}
            A drawing relay
          </header>
          <h1>
            Lakeer
            <svg aria-hidden="true" viewBox="0 0 390 36">
              <path
                d="M5 29Q151 -1 380 11Q205 11 85 32"
                fill="none"
                stroke="#ee674c"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </h1>
          <p>
            Draw one line. Pass it to a friend.
            <br />
            After five turns, watch it all come together.
          </p>
          <div className="start">
            <button disabled={busy} onClick={() => submit()}>
              <Pencil />
              Start a doodle
            </button>
            <button
              className="white"
              disabled={busy}
              onClick={() => submit(true)}
            >
              <Play />
              Try a sample
            </button>
          </div>
          <small role="status">{message}</small>
        </section>
        <Artwork />
      </main>
    );
  const watch = url(game.id);
  return (
    <main>
      <Margins />
      <section className="board">
        <a href="/" aria-label="Home">
          <House />
          Lakeer
        </a>
        <h2>
          {done
            ? "You made this!"
            : drawing
              ? "Your turn"
              : game.next
                ? "Pass it on!"
                : "Doodle in progress"}
        </h2>
        <p>
          {done
            ? "Five lines, one doodle."
            : drawing
              ? "Draw one continuous line."
              : game.next
                ? "Send the next turn to a friend."
                : "Watch the drawing grow here."}
        </p>
        <div className="row">
          <strong>
            {drawing ? "Turn " + (count + 1) + " of 5" : count + " of 5 lines"}
          </strong>
          {colors.map((c, i) => (
            <i
              key={c}
              style={{
                background: i < count || (drawing && i === count) ? c : "white",
                outline: drawing && i === count ? "2px solid" : "none",
              }}
            />
          ))}
        </div>
        <svg
          className={drawing ? "canvas draw" : "canvas"}
          viewBox="0 0 1000 1000"
          aria-label="Drawing canvas"
          onPointerDown={(e) => {
            if (
              !drawing ||
              busy ||
              draft.length ||
              !e.isPrimary ||
              e.button !== 0
            )
              return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = e.pointerId;
            submission.current = "";
            setDraft([point(e)]);
          }}
          onPointerMove={(e) => {
            if (pointer.current !== e.pointerId) return;
            const p = point(e);
            setDraft((old) => (old.length < 3500 ? [...old, p] : old));
          }}
          onPointerCancel={() => {
            pointer.current = null;
            setDraft([]);
          }}
          onPointerUp={(e) => {
            if (pointer.current !== e.pointerId) return;
            pointer.current = null;
            const p = point(e);
            setDraft((old) => (old.length < 3500 ? [...old, p] : old));
          }}
        >
          <g
            key={replay}
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {lines.map((line, i) => (
              <path
                key={i}
                d={path(line)}
                stroke={colors[i]}
                pathLength="1"
                className={done ? "reveal" : ""}
                style={{ animationDelay: i * 0.8 + "s" }}
              />
            ))}
            {draft.length > 0 && (
              <path stroke={colors[count]} d={path(draft)} />
            )}
          </g>
        </svg>
        {drawing ? (
          <div className="actions">
            <button
              className="white"
              disabled={busy || !draft.length}
              onClick={() => setDraft([])}
            >
              <Undo2 />
              Undo
            </button>
            <button
              disabled={busy || draft.length < 2}
              onClick={() => submit()}
            >
              {busy ? "Saving…" : "Finish turn"}
            </button>
          </div>
        ) : done ? (
          <>
            <button onClick={() => share(watch)}>
              <Share2 />
              Share finished doodle
            </button>
            <button className="white" onClick={() => play(replay + 1)}>
              <RotateCcw />
              Replay
            </button>
          </>
        ) : game.next ? (
          <>
            <button onClick={() => share(url(game.id, game.next))}>
              <Share2 />
              Share next turn
            </button>
            <button
              className="white"
              onClick={() => share(url(game.id, game.next), true)}
            >
              <Copy />
              Copy link
            </button>
            <a href={watch}>
              <Eye />
              Watch progress
            </a>
          </>
        ) : (
          <button onClick={() => share(watch, true)}>
            <Copy />
            Copy watch link
          </button>
        )}
        <small role="status">{message}</small>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
