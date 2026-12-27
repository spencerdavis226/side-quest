// Lightweight eager mapping from tabletop theme/biome to WebGL2 ambient
// lighting shader, keeping the GLSL source (`shader.ts`) 100% lazy.

export interface TableShaderSpec {
  scene: "caustics" | "canopy" | "arcane" | "hearth" | "aurora";
  bright: string;
  deep: string;
}

const TABLE_SHADERS: Readonly<Record<string, TableShaderSpec>> = {
  summer: { scene: "caustics", bright: "#9be7f2", deep: "#f4c058" },
  coast: { scene: "caustics", bright: "#6ce0d8", deep: "#1f9a9a" },
  spring: { scene: "canopy", bright: "#ffd9e2", deep: "#b6e0a8" },
  forest: { scene: "canopy", bright: "#a8e078", deep: "#3f8a3a" },
  "arcane-sanctum": { scene: "arcane", bright: "#d4b0ff", deep: "#7e54d8" },
  tower: { scene: "arcane", bright: "#a8c4ff", deep: "#4c6ad0" },
  hidden: { scene: "arcane", bright: "#f2ca68", deep: "#7a4ad0" },
  tavern: { scene: "hearth", bright: "#f5b85c", deep: "#c46218" },
  cabin: { scene: "hearth", bright: "#ffaa4c", deep: "#c44e18" },
  autumn: { scene: "hearth", bright: "#f09c44", deep: "#a83e18" },
  mines: { scene: "hearth", bright: "#f5c85c", deep: "#b87420" },
  winter: { scene: "aurora", bright: "#bce4ff", deep: "#4a8cd8" },
  observatory: { scene: "aurora", bright: "#b8d0ff", deep: "#3e58b8" },
  frost: { scene: "aurora", bright: "#a8dcff", deep: "#4680c8" },
};

/** Resolve subtle tabletop lighting shader for a theme/biome (yields to lair). */
export function tableShaderFor(
  scene?: string | null,
  hasLair = false,
): TableShaderSpec | null {
  if (hasLair || !scene) return null;
  return TABLE_SHADERS[scene] ?? null;
}
