import type { Hex } from "./types.ts";

export interface Palette { paper: Hex; air: Hex[]; mass: Hex[]; subject: Hex[]; shade: Hex; glow: Hex; deep: Hex; line: Hex; loop: Hex[]; chalk: Hex[]; accent: Hex[] }
export interface Skin { base: Hex[]; shadow: Hex; flush: Hex }

// Palettes by role. Start from one, or build your own with the same roles; the brief's colours win.
// air: background washes. mass: the big shapes, dark to light. subject and shade: the focal thing. glow: the light
// patch it stands against. deep: the darkest note. line: focal contour. loop: free drawn lines. chalk: dry marks. accent: dabs.
export const palettes: Record<"night-harbour" | "desert-noon" | "winter-shore" | "deep-water" | "lamplight-room" | "city-candy" | "ink-and-one-red", Palette> = {
  "night-harbour": { paper: "#e9e4dc", air: ["#27406e", "#3c5c8f", "#6a6fa8", "#8f7fb4"], mass: ["#1e3550", "#2f5a6b", "#4f8583"], subject: ["#e8b27a", "#f4d3a0"], shade: "#8a3f5c", glow: "#f2b548", deep: "#1b2440", line: "#7a2a1e", loop: ["#f6e9cf", "#e98a8a", "#9fc1e8"], chalk: ["#f3d98b", "#a9c9e6", "#e39ab6"], accent: ["#ffcf5e", "#f4735e"] },
  "desert-noon": { paper: "#fff1da", air: ["#a9d3d6", "#d3e4da", "#f7dcb4", "#f3bfa0"], mass: ["#b4532f", "#dc8348", "#f0b56a"], subject: ["#f6ead6", "#fff6e6"], shade: "#6a5cae", glow: "#fbd27a", deep: "#6b2a3a", line: "#7d2438", loop: ["#fffaf0", "#e8674f", "#7fb8c9"], chalk: ["#ffe7a8", "#8ec7c4", "#e88aa0"], accent: ["#e8483f", "#2f9c95"] },
  "winter-shore": { paper: "#f6f1ea", air: ["#cfdbe6", "#b5c3d8", "#e9d5d6", "#d9d3e6"], mass: ["#46586c", "#7d93a5", "#b4c3c9"], subject: ["#d8704f", "#eb9a72"], shade: "#6d2f4e", glow: "#f3e2c4", deep: "#2c3850", line: "#24503c", loop: ["#ffffff", "#e48e98", "#7f9ad0"], chalk: ["#ffffff", "#9db9dd", "#dba9c4"], accent: ["#e0473f", "#e9b44c"] },
  "deep-water": { paper: "#f1ead8", air: ["#0f5a6e", "#1f7f8c", "#4fa79f", "#8cc7b2"], mass: ["#123c52", "#1d5f66", "#3f8a74"], subject: ["#f2b7a0", "#f9d8c4"], shade: "#a2386a", glow: "#a8dcc0", deep: "#10283f", line: "#74301a", loop: ["#eef7ea", "#f49a92", "#9adbd8"], chalk: ["#d7f0c2", "#7fd0d6", "#f2a7c0"], accent: ["#ff8a5c", "#ffe08a"] },
  "lamplight-room": { paper: "#fbe9cf", air: ["#8f4a4c", "#b9674f", "#d8925f", "#6b4a6e"], mass: ["#5b2f45", "#8c4a3f", "#c07b45"], subject: ["#f3dcb8", "#fdf0d2"], shade: "#3f5f9e", glow: "#ffd278", deep: "#3a2140", line: "#26472f", loop: ["#fff3da", "#f0908a", "#a9b8e0"], chalk: ["#ffdf9a", "#8fb7c4", "#e39a9a"], accent: ["#ff7a59", "#5aa39a"] },
  "city-candy": { paper: "#fff3e6", air: ["#bfe0ea", "#d9d0ee", "#fbd0d4", "#fde3b8"], mass: ["#5f6fb8", "#e4798f", "#f2b45c"], subject: ["#fff3da", "#ffe4b4"], shade: "#4a56a8", glow: "#ffe08c", deep: "#3a2f6b", line: "#2f3a9a", loop: ["#ffffff", "#ef6f8f", "#7fa6e0"], chalk: ["#fff2b0", "#8fd0c4", "#c79be0"], accent: ["#f0533f", "#2fa58c"] },
  "ink-and-one-red": { paper: "#f7f0e4", air: ["#e6ddcf", "#d5cdc3", "#c4c0bd", "#ddd6cc"], mass: ["#4f4d55", "#85828a", "#b7b2b0"], subject: ["#f2ebdf", "#fbf6ec"], shade: "#6a6872", glow: "#efe3cc", deep: "#34323c", line: "#3d2a1e", loop: ["#ffffff", "#6f6c78", "#b9b3b3"], chalk: ["#ffffff", "#6f6c78", "#a7a2a4"], accent: ["#c9382c"] },
};

/** Skin washes from very light to very deep. shadow is the hatched shade, flush the cheek. Shift with tint() for the scene's light. */
export const skins: readonly Skin[] = [
  { base: ["#f3cdb4", "#fbe2cd"], shadow: "#b98aa8", flush: "#ee8078" },
  { base: ["#e3ad86", "#f1c8a4"], shadow: "#a56a86", flush: "#e2706a" },
  { base: ["#c98a5e", "#dea77c"], shadow: "#7f4a78", flush: "#d65f56" },
  { base: ["#a5673f", "#bf8258"], shadow: "#5f3a78", flush: "#c9524c" },
  { base: ["#7c4a30", "#996244"], shadow: "#403070", flush: "#b8463f" },
  { base: ["#573426", "#734a36"], shadow: "#2f2a66", flush: "#a63e40" },
];
