/** Composes one wide thumbnail per program from its own exercises. */
import { Resvg } from "@resvg/resvg-js";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { programs } from "../../content/programs";
import { poseAt, render } from "./rig";
import { poses } from "./poses";
mkdirSync("public/media/programs", { recursive: true });
const W = 1200, H = 600, P = 400;
for (const p of programs) {
  const seen = new Set<string>(), pick: string[] = [];
  for (const d of p.days) for (const w of d.work) { const s = w.split(" ")[0]; if (!seen.has(s) && pick.length < 3) { pick.push(s); seen.add(s); break; } }
  for (const w of p.days.flatMap((d) => d.work)) { const s = w.split(" ")[0]; if (pick.length < 3 && !seen.has(s)) { pick.push(s); seen.add(s); } }
  const panels = pick.map((slug, i) => {
    const spec = { ...poses[slug] }, c = spec.camera ?? [480, 360, 1];
    spec.camera = [c[0], 380, 0.96];
    const at = spec.seq ? spec.seq[0][1] + spec.seq[0][2] : spec.cycle!.seconds * 0.28;
    const png = new Resvg(render(spec, poseAt(spec, at)), { fitTo: { mode: "height", value: H } }).render().asPng();
    return `<svg x="${i * P}" y="0" width="${P}" height="${H}"><image x="${(P - 800) / 2}" y="0" width="800" height="${H}" href="data:image/png;base64,${Buffer.from(png).toString("base64")}"/></svg>`;
  }).join("");
  const png = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#171917"/>${panels}</svg>`).render().asPng();
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "-", "-quality", "82", `public/media/programs/${p.slug}.webp`], { input: png });
  if (r.status) throw new Error(r.stderr.toString());
}
