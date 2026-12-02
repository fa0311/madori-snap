import type { Tone } from "./badge.js";

const tones: Record<Tone, string> = {
  on: "#f2b84b",
  cool: "#5aa9f0",
  heat: "#f08a5a",
  good: "#4cc38a",
  warn: "#f2b84b",
  bad: "#f0626a",
};

const dark = {
  background: "#0c0e12",
  header: "#12151a",
  line: "#252b34",
  floor: "#1a1f26",
  floorLit: "#2f3743",
  wall: "#5b6675",
  opening: "#1a1f26",
  glass: "#7fb4d6",
  fixture: "#242a33",
  terrace: "#101318",
  text: "#eef1f5",
  subtle: "#8a94a3",
  roomName: "#5f6978",
  surface: "#0c0e12",
  idle: "#262c35",
  idleIcon: "#768191",
  onIcon: "#2a1c00",
  tones,
};

export type Theme = typeof dark;

const light: Theme = {
  background: "#eef0f3",
  header: "#ffffff",
  line: "#d9dee5",
  floor: "#e1e5ea",
  floorLit: "#ffffff",
  wall: "#3a4553",
  opening: "#e1e5ea",
  glass: "#7fb4d6",
  fixture: "#d3d8df",
  terrace: "#e6e9ed",
  text: "#18212c",
  subtle: "#6a7585",
  roomName: "#8d97a6",
  surface: "#ffffff",
  idle: "#f4f6f8",
  idleIcon: "#7a8595",
  onIcon: "#2a1c00",
  tones: { ...tones, good: "#2fa871", warn: "#d99a1c", on: "#e0a52e" },
};

export const themes = { dark, light };
export type ThemeName = keyof typeof themes;
