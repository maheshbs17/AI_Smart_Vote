import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export function AnimatedCounter({
  value,
  suffix = "",
}: {
  value: number;
  suffix?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(reducedMotion ? value : 0);
  const objRef = useRef({ val: 0 });

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }
    const tween = gsap.to(objRef.current, {
      val: value,
      duration: 0.9,
      ease: "power2.out",
      onUpdate: () => setDisplay(Math.round(objRef.current.val)),
    });
    return () => {
      tween.kill();
    };
  }, [value, reducedMotion]);

  return (
    <span>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}
