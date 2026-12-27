import { useEffect, useRef } from "react";
import { reducedMotion } from "../presentation/motion";
import type { TableShaderSpec } from "../presentation/stage/scenes";

/** Lazy low-res WebGL2 tabletop lighting overlay (caustics, canopy god-rays,
 * arcane sigil rings, hearth waves, celestial aurora). Automatically pauses
 * when hidden/idle or under Reduced Motion, and degrades cleanly without WebGL2. */
export default function TableShader({
  spec,
  paused,
}: {
  spec: TableShaderSpec;
  paused: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<ReturnType<
    typeof import("../presentation/stage/shader").runShader
  > | null>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    let gone = false;
    void import("../presentation/stage/shader").then(({ runShader }) => {
      if (gone || !ref.current) return;
      try {
        const s = runShader(
          ref.current,
          spec.scene,
          { bright: spec.bright, deep: spec.deep },
          { still: false, alpha: true },
        );
        stageRef.current = s;
        if (paused) s?.pause();
      } catch {
        stageRef.current = null;
      }
    });
    return () => {
      gone = true;
      stageRef.current?.dispose();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.scene, spec.bright, spec.deep]);

  useEffect(() => {
    if (paused) stageRef.current?.pause();
    else stageRef.current?.play();
  }, [paused]);

  return <canvas ref={ref} className="table-shader" aria-hidden="true" />;
}
