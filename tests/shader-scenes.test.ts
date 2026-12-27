import { describe, expect, it } from "vitest";
import { tableShaderFor } from "../src/presentation/stage/scenes";
import { SCENES } from "../src/presentation/stage/shader";

describe("ambient tabletop lighting shaders", () => {
  it("maps seasonal, night, and Quest biome scenes to valid GLSL shaders", () => {
    const cases: [string, string][] = [
      ["summer", "caustics"],
      ["coast", "caustics"],
      ["spring", "canopy"],
      ["forest", "canopy"],
      ["arcane-sanctum", "arcane"],
      ["tower", "arcane"],
      ["tavern", "hearth"],
      ["cabin", "hearth"],
      ["winter", "aurora"],
      ["observatory", "aurora"],
    ];
    for (const [scene, expected] of cases) {
      const spec = tableShaderFor(scene, false);
      expect(spec).not.toBeNull();
      expect(spec!.scene).toBe(expected);
      expect(SCENES[spec!.scene]).toBeTypeOf("string");
    }
  });

  it("yields cleanly whenever a Dragon Lair shader is active", () => {
    expect(tableShaderFor("tavern", true)).toBeNull();
    expect(tableShaderFor("arcane-sanctum", true)).toBeNull();
    expect(tableShaderFor(null, false)).toBeNull();
  });
});
