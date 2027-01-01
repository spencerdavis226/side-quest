import { useEffect, useRef } from "react";
import { reducedMotion } from "../presentation/motion";
import { subscribeTilt } from "../presentation/gyro";
import type { TableShaderSpec } from "../presentation/stage/scenes";

/** Lazy low-res WebGL2 tabletop lighting overlay (caustics, canopy, arcane,
 * hearth, aurora, speakeasy, vip, cathedral, stadium, syndicate, mist) with
 * live 4-slot dynamic point lights, gyro light parallax, and tension coupling.
 * Automatically pauses when hidden/idle or under Reduced Motion. */
export default function TableShader({
  spec,
  paused,
  sceneKey,
  tableTheme,
}: {
  spec: TableShaderSpec;
  paused: boolean;
  sceneKey?: string;
  tableTheme?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<ReturnType<
    typeof import("../presentation/stage/shader").runShader
  > | null>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    let gone = false;
    const unsubTilt = subscribeTilt(({ nx, ny }) => {
      stageRef.current?.setTilt(nx, ny);
    });
    void import("../presentation/stage/shader").then(({ runShader }) => {
      if (gone || !ref.current) return;
      try {
        const s = runShader(
          ref.current,
          spec.scene,
          { bright: spec.bright, deep: spec.deep },
          {
            still: false,
            alpha: true,
            sceneLights: true,
            propContext: { scene: sceneKey, tableTheme },
          },
        );
        stageRef.current = s;
        if (paused) s?.pause();
      } catch {
        stageRef.current = null;
      }
    });
    return () => {
      gone = true;
      unsubTilt();
      stageRef.current?.dispose();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.scene, spec.bright, spec.deep, sceneKey, tableTheme]);

  useEffect(() => {
    if (paused) stageRef.current?.pause();
    else stageRef.current?.play();
  }, [paused]);

  return <canvas ref={ref} className="table-shader" aria-hidden="true" />;
}
