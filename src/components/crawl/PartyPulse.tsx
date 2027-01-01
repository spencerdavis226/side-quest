import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PartyState } from "../../game/types";
import { stillMotion } from "../../presentation/motion";
import { playSfx } from "../../presentation/audio";
import { flashLight } from "../../presentation/lighting";
import { haptic } from "../../app/haptics";
import { burst, stream } from "../moments/particles";
import { flyTarget } from "../moments/fly";
import { IDLE_MS, useIdle } from "../Atmosphere";

/** The table feels a heart change: the screen's edges flush red when the
 * party is hurt and warm gold when it heals, with homing heal wisps streaming
 * from the card straight into the heart vial / HP ring. Never takes a tap. */
export function PartyPulse({
  party,
  hidden,
}: {
  party: PartyState;
  hidden: boolean;
}) {
  const last = useRef(party.hearts);
  const [flash, setFlash] = useState<{ kind: string; at: number } | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = party.hearts;
    if (party.hearts === before || hidden) return;
    playSfx({
      kind: "moment",
      beat: party.hearts < before ? "hurt" : "heal",
    });
    haptic(
      party.wiped ? "error" : party.hearts < before ? "heavy" : "success",
    );
    setFlash({
      kind: party.wiped ? "wipe" : party.hearts < before ? "hurt" : "heal",
      at: Date.now(),
    });
    if (stillMotion()) return;
    const lost = before - party.hearts;
    const stud = flyTarget("hearts");
    if (lost > 0) {
      const id = setTimeout(() => {
        const a = Math.min(6, 2 + lost * 1.4);
        document
          .querySelector("main.app")
          ?.animate?.(
            [
              { transform: "none" },
              { transform: `translate(${-a}px, ${a * 0.6}px)` },
              { transform: `translate(${a * 0.8}px, ${-a * 0.5}px)` },
              { transform: `translate(${-a * 0.5}px, ${a * 0.3}px)` },
              { transform: `translate(${a * 0.25}px, 0)` },
              { transform: "none" },
            ],
            { duration: 260, easing: "ease-out" },
          );
        if (stud) {
          flashLight({
            x: stud.x,
            y: stud.y,
            color: "#ff3830",
            intensity: 0.95,
            radius: 0.42,
            duration: 460,
          });
          burst("shards", {
            ...stud,
            count: Math.min(30, 6 + lost * 5),
            power: 0.35,
            colors: ["#ff6a52", "#d7382d", "#7d1410", "#ffd0c4"],
          });
          burst("embers", {
            ...stud,
            count: Math.min(18, 5 + lost * 3),
            power: 0.28,
            colors: ["#ff6a52", "#ffaa78"],
          });
          stream({
            fromX: stud.x,
            fromY: stud.y,
            toX: stud.x + (Math.random() < 0.5 ? -56 : 56),
            toY: stud.y + 84 + Math.min(48, lost * 16),
            count: Math.min(12, 5 + lost * 2),
            colors: ["#ff5a42", "#d7382d", "#ffaa78"],
            duration: 0.58,
          });
        }
      }, 70);
      return () => clearTimeout(id);
    }
    if (stud) {
      const cardRect = document
        .querySelector<HTMLElement>(".game-card")
        ?.getBoundingClientRect();
      const fromX = cardRect
        ? cardRect.left + cardRect.width / 2
        : window.innerWidth / 2;
      const fromY = cardRect
        ? cardRect.top + cardRect.height * 0.48
        : window.innerHeight * 0.5;
      flashLight({
        x: fromX,
        y: fromY,
        color: "#80f4a8",
        intensity: 0.62,
        radius: 0.4,
        duration: 420,
      });
      stream({
        fromX,
        fromY,
        toX: stud.x,
        toY: stud.y,
        count: 14,
        colors: ["#b8f5c4", "#7bd389", "#ffe8a4", "#e8fff0"],
        duration: 0.54,
        onArrive: () => {
          flashLight({
            x: stud.x,
            y: stud.y,
            color: "#8cf8b0",
            intensity: 0.85,
            radius: 0.34,
            duration: 380,
          });
          burst("sparks", {
            ...stud,
            count: 18,
            power: 0.26,
            colors: ["#b8f5c4", "#ffffff", "#ffe8a4"],
          });
        },
      });
      burst("motes", {
        x: stud.x,
        count: 14,
        colors: ["#b8f5c4", "#7bd389", "#e8fff0"],
      });
    }
  }, [party.hearts, party.wiped, hidden]);
  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(id);
  }, [flash]);
  const idle = useIdle(IDLE_MS);
  const low = party.hearts > 0 && party.hearts <= 2 && !party.wiped;
  return createPortal(
    <>
      {flash && (
        <div
          key={flash.at}
          className={`party-pulse pulse-${flash.kind}`}
          aria-hidden="true"
        />
      )}
      {low && !hidden && !idle && (
        <div className="low-hp-beat" aria-hidden="true" />
      )}
    </>,
    document.body,
  );
}
