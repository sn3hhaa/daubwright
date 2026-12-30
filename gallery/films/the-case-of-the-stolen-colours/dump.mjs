import { cx, cy, dawnEdge, edge, FPS, SECONDS, story, zoom } from "./time.js";
console.log(JSON.stringify(Array.from({ length: SECONDS * FPS }, (_, f) => { const t = story(f / FPS); return [cx(t), cy(t), zoom(t), edge(t), dawnEdge(t), t]; })));
