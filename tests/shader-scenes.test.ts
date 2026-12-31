import { describe, expect, it } from "vitest";
import { tableShaderFor } from "../src/presentation/stage/scenes";
import { SCENES } from "../src/presentation/stage/shader";
import { NIGHT_THEME_IDS } from "../src/presentation/night-themes";
import {
  LEAGUE_THEME_IDS,
  QUEST_THEME_IDS,
} from "../src/presentation/mode-themes";

describe("ambient tabletop lighting shaders", () => {
  it("maps seasonal, night, and Quest biome scenes to valid GLSL shaders", () => {
    const cases: [string, string][] = [
      ["summer", "caustics"],
      ["coast", "caustics"],
      ["spring", "canopy"],
      ["forest", "canopy"],
      ["ancient-temple", "canopy"],
      ["arcane-sanctum", "arcane"],
      ["tower", "arcane"],
      ["tavern", "hearth"],
      ["dragonhold", "hearth"],
      ["cabin", "hearth"],
      ["winter", "aurora"],
      ["observatory", "aurora"],
      ["speakeasy", "speakeasy"],
      ["vip", "vip"],
      ["gilded-crusade", "cathedral"],
      ["championship-gold", "stadium"],
      ["shadow-syndicate", "syndicate"],
      ["crypt", "mist"],
      ["marsh", "mist"],
    ];
    for (const [scene, expected] of cases) {
      const spec = tableShaderFor(scene, false);
      expect(spec).not.toBeNull();
      expect(spec!.scene).toBe(expected);
      expect(SCENES[spec!.scene]).toBeTypeOf("string");
    }
  });

  it("covers all 15 tabletop themes with a valid GLSL shader", () => {
    const all15 = [...NIGHT_THEME_IDS, ...QUEST_THEME_IDS, ...LEAGUE_THEME_IDS];
    expect(all15).toHaveLength(15);
    for (const id of all15) {
      const spec = tableShaderFor(id, false);
      expect(spec, `missing TableShader for theme ${id}`).not.toBeNull();
      expect(SCENES[spec!.scene]).toBeTypeOf("string");
    }
  });

  it("yields cleanly whenever a Dragon Lair shader is active", () => {
    expect(tableShaderFor("tavern", true)).toBeNull();
    expect(tableShaderFor("arcane-sanctum", true)).toBeNull();
    expect(tableShaderFor(null, false)).toBeNull();
  });
});
