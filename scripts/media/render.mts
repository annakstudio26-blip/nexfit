/**
 * Renders every exercise demonstration to public/media/exercises:
 *   <slug>.mp4 / <slug>.webm   looping demonstration (one seamless repetition)
 *   <slug>.webp                thumbnail and video poster
 *   <slug>-start.webp / -end.webp   start and finish positions
 * Usage: npm run media [-- slug ...]   (needs ffmpeg on PATH)
 */
import { Resvg } from "@resvg/resvg-js";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { duration, poseAt, render, type Pose } from "./rig";
import { poses } from "./poses";

const FPS = 30, W = 800, H = 600, dir = "public/media/exercises";
mkdirSync(dir, { recursive: true });
const [shard, shards] = (process.env.SHARD ?? "0/1").split("/").map(Number);
const only = process.argv.slice(2);
const frame = (slug: string, pose: Pose) => new Resvg(render(poses[slug], pose), { fitTo: { mode: "width", value: W } }).render().pixels;

async function encode(frames: Buffer[], args: string[]) {
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", `${FPS}`, "-i", "-", ...args], { stdio: ["pipe", "inherit", "inherit"] });
  for (const f of frames) if (!ff.stdin.write(f)) await once(ff.stdin, "drain");
  ff.stdin.end();
  const [code] = await once(ff, "close");
  if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
}
const slugs = Object.keys(poses).filter((s, i) => (only.length ? only.includes(s) : i % shards === shard));
for (const slug of slugs) {
  const spec = poses[slug], total = duration(spec), count = Math.round(total * FPS);
  const frames = Array.from({ length: count }, (_, i) => frame(slug, poseAt(spec, (i / count) * total)));
  const at = spec.seq ? [0, spec.seq[0][1] + spec.seq[0][2]] : [0, total * 0.25];
  // the thumbnail shows the working position, where the target muscles are loaded
  const [a, b] = at.map((t) => frame(slug, poseAt(spec, t)));
  await encode([a], ["-frames:v", "1", "-quality", "82", `${dir}/${slug}-start.webp`]);
  await encode([b], ["-frames:v", "1", "-quality", "82", `${dir}/${slug}-end.webp`]);
  await encode([b], ["-frames:v", "1", "-quality", "82", `${dir}/${slug}.webp`]);
  await encode(frames, ["-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${dir}/${slug}.mp4`]);
  await encode(frames, ["-an", "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-deadline", "good", "-cpu-used", "4", "-row-mt", "1", `${dir}/${slug}.webm`]);
  console.log(slug, count);
}
