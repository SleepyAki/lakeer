import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "./style.css";
import pencil from "./pencil.svg";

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
function Decorations() {
  return (
    <svg className="art" viewBox="0 0 1000 700" aria-hidden="true">
      <g
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path stroke="#fa5b72" d="M84 188Q135 131 136 183T172 173T203 156" />
        <path
          stroke="#7851ed"
          d="M806 495C896 398 927 526 877 520S914 402 951 471"
        />
        <path stroke="#2595ec" d="M110 477Q149 413 159 476T183 499T223 475" />
        <path
          stroke="#231f32"
          fill="#ffd539"
          d="M827 129L858 161L902 149L882 190L904 228L860 222L834 256L827 215L783 200L824 179Z"
        />
        <path stroke="#231f32" d="M846 183l2 8m17-12 2 8m-18 15q13 10 21-4" />
        <path
          stroke="#231f32"
          fill="#ff98be"
          d="M170 359C57 319 139 263 165 307C193 252 245 307 170 359Z"
        />
        <path
          stroke="#231f32"
          d="M766 354l22 1m-11-12v24M281 567l24 1m-11-12v24M235 207l18-1m-9-10v21"
        />
      </g>
    </svg>
  );
}
export default function Page() {
  const [game, setGame] = useState<Game>();
  const [draft, setDraft] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [replay, play] = useState(0);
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
      const res = await fetch(
        "/api/game" + (game ? "?id=" + game.id : sample ? "?sample" : ""),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-turn": location.hash.slice(1),
          },
          body: JSON.stringify(draft),
        },
      );
      if (res.status === 409) {
        location.reload();
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!game) {
        location.assign(url(data.id, data.token));
        return;
      }
      if (data.active === false) {
        location.reload();
        return;
      }
      history.replaceState({next:data.next, count:data.lines.length}, "", url(data.id));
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
      <main>
        <Decorations />
        <section className="home">
          <img src={pencil} alt="" />
          <h1>
            <svg
              viewBox="0 0 435 142"
              role="img"
              aria-label="Lakeer"
              fill="none"
              stroke="#7143ec"
              strokeWidth="19"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M41 16Q26 74 22 112L84 106M154 56C105 17 71 122 116 111Q138 106 153 59L149 112M196 14L181 112M233 50L186 84Q201 77 224 114M252 87C343 73 275 14 251 70C236 110 265 127 297 102M317 86C407 73 347 15 318 68C295 111 334 126 361 103M392 52L383 114Q393 53 425 54" />
              <path
                stroke="#ffac24"
                strokeWidth="6"
                d="M80 134Q228 118 358 134"
              />
            </svg>
          </h1>
          <p>
            Five friends. One line each.
            <br />
            See what you make together.
          </p>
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
          <small role="status">{message}</small>
        </section>
      </main>
    );
  const watch = url(game.id);
  return (
    <main>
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
              Finish turn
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

