// The School of Small Magic. Click or tap a room to wake it; Tab or the arrows choose one, Enter wakes it, R puts the school back to sleep.
import { createStage } from "./engine/index.js";
import { NAMES, build } from "./house.js";

const asked = new URLSearchParams(location.search), stage = await createStage({ width: 1080, height: 1080, scale: Number(asked.get("scale")) || 1, seed: "school", paper: "#f5edda" }), { space, rooms, show, find } = await build(stage, null);
document.getElementById("loading")?.remove();
document.getElementById("frame").prepend(stage.canvas);
Object.assign(stage.canvas.style, { display: "block", width: "100%", height: "100%" });
const hint = document.getElementById("hint"), status = document.getElementById("status"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ORDER = ["roof", "shadows", "lost", "reading", "weather", "coats"], HEARD = { roof: "A small moon comes up out of its pot.", shadows: "The shadows start a dance the children cannot follow.", lost: "The teacher whistles, and a lost sock comes back.", reading: "The tide comes out of a book, and its reader sails.", weather: "A storm the size of a cat gets out of the mixing bowl.", coats: "The coats climb down and go to class by themselves." };
const fresh = () => ({ ticks: 0, woke: Object.fromEntries(NAMES.map((n) => [n, -1])), from: Object.fromEntries(NAMES.map((n) => [n, [0, 0, 0]])), done: -1, focus: null });
const wake = (s, n, at = [0, 0, 0]) => { if (!n || s.woke[n] >= 0) return; s.woke[n] = s.ticks; s.from[n] = at; status.textContent = HEARD[n]; if (NAMES.every((m) => s.woke[m] >= 0)) s.done = s.ticks + 170; };

stage.world({
  state: fresh(),
  actions: { next: ["Tab", "ArrowRight", "ArrowDown"], back: ["ArrowLeft", "ArrowUp"], wake: ["Enter", "Space"], sleep: ["KeyR"] },
  step(s, input) {
    s.ticks++;
    if (input.pointer.pressed) { const f = find(input.pointer.x, input.pointer.y), n = f && NAMES.find((m) => rooms[m] === f.place); s.focus = null; if (n) wake(s, n, f.at); else if (s.done >= 0 && s.ticks > s.done + 600) Object.assign(s, fresh()); }
    const turn = input.pressed("next") - input.pressed("back");
    if (turn) s.focus = ORDER[(ORDER.indexOf(s.focus) + turn + ORDER.length + (s.focus ? 0 : turn < 0 ? 1 : 0)) % ORDER.length];
    if (input.pressed("wake")) wake(s, s.focus);
    if (input.pressed("sleep")) { Object.assign(s, fresh()); status.textContent = "The school is asleep."; }
  },
  present(s) {
    const t = Object.fromEntries(NAMES.map((n) => [n, s.woke[n] < 0 ? -1 : (s.ticks - s.woke[n]) / 60]));
    show({ t, from: s.from, end: s.done < 0 ? -1 : (s.ticks - s.done) / 60, T: s.ticks / 60, calm, focus: s.focus });
    hint.style.opacity = NAMES.some((n) => s.woke[n] >= 0) ? 0 : 1;
  },
  report: (s) => ({ awake: NAMES.filter((n) => s.woke[n] >= 0), focus: s.focus, finale: s.done >= 0 ? Math.round((s.ticks - s.done) / 6) / 10 : null }),
});
