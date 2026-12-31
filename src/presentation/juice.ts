// Unified tabletop juice controller: damped spring micro-shakes, GPU-composited
// edge vignette flashes, and synchronized WebGL2 tabletop point-light flashes.
// Display only; auto-quiet under Reduced Motion or hidden tabs.

import { stillMotion } from "./motion";
import { flashLight } from "./lighting";

export type VignetteTone = "hit" | "heal" | "crit" | "fumble";

/** Apply a brief damped spring micro-shake to the playing table shell.
 * `intensity` is in CSS pixels (typically 1.5 .. 8). */
export function tableShake(intensity: number, angleDeg?: number): void {
  if (typeof document === "undefined" || stillMotion()) return;
  const el = document.querySelector<HTMLElement>("main.app.playing");
  if (!el || typeof el.animate !== "function") return;
  const a = Math.max(0.8, Math.min(9, intensity));
  const rad = ((angleDeg ?? 25) * Math.PI) / 180;
  const dx = Math.cos(rad) * a;
  const dy = Math.sin(rad) * a;
  el.animate(
    [
      { transform: "none" },
      { transform: `translate3d(${-dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)` },
      {
        transform: `translate3d(${(dx * 0.72).toFixed(1)}px, ${(-dy * 0.65).toFixed(1)}px, 0)`,
      },
      {
        transform: `translate3d(${(-dx * 0.42).toFixed(1)}px, ${(dy * 0.35).toFixed(1)}px, 0)`,
      },
      { transform: `translate3d(${(dx * 0.18).toFixed(1)}px, 0, 0)` },
      { transform: "none" },
    ],
    { duration: 240, easing: "ease-out" },
  );
}

const VIGNETTE_COLOR: Record<VignetteTone, string> = {
  hit: "rgba(220, 42, 34, 0.38)",
  heal: "rgba(86, 214, 128, 0.3)",
  crit: "rgba(248, 206, 86, 0.36)",
  fumble: "rgba(196, 36, 46, 0.42)",
};

const FLASH_HEX: Record<VignetteTone, string> = {
  hit: "#ff4438",
  heal: "#6cf09c",
  crit: "#ffe27a",
  fumble: "#e62c3c",
};

/** Brief 260 ms viewport edge glow pulse + synchronized tabletop light flash. */
export function vignettePulse(tone: VignetteTone): void {
  if (typeof document === "undefined" || stillMotion()) return;
  flashLight({
    color: FLASH_HEX[tone],
    intensity: tone === "crit" ? 1.05 : 0.8,
    radius: 0.58,
    duration: 420,
  });
  const flash = document.createElement("div");
  flash.setAttribute("aria-hidden", "true");
  flash.style.cssText =
    `position:fixed;inset:0;pointer-events:none;z-index:45;` +
    `box-shadow:inset 0 0 90px 18px ${VIGNETTE_COLOR[tone]};opacity:0;`;
  document.body.append(flash);
  if (typeof flash.animate === "function") {
    const anim = flash.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.22 }, { opacity: 0 }],
      { duration: 260, easing: "ease-out" },
    );
    anim.onfinish = () => flash.remove();
    anim.oncancel = () => flash.remove();
  } else {
    setTimeout(() => flash.remove(), 260);
  }
}
