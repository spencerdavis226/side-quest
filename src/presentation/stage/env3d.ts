// Procedural theme-matched Three.js PMREM reflection studio & light palette
// shared by the lazy 3D Dice, Coin, and Poké Ball stages. Replaces generic
// white RoomEnvironment with dark themed floors and tinted studio light panels
// so metallic bevels, struck coin relief, and lacquered Poké Ball domes
// physically reflect the active tabletop world.

import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

export interface Theme3DLightPalette {
  /** Floor & dark surround tone so undersides stay rich, never washed white. */
  floor: number;
  /** Overhead softbox panel tint. */
  ceiling: number;
  /** Left warm/primary key reflection panel & DirectionalLight color. */
  key: number;
  /** Right secondary fill reflection strip. */
  fill: number;
  /** Back accent rim reflection strip & rim DirectionalLight color. */
  rim: number;
  /** Soft ambient fill color. */
  ambient: number;
  /** Intensity multiplier for the studio reflection panels (kept restrained for deep pigments). */
  panelStrength: number;
}

const DEFAULT_3D: Theme3DLightPalette = {
  floor: 0x1c120a,
  ceiling: 0xffe4be,
  key: 0xffd699,
  fill: 0xc29258,
  rim: 0xffb25e,
  ambient: 0xfff0d8,
  panelStrength: 1.0,
};

export const THEME_3D_PALETTES: Readonly<Record<string, Theme3DLightPalette>> = {
  tavern: DEFAULT_3D,
  dragonhold: {
    floor: 0x1c0d08,
    ceiling: 0xffcca0,
    key: 0xffb866,
    fill: 0xc84e24,
    rim: 0xff7c34,
    ambient: 0xffe4c4,
    panelStrength: 1.05,
  },
  speakeasy: {
    floor: 0x1a0a0e,
    ceiling: 0xffe6b2,
    key: 0xffd888,
    fill: 0xb84048,
    rim: 0xf4c46a,
    ambient: 0xffecd0,
    panelStrength: 1.0,
  },
  vip: {
    floor: 0x140a1c,
    ceiling: 0xfff0cc,
    key: 0xffe4a0,
    fill: 0xa05ce8,
    rim: 0xdfb8ff,
    ambient: 0xf6e8ff,
    panelStrength: 1.05,
  },
  cabin: {
    floor: 0x141a12,
    ceiling: 0xffd8a4,
    key: 0xffb864,
    fill: 0x48784c,
    rim: 0xf29444,
    ambient: 0xffe8cc,
    panelStrength: 0.98,
  },
  observatory: {
    floor: 0x091124,
    ceiling: 0xd8e8ff,
    key: 0xc8dcff,
    fill: 0x4e74c8,
    rim: 0x9ac0ff,
    ambient: 0xdce8ff,
    panelStrength: 1.02,
  },
  spring: {
    floor: 0x17241c,
    ceiling: 0xfff4e8,
    key: 0xffe4d8,
    fill: 0xf0a8bc,
    rim: 0xffd0de,
    ambient: 0xfff2ee,
    panelStrength: 0.96,
  },
  summer: {
    floor: 0x0d2830,
    ceiling: 0xfff6d4,
    key: 0xffe696,
    fill: 0x4ec8d8,
    rim: 0x98f0f8,
    ambient: 0xfff4dc,
    panelStrength: 1.02,
  },
  autumn: {
    floor: 0x201008,
    ceiling: 0xffd8a0,
    key: 0xffb054,
    fill: 0xb84820,
    rim: 0xf49844,
    ambient: 0xffe6c8,
    panelStrength: 1.0,
  },
  winter: {
    floor: 0x0c1828,
    ceiling: 0xe8f6ff,
    key: 0xd4eeff,
    fill: 0x5c9ce0,
    rim: 0xa8e0ff,
    ambient: 0xe4f4ff,
    panelStrength: 1.04,
  },
  "arcane-sanctum": {
    floor: 0x120b22,
    ceiling: 0xebd8ff,
    key: 0xf0d696,
    fill: 0x7c4ad8,
    rim: 0xc494ff,
    ambient: 0xeee2ff,
    panelStrength: 1.06,
  },
  "gilded-crusade": {
    floor: 0x1e0c10,
    ceiling: 0xfff4cc,
    key: 0xffe084,
    fill: 0xc0323c,
    rim: 0xffd468,
    ambient: 0xfff2d6,
    panelStrength: 1.04,
  },
  "ancient-temple": {
    floor: 0x0d201c,
    ceiling: 0xe8ffec,
    key: 0xffe8a8,
    fill: 0x329874,
    rim: 0x82ecc0,
    ambient: 0xe4fff0,
    panelStrength: 0.98,
  },
  "championship-gold": {
    floor: 0x0c1830,
    ceiling: 0xfff8d8,
    key: 0xffe484,
    fill: 0x3e78dc,
    rim: 0xffd858,
    ambient: 0xfff4dc,
    panelStrength: 1.06,
  },
  "shadow-syndicate": {
    floor: 0x0e0e14,
    ceiling: 0xdce4f4,
    key: 0xff6a84,
    fill: 0x7e3ad8,
    rim: 0xff4668,
    ambient: 0xd8dce8,
    panelStrength: 1.02,
  },
};

/** Resolve the active theme's 3D studio light palette from `document.documentElement.dataset.table`. */
export function resolveTheme3DPalette(tableId?: string | null): Theme3DLightPalette {
  const id =
    tableId ??
    (typeof document !== "undefined"
      ? document.documentElement.dataset.table
      : undefined) ??
    "tavern";
  return THEME_3D_PALETTES[id] ?? DEFAULT_3D;
}

/** Generate a theme-matched PMREM reflection environment texture using a
 * lightweight procedural studio light-box (disposes its temp room meshes). */
export function createThemeEnvironment(
  renderer: WebGLRenderer,
  tableId?: string | null,
): {
  texture: Texture;
  pmrem: PMREMGenerator;
  palette: Theme3DLightPalette;
  dispose: () => void;
} {
  const palette = resolveTheme3DPalette(tableId);
  const pmrem = new PMREMGenerator(renderer);
  const room = new Scene();
  room.background = new Color(palette.floor);

  const geos: { dispose(): void }[] = [];
  const mats: { dispose(): void }[] = [];

  const shellGeo = new BoxGeometry(12, 8, 12);
  const shellMat = new MeshBasicMaterial({
    color: palette.floor,
    side: BackSide,
  });
  geos.push(shellGeo);
  mats.push(shellMat);
  room.add(new Mesh(shellGeo, shellMat));

  const addPanel = (
    w: number,
    h: number,
    colorHex: number,
    mult: number,
    pos: [number, number, number],
    rot: [number, number, number],
  ) => {
    const g = new PlaneGeometry(w, h);
    const c = new Color(colorHex).multiplyScalar(mult * palette.panelStrength);
    const m = new MeshBasicMaterial({ color: c });
    geos.push(g);
    mats.push(m);
    const mesh = new Mesh(g, m);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    room.add(mesh);
  };

  // Overhead softbox for crisp crown highlights
  addPanel(6.5, 4.5, palette.ceiling, 1.45, [0, 3.85, 0], [Math.PI / 2, 0, 0]);
  // Primary angled key reflection panel (left-front)
  addPanel(5.0, 3.2, palette.key, 1.75, [-4.8, 1.4, 2.2], [0, Math.PI / 2.4, 0]);
  // Secondary fill strip (right)
  addPanel(4.5, 2.6, palette.fill, 1.15, [5.0, 0.8, 1.2], [0, -Math.PI / 2.2, 0]);
  // Rim accent strip (back-top)
  addPanel(6.0, 1.8, palette.rim, 1.35, [0, 2.0, -5.2], [0.25, 0, 0]);
  // Subtle front catchlight bar for engraved numerals & coin relief
  addPanel(3.6, 1.2, palette.ceiling, 0.85, [0, 1.6, 5.2], [0, Math.PI, 0]);

  const rt = pmrem.fromScene(room, 0.04);
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());

  return {
    texture: rt.texture,
    pmrem,
    palette,
    dispose() {
      rt.dispose();
      pmrem.dispose();
    },
  };
}
