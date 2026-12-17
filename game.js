import { get, head, put, BlobPreconditionFailedError } from "@vercel/blob";
import { randomUUID } from "node:crypto";
const options = {
  access: "private",
  addRandomSuffix: false,
  contentType: "application/json",
};
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const id = req.query.id;
  if (!id && req.method === "POST") {
    const key = randomUUID(),
      token = randomUUID();
    const lines = req.query.sample !== undefined ? sample : [];
    const rounds = lines.length ? 5 : Number(req.query.rounds ?? 5);
    if (![5, 10, 15, 0].includes(rounds)) return res.status(400).end();
    const owner = rounds === 0 ? randomUUID() : undefined;
    await put(
      key + ".json",
      JSON.stringify({ token, lines, rounds, owner }),
      options,
    );
    return res.json({ id: key, token, lines, rounds, owner });
  }
  if (typeof id !== "string" || !/^[-0-9a-f]{36}$/.test(id))
    return res.status(400).end();
  // Read the storage revision before the body. Compressed HTTP responses can have weak ETags.
  const revision = req.method === "POST" ? await head(id + ".json") : null;
  const file = await get(id + ".json", {
    access: "private",
    useCache: false,
    headers: { "Accept-Encoding": "identity" },
  });
  if (!file || file.statusCode !== 200) return res.status(404).end();
  const {
    token,
    lines,
    receipt,
    rounds = 5,
    owner,
  } = await new Response(file.stream).json();
  const ended = !token;
  const state = { id, lines, rounds, ended };
  const save = async (record) => {
    try {
      await put(id + ".json", JSON.stringify(record), {
        ...options,
        allowOverwrite: true,
        ifMatch: revision.etag,
      });
      return true;
    } catch (err) {
      if (err instanceof BlobPreconditionFailedError) return false;
      throw err;
    }
  };
  if (req.method === "POST" && req.query.end !== undefined) {
    if (rounds !== 0 || !owner || owner !== req.headers["x-owner"])
      return res.status(403).end();
    if (!lines.length) return res.status(400).end();
    if (!ended && !(await save({ token: null, lines, rounds, owner })))
      return res.status(409).end();
    return res.json({ ...state, ended: true });
  }
  const active = !ended && req.headers["x-turn"] === token;
  // Recover the same handoff after a dropped response, only for its submitter.
  const attempt = req.headers["x-submission"];
  if (
    req.method === "POST" &&
    receipt &&
    attempt === receipt.attempt &&
    req.headers["x-turn"] === receipt.previous
  ) {
    return res.json({ ...state, next: token });
  }
  if (req.method === "GET" || !active) return res.json({ ...state, active });
  if (req.method !== "POST") return res.status(405).end();
  let stroke;
  try {
    stroke = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).end();
  }
  if (
    !Array.isArray(stroke) ||
    stroke.length < 2 ||
    stroke.length > 3500 ||
    stroke.some(
      (p) =>
        !Array.isArray(p) ||
        p.length !== 2 ||
        p.some((n) => !Number.isInteger(n) || n < 0 || n > 1000),
    )
  )
    return res.status(400).end();
  lines.push(stroke);
  const next = rounds === 0 || lines.length < rounds ? randomUUID() : null;
  const saved = await save({
    token: next,
    lines,
    rounds,
    owner,
    receipt: attempt ? { attempt, previous: token } : null,
  });
  if (!saved) return res.status(409).end();
  return res.json({ id, lines, next, rounds, ended: !next });
}
const sample = [
  [
    [205, 510],
    [187, 435],
    [170, 278],
    [329, 360],
    [420, 339],
    [522, 343],
    [620, 361],
    [785, 263],
    [765, 470],
    [773, 557],
    [738, 652],
    [648, 714],
    [490, 740],
    [337, 726],
    [239, 664],
    [205, 593],
    [205, 510],
  ],
  [
    [320, 499],
    [335, 470],
    [361, 462],
    [386, 470],
    [400, 495],
  ],
  [
    [566, 493],
    [580, 465],
    [605, 457],
    [630, 466],
    [641, 491],
  ],
  [
    [450, 550],
    [518, 550],
    [485, 583],
    [450, 550],
    [485, 583],
    [486, 610],
    [463, 634],
    [440, 635],
    [421, 621],
    [440, 635],
    [463, 634],
    [486, 610],
    [509, 634],
    [532, 635],
    [550, 617],
  ],
];
