import { dragonColors } from "./dragon-colors";
import { asset } from "./theme";
import type { RunPosterData, PosterStat } from "./run-poster-data";

// Studio-styled end-of-night run posters (1080x1440, 3:4 portrait for group
// chats). Drawn lazily on an offscreen canvas when the table taps "Share
// poster", using the app's loaded fonts and local painted assets — 100%
// offline, never stored, display only.

const W = 1080;
const H = 1440;

const fontOf = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  fallback;

interface PosterPalette {
  wood: [string, string, string];
  frame: string;
  frameInner: string;
  paper: [string, string, string];
  paperStroke: string;
  ink: string;
  accent: string;
  muted: string;
  pillBg: string;
  pillBorder: string;
}

const PARTY_POSTER_THEMES: Record<string, PosterPalette> = {
  tavern: {
    wood: ["#352317", "#20140d", "#120a06"],
    frame: "#c9a86a",
    frameInner: "rgba(201, 168, 106, 0.45)",
    paper: ["#f7e9c6", "#e6cf9c", "#c19f63"],
    paperStroke: "#8a6632",
    ink: "#2f1d0d",
    accent: "#7b2d1b",
    muted: "#6c4b22",
    pillBg: "rgba(92, 62, 24, 0.12)",
    pillBorder: "rgba(122, 90, 44, 0.55)",
  },
  speakeasy: {
    wood: ["#3d111b", "#22080f", "#110408"],
    frame: "#dfba6f",
    frameInner: "rgba(223, 186, 111, 0.45)",
    paper: ["#fbf0da", "#ecd8b1", "#c9aa76"],
    paperStroke: "#8e6c34",
    ink: "#2d1216",
    accent: "#7c182a",
    muted: "#6d4827",
    pillBg: "rgba(110, 26, 42, 0.1)",
    pillBorder: "rgba(142, 108, 52, 0.55)",
  },
  vip: {
    wood: ["#2e133d", "#190924", "#0c0412"],
    frame: "#e2c179",
    frameInner: "rgba(226, 193, 121, 0.45)",
    paper: ["#f8eef7", "#e8d6ea", "#c4a7cb"],
    paperStroke: "#7f5c8f",
    ink: "#261233",
    accent: "#6d2685",
    muted: "#5f4270",
    pillBg: "rgba(92, 36, 114, 0.1)",
    pillBorder: "rgba(127, 92, 143, 0.55)",
  },
  cabin: {
    wood: ["#243929", "#132217", "#0a130c"],
    frame: "#d49a68",
    frameInner: "rgba(212, 154, 104, 0.45)",
    paper: ["#f6e7ce", "#e4ccaa", "#be9b72"],
    paperStroke: "#825432",
    ink: "#2b1b0f",
    accent: "#8f3f1d",
    muted: "#634329",
    pillBg: "rgba(112, 62, 30, 0.12)",
    pillBorder: "rgba(130, 84, 50, 0.55)",
  },
  observatory: {
    wood: ["#152445", "#0c152b", "#060b18"],
    frame: "#c8d6ea",
    frameInner: "rgba(200, 214, 234, 0.45)",
    paper: ["#f2f5fb", "#dce4f2", "#b2c1db"],
    paperStroke: "#587096",
    ink: "#142038",
    accent: "#284a82",
    muted: "#445b80",
    pillBg: "rgba(40, 74, 130, 0.1)",
    pillBorder: "rgba(88, 112, 150, 0.55)",
  },
  spring: {
    wood: ["#233b2c", "#14251b", "#0b150f"],
    frame: "#e8b4ae",
    frameInner: "rgba(232, 180, 174, 0.45)",
    paper: ["#fbf3ee", "#efe0d8", "#d1b5a8"],
    paperStroke: "#9e6d68",
    ink: "#29201c",
    accent: "#9e3f52",
    muted: "#6c4f49",
    pillBg: "rgba(158, 63, 82, 0.1)",
    pillBorder: "rgba(158, 109, 104, 0.55)",
  },
  summer: {
    wood: ["#143f4a", "#0c272f", "#06161b"],
    frame: "#f0c969",
    frameInner: "rgba(240, 201, 105, 0.45)",
    paper: ["#fcf3db", "#f0deb3", "#d4b577"],
    paperStroke: "#947438",
    ink: "#1c2a2e",
    accent: "#16687a",
    muted: "#5a5634",
    pillBg: "rgba(22, 104, 122, 0.1)",
    pillBorder: "rgba(148, 116, 56, 0.55)",
  },
  autumn: {
    wood: ["#452112", "#29120a", "#160904"],
    frame: "#e29d5e",
    frameInner: "rgba(226, 157, 94, 0.45)",
    paper: ["#faebd2", "#ebd0a6", "#c99b62"],
    paperStroke: "#91582a",
    ink: "#30170a",
    accent: "#993415",
    muted: "#6f4422",
    pillBg: "rgba(153, 52, 21, 0.11)",
    pillBorder: "rgba(145, 88, 42, 0.55)",
  },
  winter: {
    wood: ["#142842", "#0b182a", "#060d18"],
    frame: "#b7ddf5",
    frameInner: "rgba(183, 221, 245, 0.45)",
    paper: ["#f1f7fc", "#dbe9f5", "#b2cce0"],
    paperStroke: "#547c9e",
    ink: "#112236",
    accent: "#1d5d8c",
    muted: "#3e6280",
    pillBg: "rgba(29, 93, 140, 0.1)",
    pillBorder: "rgba(84, 124, 158, 0.55)",
  },
};

function activeTableTheme(): string {
  return document.documentElement.dataset.table || "tavern";
}

function wrap(g: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function drawDoubleFrame(
  g: CanvasRenderingContext2D,
  outerColor: string,
  innerColor: string,
  inset = 44,
) {
  g.save();
  g.strokeStyle = outerColor;
  g.lineWidth = 6;
  g.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  g.strokeStyle = innerColor;
  g.lineWidth = 2;
  g.strokeRect(inset + 16, inset + 16, W - (inset + 16) * 2, H - (inset + 16) * 2);
  // Corner diamond rivets.
  g.fillStyle = outerColor;
  const corners = [
    [inset + 16, inset + 16],
    [W - inset - 16, inset + 16],
    [inset + 16, H - inset - 16],
    [W - inset - 16, H - inset - 16],
  ];
  for (const [cx, cy] of corners) {
    g.beginPath();
    g.moveTo(cx, cy - 10);
    g.lineTo(cx + 10, cy);
    g.lineTo(cx, cy + 10);
    g.lineTo(cx - 10, cy);
    g.closePath();
    g.fill();
  }
  g.restore();
}

function drawGrain(
  g: CanvasRenderingContext2D,
  color: string,
  count: number,
  seed: number,
) {
  // Deterministic LCG so posters are reproducible and crisp.
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  g.save();
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    g.globalAlpha = rand() * 0.055;
    g.fillRect(rand() * W, rand() * H, 2, 2);
  }
  g.restore();
}

function drawStatsRow(
  g: CanvasRenderingContext2D,
  stats: PosterStat[],
  y: number,
  style: {
    bg: string;
    border: string;
    value: string;
    label: string;
    titleFont: string;
    bodyFont: string;
  },
) {
  if (!stats.length) return;
  const gap = 24;
  const totalW = W - 180;
  const tileW = Math.min(280, (totalW - gap * (stats.length - 1)) / stats.length);
  const rowW = tileW * stats.length + gap * (stats.length - 1);
  const startX = (W - rowW) / 2;
  const tileH = 114;

  g.save();
  g.textAlign = "center";
  for (let i = 0; i < stats.length; i++) {
    const x = startX + i * (tileW + gap);
    drawRoundedRect(g, x, y, tileW, tileH, 14);
    g.fillStyle = style.bg;
    g.fill();
    g.strokeStyle = style.border;
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = style.value;
    g.font = `800 44px ${style.titleFont}`;
    g.fillText(stats[i].value, x + tileW / 2, y + 58, tileW - 24);

    g.fillStyle = style.label;
    g.font = `700 22px ${style.bodyFont}`;
    g.fillText(stats[i].label.toUpperCase(), x + tileW / 2, y + 94, tileW - 24);
  }
  g.restore();
}

function drawPills(
  g: CanvasRenderingContext2D,
  items: string[],
  startY: number,
  style: {
    bg: string;
    border: string;
    text: string;
    bodyFont: string;
  },
): number {
  if (!items.length) return startY;
  g.save();
  g.font = `700 28px ${style.bodyFont}`;
  g.textAlign = "center";
  const maxRowW = W - 200;
  const padX = 28;
  const pillH = 50;
  const gapX = 16;
  const gapY = 16;

  // Lay pills out into centered rows.
  const rows: { label: string; w: number }[][] = [];
  let row: { label: string; w: number }[] = [];
  let rowW = 0;
  for (const label of items) {
    const w = Math.min(maxRowW, Math.ceil(g.measureText(label).width) + padX * 2);
    if (row.length && rowW + gapX + w > maxRowW) {
      rows.push(row);
      row = [{ label, w }];
      rowW = w;
    } else {
      rowW = row.length ? rowW + gapX + w : w;
      row.push({ label, w });
    }
  }
  if (row.length) rows.push(row);

  let y = startY;
  for (const r of rows.slice(0, 3)) {
    const total = r.reduce((s, p) => s + p.w, 0) + gapX * (r.length - 1);
    let x = (W - total) / 2;
    for (const p of r) {
      drawRoundedRect(g, x, y, p.w, pillH, pillH / 2);
      g.fillStyle = style.bg;
      g.fill();
      g.strokeStyle = style.border;
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = style.text;
      g.fillText(p.label, x + p.w / 2, y + 34, p.w - 20);
      x += p.w + gapX;
    }
    y += pillH + gapY;
  }
  g.restore();
  return y;
}

function drawFooter(
  g: CanvasRenderingContext2D,
  date: string,
  color: string,
  bodyFont: string,
) {
  g.save();
  g.textAlign = "center";
  g.fillStyle = color;
  g.font = `700 28px ${bodyFont}`;
  g.fillText(`Side Quest · ${date}`, W / 2, H - 94);
  g.restore();
}

async function drawQuestPoster(
  g: CanvasRenderingContext2D,
  data: RunPosterData,
  titleFont: string,
  bodyFont: string,
) {
  const [bright, deep] = dragonColors(data.dragonId);
  const { questArt } = await import("./quest-art.generated");
  const tableTheme = activeTableTheme();

  // Theme-matched parchment page (Arcane moonstone, Gilded ivory, or Dragonhold warm parchment).
  const paper = g.createRadialGradient(
    W / 2,
    H * 0.38,
    60,
    W / 2,
    H / 2,
    H * 0.82,
  );
  const questPaper: [string, string, string] =
    tableTheme === "arcane-sanctum"
      ? ["#f2ecfa", "#ded2f0", "#b19bcc"]
      : tableTheme === "gilded-crusade"
        ? ["#fbf6ea", "#eee2c8", "#c9b385"]
        : ["#f7e9c6", "#e6cf9c", "#b48e52"];
  const questFrame =
    tableTheme === "arcane-sanctum"
      ? ["#6a4796", "#9a74c7"]
      : tableTheme === "gilded-crusade"
        ? ["#a87e28", "#d6ad4d"]
        : ["#7a5a2c", "#9c7840"];
  paper.addColorStop(0, questPaper[0]);
  paper.addColorStop(0.68, questPaper[1]);
  paper.addColorStop(1, questPaper[2]);
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  drawGrain(g, "#5a3c19", 8000, 1337);
  drawDoubleFrame(g, questFrame[0], questFrame[1]);

  // Dragon medallion at the crown.
  const cx = W / 2;
  const cy = 212;
  const ring = g.createLinearGradient(cx - 102, cy - 102, cx + 102, cy + 102);
  ring.addColorStop(0, bright);
  ring.addColorStop(1, deep);
  g.fillStyle = ring;
  g.beginPath();
  g.arc(cx, cy, 102, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#f2c94c";
  g.lineWidth = 6;
  g.stroke();
  g.save();
  g.translate(cx - 70, cy - 70);
  g.scale(140 / 512, 140 / 512);
  g.fillStyle = "#fff4dc";
  g.fill(new Path2D(questArt.dragon));
  g.restore();

  // Header & title.
  g.textAlign = "center";
  g.fillStyle = "#6c4b22";
  g.font = `700 30px ${bodyFont}`;
  g.fillText(data.kicker, cx, 382);

  g.fillStyle = "#2f1d0d";
  g.font = `800 88px ${titleFont}`;
  g.fillText(data.title[0], cx, 476, W - 180);

  g.fillStyle = deep;
  g.font = `italic 700 76px ${titleFont}`;
  g.fillText(data.title[1], cx, 560, W - 180);

  // Adventurer rank line & rival note.
  let y = 618;
  if (data.heroLine) {
    g.fillStyle = "#4d3216";
    g.font = `700 32px ${bodyFont}`;
    g.fillText(data.heroLine, cx, y, W - 180);
    y += 42;
  }
  if (data.rival) {
    g.fillStyle = "#7a5328";
    g.font = `italic 600 28px ${bodyFont}`;
    g.fillText(data.rival, cx, y, W - 180);
    y += 34;
  }

  // Ornamental divider.
  g.strokeStyle = "rgba(122, 90, 44, 0.45)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - 180, y + 10);
  g.lineTo(cx + 180, y + 10);
  g.stroke();
  y += 42;

  // Centered ballad verse (or verdict if no ballad lines).
  const verses = data.ballad.length
    ? data.ballad
    : data.subtitle
      ? [data.subtitle]
      : [];
  const verseBottom = 1138;
  g.fillStyle = "#2f1d0d";
  g.font = `italic 600 42px ${bodyFont}`;
  const wrapped = verses.flatMap((line) => wrap(g, line, W - 210));
  const lineH = 58;
  let vy =
    y + Math.max(0, (verseBottom - y - wrapped.length * lineH) / 2) + 34;
  for (const line of wrapped) {
    if (vy > verseBottom) break;
    g.fillText(line, cx, vy);
    vy += lineH;
  }

  drawStatsRow(g, data.stats, 1170, {
    bg: "rgba(92, 62, 24, 0.12)",
    border: "rgba(122, 90, 44, 0.5)",
    value: "#2f1d0d",
    label: "#6c4b22",
    titleFont,
    bodyFont,
  });
  drawFooter(g, data.date, "#6c4b22", bodyFont);
}

async function drawLeaguePoster(
  g: CanvasRenderingContext2D,
  data: RunPosterData,
  titleFont: string,
  bodyFont: string,
) {
  const cx = W / 2;
  const [emblem, hallBg, ...badgeImgs] = await Promise.all([
    loadImage(asset("art/side-quest-emblem.webp")),
    data.won ? loadImage(asset("art/hall-of-fame.webp")) : Promise.resolve(null),
    ...data.badges.map((b) => (b.art ? loadImage(b.art) : Promise.resolve(null))),
  ]);

  // Theme-matched League arena canvas (Championship royal cobalt, Shadow Syndicate gunmetal-crimson, or Ancient Temple slate).
  const leagueTheme = activeTableTheme();
  const bg = g.createRadialGradient(cx, H * 0.24, 40, cx, H * 0.45, H * 0.85);
  if (leagueTheme === "championship-gold") {
    bg.addColorStop(0, data.won ? "#1c3f87" : "#3a1b26");
    bg.addColorStop(0.5, data.won ? "#0f2454" : "#1c1324");
    bg.addColorStop(1, "#071129");
  } else if (leagueTheme === "shadow-syndicate") {
    bg.addColorStop(0, data.won ? "#3d1822" : "#3a1219");
    bg.addColorStop(0.5, "#1b1921");
    bg.addColorStop(1, "#0b0a0e");
  } else if (data.won) {
    bg.addColorStop(0, "#2b2538");
    bg.addColorStop(0.5, "#161b29");
    bg.addColorStop(1, "#0b0f17");
  } else {
    bg.addColorStop(0, "#2f171b");
    bg.addColorStop(0.55, "#18131a");
    bg.addColorStop(1, "#0c0a0f");
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Subtle blended Hall of Fame architecture on wins.
  if (hallBg) {
    g.save();
    g.globalAlpha = 0.22;
    const scale = Math.max(W / hallBg.width, H / hallBg.height);
    const dw = hallBg.width * scale;
    const dh = hallBg.height * scale;
    g.drawImage(hallBg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    g.restore();
  }

  drawGrain(g, "#f2d28b", 6000, 4049);
  drawDoubleFrame(
    g,
    data.won ? "#d4af57" : "#a3564c",
    data.won ? "rgba(212, 175, 87, 0.42)" : "rgba(180, 96, 86, 0.4)",
  );

  // Crown medallion with Side Quest emblem.
  const cy = 190;
  g.save();
  const halo = g.createRadialGradient(cx, cy, 18, cx, cy, 125);
  halo.addColorStop(
    0,
    data.won ? "rgba(242, 201, 76, 0.34)" : "rgba(196, 74, 62, 0.3)",
  );
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(cx, cy, 125, 0, Math.PI * 2);
  g.fill();
  if (emblem) {
    const size = 160;
    g.drawImage(emblem, cx - size / 2, cy - size / 2, size, size);
  }
  g.restore();

  // Kicker + bold two-line title.
  g.textAlign = "center";
  g.fillStyle = data.won ? "#e6c675" : "#d98d82";
  g.font = `700 30px ${bodyFont}`;
  g.fillText(data.kicker, cx, 336);

  g.fillStyle = "#fff4dc";
  g.font = `800 94px ${titleFont}`;
  g.fillText(data.title[0], cx, 434, W - 180);

  g.fillStyle = data.won ? "#f2c94c" : "#e37266";
  g.font = `italic 700 84px ${titleFont}`;
  g.fillText(data.title[1], cx, 522, W - 180);

  let y = 582;
  if (data.heroLine) {
    g.fillStyle = "#f1e2bf";
    g.font = `700 36px ${bodyFont}`;
    g.fillText(data.heroLine, cx, y, W - 180);
    y += 50;
  }

  // Velvet Gym Badge Case (always 8 slots so progress reads at a glance).
  const totalSlots = 8;
  const cols = 4;
  const cellW = 196;
  const cellH = 148;
  const trayW = cols * cellW + 56;
  const trayH = 2 * cellH + 56;
  const trayX = (W - trayW) / 2;
  const trayY = y + 10;

  drawRoundedRect(g, trayX, trayY, trayW, trayH, 22);
  g.fillStyle = "rgba(10, 12, 18, 0.72)";
  g.fill();
  g.strokeStyle = data.won
    ? "rgba(212, 175, 87, 0.55)"
    : "rgba(180, 112, 102, 0.45)";
  g.lineWidth = 2.5;
  g.stroke();

  for (let i = 0; i < totalSlots; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const sx = trayX + 28 + col * cellW + cellW / 2;
    const sy = trayY + 28 + row * cellH + 56;
    const badge = data.badges[i];
    const img = badgeImgs[i];

    // Recessed velvet socket.
    g.beginPath();
    g.arc(sx, sy, 46, 0, Math.PI * 2);
    g.fillStyle = badge ? "rgba(242, 201, 76, 0.14)" : "rgba(255, 255, 255, 0.04)";
    g.fill();
    g.strokeStyle = badge
      ? "rgba(242, 201, 76, 0.65)"
      : "rgba(255, 255, 255, 0.12)";
    g.lineWidth = 2;
    g.stroke();

    if (badge) {
      if (img) {
        g.drawImage(img, sx - 40, sy - 40, 80, 80);
      } else {
        g.fillStyle = "#f2c94c";
        g.font = `800 38px ${titleFont}`;
        g.fillText(badge.name.charAt(0).toUpperCase(), sx, sy + 13);
      }
      g.fillStyle = "#f1e2bf";
      g.font = `700 22px ${bodyFont}`;
      g.fillText(badge.name, sx, sy + 76, cellW - 18);
    }
  }

  y = trayY + trayH + 44;

  // Caught Pokémon teammates (when any joined the team).
  if (data.team.length > 0) {
    g.fillStyle = "rgba(230, 198, 117, 0.85)";
    g.font = `700 24px ${bodyFont}`;
    g.fillText("TEAM ROSTER", cx, y);
    drawPills(g, data.team.slice(0, 6), y + 18, {
      bg: "rgba(242, 201, 76, 0.12)",
      border: "rgba(212, 175, 87, 0.48)",
      text: "#fff4dc",
      bodyFont,
    });
  } else if (data.subtitle) {
    g.fillStyle = "rgba(241, 226, 191, 0.85)";
    g.font = `italic 600 34px ${bodyFont}`;
    const lines = wrap(g, data.subtitle, W - 200);
    for (const line of lines.slice(0, 2)) {
      g.fillText(line, cx, y + 24);
      y += 44;
    }
  }

  drawStatsRow(g, data.stats, 1170, {
    bg: "rgba(255, 244, 220, 0.06)",
    border: data.won
      ? "rgba(212, 175, 87, 0.45)"
      : "rgba(180, 112, 102, 0.4)",
    value: "#fff4dc",
    label: data.won ? "#e6c675" : "#d98d82",
    titleFont,
    bodyFont,
  });
  drawFooter(g, data.date, "rgba(230, 198, 117, 0.78)", bodyFont);
}

async function drawPartyPoster(
  g: CanvasRenderingContext2D,
  data: RunPosterData,
  titleFont: string,
  bodyFont: string,
) {
  const cx = W / 2;
  const emblem = await loadImage(asset("art/side-quest-emblem.webp"));
  const pal = PARTY_POSTER_THEMES[activeTableTheme()] ?? PARTY_POSTER_THEMES.tavern;

  // Theme-matched tabletop border with inset parchment/vellum plaque.
  const wood = g.createRadialGradient(cx, H * 0.35, 80, cx, H / 2, H * 0.85);
  wood.addColorStop(0, pal.wood[0]);
  wood.addColorStop(0.65, pal.wood[1]);
  wood.addColorStop(1, pal.wood[2]);
  g.fillStyle = wood;
  g.fillRect(0, 0, W, H);
  drawDoubleFrame(g, pal.frame, pal.frameInner, 38);

  // Inset thematic parchment/vellum card.
  const px = 86;
  const py = 86;
  const pw = W - 172;
  const ph = H - 172;
  drawRoundedRect(g, px, py, pw, ph, 24);
  const paper = g.createRadialGradient(cx, H * 0.4, 50, cx, H * 0.5, ph * 0.75);
  paper.addColorStop(0, pal.paper[0]);
  paper.addColorStop(0.7, pal.paper[1]);
  paper.addColorStop(1, pal.paper[2]);
  g.fillStyle = paper;
  g.fill();
  g.strokeStyle = pal.paperStroke;
  g.lineWidth = 4;
  g.stroke();
  drawGrain(g, pal.muted, 6500, 9001);

  // Side Quest emblem at crown.
  if (emblem) {
    const size = 210;
    g.drawImage(emblem, cx - size / 2, 166, size, size);
  }

  g.textAlign = "center";
  g.fillStyle = pal.muted;
  g.font = `700 30px ${bodyFont}`;
  g.fillText(data.kicker, cx, 434);

  g.fillStyle = pal.ink;
  g.font = `800 104px ${titleFont}`;
  g.fillText(data.title[0], cx, 548, pw - 100);

  g.fillStyle = pal.accent;
  g.font = `italic 700 96px ${titleFont}`;
  g.fillText(data.title[1], cx, 648, pw - 100);

  // Decorative rule.
  g.strokeStyle = pal.pillBorder;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - 190, 704);
  g.lineTo(cx + 190, 704);
  g.stroke();

  // Packs mixed tonight.
  if (data.packs.length > 0) {
    g.fillStyle = pal.muted;
    g.font = `700 26px ${bodyFont}`;
    g.fillText(
      data.packs.length === 1 ? "DECK PLAYED" : "DECKS MIXED TONIGHT",
      cx,
      768,
    );
    drawPills(g, data.packs, 796, {
      bg: pal.pillBg,
      border: pal.pillBorder,
      text: pal.ink,
      bodyFont,
    });
  }

  drawStatsRow(g, data.stats, 1110, {
    bg: pal.pillBg,
    border: pal.pillBorder,
    value: pal.ink,
    label: pal.muted,
    titleFont,
    bodyFont,
  });
  drawFooter(g, data.date, pal.muted, bodyFont);
}

/** Render a shareable PNG poster for any finished Side Quest game. */
export async function renderRunPoster(
  data: RunPosterData,
): Promise<Blob | null> {
  await document.fonts?.ready;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  const titleFont = fontOf("--font-card-title", "Georgia, serif");
  const bodyFont = fontOf("--font-tavern", "Georgia, serif");

  if (data.kind === "quest") {
    await drawQuestPoster(g, data, titleFont, bodyFont);
  } else if (data.kind === "league") {
    await drawLeaguePoster(g, data, titleFont, bodyFont);
  } else {
    await drawPartyPoster(g, data, titleFont, bodyFont);
  }
  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}

/** Share the poster via the native iOS/OS Share Sheet when supported,
 * otherwise trigger a direct PNG download. */
export async function shareRunPoster(data: RunPosterData): Promise<boolean> {
  const blob = await renderRunPoster(data);
  if (!blob) return false;
  const file = new File([blob], data.filename, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `Side Quest — ${data.title.join(" ")}`,
      });
      return true;
    }
  } catch (error) {
    if ((error as Error).name === "AbortError") return true;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = data.filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
