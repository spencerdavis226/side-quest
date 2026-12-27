import { useEffect, useRef } from "react";

/** Mechanical GPU-composited rolling number slot. Keeps the exact integer as
 * the sole text node in the DOM (100% screen-reader and test-assertion clean)
 * while rolling the previous value out via `::before` (`data-prev`) and the
 * new value in with an underdamped spring. Instant under Reduced Motion. */
export function Odometer({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const prevRef = useRef(value);
  const prev = prevRef.current;
  const dir = value > prev ? "up" : value < prev ? "down" : null;
  useEffect(() => {
    prevRef.current = value;
  }, [value]);
  return (
    <span
      key={value}
      className={`odometer${dir ? ` odo-${dir}` : ""}${className ? ` ${className}` : ""}`}
      data-prev={dir ? String(prev) : undefined}
    >
      {value}
    </span>
  );
}
