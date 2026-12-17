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
    await put(key + ".json", JSON.stringify({ token, lines }), options);
    return res.json({ id: key, token, lines });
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
  const { token, lines, receipt } = await new Response(file.stream).json();
  const active = !!token && req.headers["x-turn"] === token && lines.length < 5;
  // Recover the same handoff after a dropped response, only for its submitter.
  const attempt = req.headers["x-submission"];
  if (
    req.method === "POST" &&
    receipt &&
    attempt === receipt.attempt &&
    req.headers["x-turn"] === receipt.previous
  ) {
    return res.json({ id, lines, next: token });
  }
  if (req.method === "GET" || !active) return res.json({ id, lines, active });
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
  const next = lines.length < 5 ? randomUUID() : null;
  // Replace the line history and current token together only if this turn is still open.
  try {
    await put(
      id + ".json",
      JSON.stringify({
        token: next,
        lines,
        receipt: attempt ? { attempt, previous: token } : null,
      }),
      {
        ...options,
        allowOverwrite: true,
        ifMatch: revision.etag,
      },
    );
  } catch (err) {
    if (err instanceof BlobPreconditionFailedError)
      return res.status(409).end();
    throw err;
  }
  return res.json({ id, lines, next });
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
