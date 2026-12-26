/** Contact sheet of start / middle / end positions, for reviewing poses. */
import { Resvg } from "@resvg/resvg-js";
import { writeFileSync } from "node:fs";
import { duration, poseAt, render } from "./rig";
import { poses } from "./poses";
const [out, from = "0", count = "15"] = process.argv.slice(2);
const list = Object.entries(poses).slice(+from, +from + +count);
const W = 300, H = 225, cols = 6;
let body = "";
list.forEach(([slug, spec], i) => {
  const s = spec.seq, times = s ? [0, s[0][1] + s[0][2]] : [0, duration(spec) * 0.3];
  times.forEach((t, k) => {
    const x = ((i * 2 + k) % cols) * W, y = Math.floor((i * 2 + k) / cols) * H;
    const png = new Resvg(render(spec, poseAt(spec, t)), { fitTo: { mode: "width", value: W } }).render().asPng();
    body += `<image x="${x}" y="${y}" width="${W}" height="${H}" href="data:image/png;base64,${Buffer.from(png).toString("base64")}"/>`;
    if (!k) body += `<text x="${x + 8}" y="${y + 18}" fill="#fff" font-size="14" font-family="sans-serif">${slug}</text>`;
  });
});
const rows = Math.ceil((list.length * 2) / cols);
writeFileSync(out, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * cols}" height="${rows * H}">${body}</svg>`, { font: { loadSystemFonts: true } }).render().asPng());
