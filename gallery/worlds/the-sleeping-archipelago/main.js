// The Sleeping Archipelago. Arrows or W A S D walk, Shift runs, drag looks, Space rings or touches; tap to go, hold to tickle.
import { clamp, createStage } from "./engine/index.js";
import { PIER, TOWER } from "./city.js";
import { buildWorld, DIVE } from "./world.js";

const saved = document.getElementById("paint"), how = document.getElementById("how"), hint = document.getElementById("hint"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = await createStage({ width: 1280, height: 720, seed: "archipelago" });
const W = await buildWorld(stage, { quality: "auto", ...(saved && { prepared: JSON.parse(saved.textContent) }) }, (t) => { how.textContent = t < 0.25 ? "waking the whale" : t < 0.6 ? "leaning the houses" : t < 0.75 ? "turning the rain round" : "sewing the quilt"; });
saved?.remove();
const { space } = W, cam = space.camera, sea = W.sky.sea, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
document.getElementById("loading").remove(); Object.assign(stage.canvas.style, { display: "block", width: "min(100vw, 177.78vh)" }); document.body.append(stage.canvas);
let words = 0; const say = (t) => { hint.textContent = t; hint.style.opacity = 1; clearTimeout(words); words = setTimeout(() => { hint.style.opacity = 0; }, 9000); };

stage.world({
  state: { v: W.reset(), intro: calm ? 99 : 0, glide: null, said: "" },
  actions: { forward: ["KeyW", "ArrowUp"], back: ["KeyS", "ArrowDown"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], run: ["ShiftLeft", "ShiftRight"], act: ["Space", "Enter"] },
  step(g, input, dt) {
    const s = g.v, p = input.pointer, side = input.held("right") - input.held("left"), ahead = input.held("forward") - input.held("back");
    let touch = null, ring = false;
    if (p.pressed) { s.grab = { x: p.x, y: p.y, look: s.look, moved: false, held: 0 }; if (g.intro < 9) g.intro = Math.max(g.intro, 4); }
    if (s.grab) {
      const a = s.grab; a.held += dt; if (Math.hypot(p.x - a.x, p.y - a.y) > 12 && !a.tickle) a.moved = true;
      if (a.moved) s.look = a.look - (p.x - a.x) * 0.004;
      if (s.at === "quilt" && !a.moved && a.held > 0.3) { a.tickle = true; touch = space.pick(p.x, p.y); }
      if (!p.down) {
        if (!a.moved && !a.tickle && g.intro > 9) { const at = space.pick(a.x, a.y), on = space.find(a.x, a.y), tower = on?.place.name === "whale" && on.far > W.room(s, s.look) + 1 && on.at[1] > W.whaleTop + 0.4 && Math.hypot(on.at[0] - TOWER[0], on.at[2] - TOWER[1]) < 2.8; if (s.at === "whale" && !s.dive && tower && Math.hypot(s.x - TOWER[0], s.z - TOWER[1]) < 14) ring = true; else {
          // Another shore was tapped: go to the planks. Sky or a far edge: a few steps that way.
          const hit = on?.place, w = s.stop && W.ways[s.stop], isle = hit && s.stop && !["whale", "sea"].includes(hit.name);
          if (s.at === "whale" && isle && !s.dive) s.goal = [PIER[0], 0, PIER[1] - 0.2];
          else if (s.at === s.stop && hit?.name === "whale") s.goal = [w.start[0], 0, w.start[2] + 0.3];
          else { const turn = s.look + (a.x - 640) / 900; s.goal = at ?? [s.x + Math.sin(turn) * 4, 0, s.z - Math.cos(turn) * 4]; }
        } }
        s.grab = null;
      }
    }
    if ((side || ahead) && g.intro < 4) g.intro = 4;
    const free = g.intro > 7; W.step(s, { side: free ? side : 0, ahead: free ? ahead : 0, run: input.held("run"), act: input.held("act") && (s.at === "quilt" || input.pressed("act")), touch, ring }, dt);
    if (s.steps && !s.grab && !side && ahead > 0) s.look += Math.atan2(Math.sin(s.heading - s.look), Math.cos(s.heading - s.look)) * 0.01;
    // The view: from outside to begin with and when the whale comes up again; otherwise a few steps behind him.
    g.intro += dt; const dive = s.dive && !calm ? s.t - s.dive.at : null;
    if (g.intro < 8.5) { const u = smooth((g.intro - 3.4) / 5), [eye, target] = W.trail(s), t = g.intro, from = [46 - t * 1.4, 1 + t * 0.7, 40 + t * 0.6]; cam.on = sea; cam.place(mix(from, eye, u).map((v, i) => v + (i === 1 ? 13 * Math.sin(Math.PI * u) : 0)), mix([6, -1, 0], target, u)); g.outside = true; }
    else if (dive !== null && dive > DIVE.blind) { const t = dive - DIVE.blind; cam.on = sea; cam.place([55 - t * 0.7, 8 + t * 0.3, 15], [12, 0.5, 16]); g.outside = true; g.glide = 0; }
    else if (g.glide !== null && g.glide < 1) { g.glide += dt / 2.6; const u = smooth(g.glide), [eye, target] = W.trail(s); cam.on = sea; cam.place(mix([51.4, 9.5, 15], eye, u).map((v, i) => v + (i === 1 ? 9 * Math.sin(Math.PI * u) : 0)), mix([12, 0.5, 16], target, u)); }
    else { if (g.outside) { cam.on = W.places[s.at]; const f = cam.on.frame, [eye, target] = W.trail(s); cam.place(f.toLocal(eye), f.toLocal(target)); g.outside = false; g.glide = null; } cam.follow([s.x, W.groundY(s), s.z], { distance: W.room(s, s.look), height: 2.2, yaw: s.look, lift: 1.2, ease: 0.1 }); }
    const now = g.intro < 8.5 ? "" : s.at === "whale" && !s.stop && !s.dive ? (Math.hypot(s.x - TOWER[0], s.z - TOWER[1]) < 7 ? "ring" : "walk") : "";
    if (now && now !== g.said && !(g.said === "ring")) { g.said = now; say(now === "walk" ? "Arrows to walk, Shift to run, drag to look. Or tap where you want to go." : "Space, or tap the bell tower"); }
  },
  present() {},
  report: ({ v: s, intro, glide }) => ({ bell: s.at === "whale" ? space.toScreen([TOWER[0], W.whaleTop + 3, TOWER[1]])?.map(Math.round) : null, look: +s.look.toFixed(3), ready: intro > 8.6 && glide === null && !s.dive, at: s.at, stop: s.stop, x: +s.x.toFixed(2), z: +s.z.toFixed(2), lit: s.lit.filter(Boolean).length, diving: !!s.dive, tickled: +s.tickled.toFixed(2), turned: s.turn !== null, following: s.moths.filter((m) => m.mood === "follow").length, scattered: s.moths.filter((m) => m.mood === "gone").length, hares: s.hares.map((q) => q.mood + q.side).join(" ") }),
});
