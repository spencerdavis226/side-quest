// Lightweight eager mapping from tabletop theme/biome to WebGL2 ambient
// lighting shader, keeping the GLSL source (`shader.ts`) 100% lazy.

export type TableShaderScene =
  | "caustics"
  | "canopy"
  | "arcane"
  | "hearth"
  | "aurora"
  | "speakeasy"
  | "vip"
  | "cathedral"
  | "stadium"
  | "syndicate"
  | "mist";

export interface TableShaderSpec {
  scene: TableShaderScene;
  bright: string;
  deep: string;
}

const TABLE_SHADERS: Readonly<Record<string, TableShaderSpec>> = {
  // Water / coastal sunlight caustics
  summer: { scene: "caustics", bright: "#9be7f2", deep: "#f4c058" },
  coast: { scene: "caustics", bright: "#6ce0d8", deep: "#1f9a9a" },
  // Dappled woodland & emerald temple sunbeams
  spring: { scene: "canopy", bright: "#ffd9e2", deep: "#b6e0a8" },
  forest: { scene: "canopy", bright: "#a8e078", deep: "#3f8a3a" },
  "ancient-temple": { scene: "canopy", bright: "#98f4c8", deep: "#2a8468" },
  "league-route": { scene: "canopy", bright: "#d8f8a4", deep: "#4e9c46" },
  // Rotating arcane sigil rings
  "arcane-sanctum": { scene: "arcane", bright: "#d4b0ff", deep: "#7e54d8" },
  tower: { scene: "arcane", bright: "#a8c4ff", deep: "#4c6ad0" },
  hidden: { scene: "arcane", bright: "#f2ca68", deep: "#7a4ad0" },
  // Warm hearth & ember firelight waves
  tavern: { scene: "hearth", bright: "#f5b85c", deep: "#c46218" },
  dragonhold: { scene: "hearth", bright: "#ffaa48", deep: "#c83818" },
  inn: { scene: "hearth", bright: "#f8cc7c", deep: "#b86c28" },
  cabin: { scene: "hearth", bright: "#ffaa4c", deep: "#c44e18" },
  autumn: { scene: "hearth", bright: "#f09c44", deep: "#a83e18" },
  mines: { scene: "hearth", bright: "#f5c85c", deep: "#b87420" },
  fire: { scene: "hearth", bright: "#ff9a3c", deep: "#d42e12" },
  lair: { scene: "hearth", bright: "#ff8844", deep: "#c81e18" },
  // Celestial aurora ribbons
  winter: { scene: "aurora", bright: "#bce4ff", deep: "#4a8cd8" },
  observatory: { scene: "aurora", bright: "#b8d0ff", deep: "#3e58b8" },
  frost: { scene: "aurora", bright: "#a8dcff", deep: "#4680c8" },
  // Bespoke atmospheric lighting for the remaining themes & biomes
  speakeasy: { scene: "speakeasy", bright: "#ffe098", deep: "#b84448" },
  vip: { scene: "vip", bright: "#f6dc96", deep: "#9654d8" },
  "gilded-crusade": { scene: "cathedral", bright: "#ffe89e", deep: "#c4343e" },
  "championship-gold": { scene: "stadium", bright: "#ffe888", deep: "#4a84e8" },
  "league-champion": { scene: "stadium", bright: "#ffea92", deep: "#d4982a" },
  "shadow-syndicate": { scene: "syndicate", bright: "#ff5478", deep: "#7e34d8" },
  "league-hideout": { scene: "syndicate", bright: "#ff506c", deep: "#8a36c8" },
  rival: { scene: "syndicate", bright: "#e484ff", deep: "#9032c8" },
  crypt: { scene: "mist", bright: "#a8ecc0", deep: "#2e6e4c" },
  marsh: { scene: "mist", bright: "#c4e868", deep: "#487c2a" },
};

/** Resolve subtle tabletop lighting shader for a theme/biome (yields to lair). */
export function tableShaderFor(
  scene?: string | null,
  hasLair = false,
): TableShaderSpec | null {
  if (hasLair || !scene) return null;
  return TABLE_SHADERS[scene] ?? null;
}
