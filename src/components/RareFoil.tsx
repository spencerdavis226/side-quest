import { useEffect, useRef } from "react";
import { reducedMotion } from "../presentation/motion";
import { subscribeTilt } from "../presentation/gyro";
import { getActiveLightRig } from "../presentation/lighting";

const FOIL_KIND: Record<"prism" | "gold" | "silver", number> = {
  prism: 0,
  gold: 1,
  silver: 2,
};

// Living tilt-reactive card foil (prism, gold leaf, silver pewter):
// colour bands & specular sweep that react to pointer/gyro tilt and twinkle
// with micro-glints. Lazy; paused when hidden; still under Reduced Motion;
// without WebGL2 the CSS foil underneath shows alone. Display only.
export default function RareFoil({
  finish = "prism",
}: {
  finish?: "prism" | "gold" | "silver";
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    let stage: ReturnType<
      typeof import("../presentation/stage/shader").runShader
    > = null;
    const hide = () => {
      if (document.hidden) stage?.pause();
      else stage?.play();
    };
    const unsubTilt = subscribeTilt(({ nx, ny }) => {
      stage?.setTilt(nx, ny);
    });
    void import("../presentation/stage/shader").then(({ runShader }) => {
      if (gone || !ref.current) return;
      try {
        stage = runShader(
          ref.current,
          "foil",
          { bright: getActiveLightRig().key, deep: "#000000" },
          {
            still: reducedMotion(),
            alpha: true,
            kind: FOIL_KIND[finish],
            sceneLights: true,
          },
        );
      } catch {
        stage = null;
      }
    });
    document.addEventListener("visibilitychange", hide);
    return () => {
      gone = true;
      unsubTilt();
      document.removeEventListener("visibilitychange", hide);
      stage?.dispose();
    };
  }, [finish]);
  return <canvas ref={ref} className="rare-foil" aria-hidden="true" />;
}
