import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PartyState } from "../../game/types";
import { stillMotion } from "../../presentation/motion";
import { playSfx } from "../../presentation/audio";
import { burst } from "../moments/particles";
import { flyTarget } from "../moments/fly";
import { IDLE_MS, useIdle } from "../Atmosphere";

/** The table feels a heart change: the screen's edges flush red when the
 * party is hurt and warm gold when it heals. Never takes a tap. */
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
    setFlash({
      kind: party.wiped ? "wipe" : party.hearts < before ? "hurt" : "heal",
      at: Date.now(),
    });
    if (stillMotion()) return;
    // The table feels it (2026-11-01): a hit holds a beat, then the play
    // area shakes by how hard it landed and the heart throws shards; a heal
    // draws green motes up into the heart.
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
        if (stud)
          burst("shards", {
            ...stud,
            count: Math.min(30, 6 + lost * 5),
            power: 0.35,
            colors: ["#ff6a52", "#d7382d", "#7d1410", "#ffd0c4"],
          });
      }, 70);
      return () => clearTimeout(id);
    }
    if (stud) {
      burst("motes", {
        x: stud.x,
        count: 22,
        colors: ["#b8f5c4", "#7bd389", "#e8fff0"],
      });
      burst("sparks", {
        ...stud,
        count: 18,
        power: 0.25,
        colors: ["#b8f5c4", "#ffffff"],
      });
    }
  }, [party.hearts, party.wiped, hidden]);
  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(id);
  }, [flash]);
  // Two hearts or fewer: a slow heartbeat at the screen's edge until healed,
  // still while nobody touches the phone or the tab is away.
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
