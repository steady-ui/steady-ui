import { useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import "../generated/summary-styles.generated.css";

export type SteadyMarqueeTextProps = ComponentProps<"span"> & {
  animate?: boolean;
  animateOnGroupHover?: boolean;
  scrollMode?: "stop-at-end" | "loop";
  reducedMotion?: boolean;
  windowZoom?: number;
  "data-tooltip-enablement-target"?: string;
};
type Measurement = {
  contentWidth: number;
  scrollDistance: number;
  speedPxPerSecond: number;
};
/** Overflow-measuring marquee text with eased scrolling and an inert loop copy. */
export function SteadyMarqueeText({
  animate = false,
  animateOnGroupHover = false,
  scrollMode = "stop-at-end",
  children,
  className = "",
  style,
  id,
  reducedMotion,
  windowZoom = 1,
  "data-tooltip-enablement-target": tooltipTarget,
  ...props
}: SteadyMarqueeTextProps) {
  const outer = useRef<HTMLSpanElement>(null),
    content = useRef<HTMLSpanElement>(null),
    track = useRef<HTMLSpanElement>(null),
    copy = useRef<HTMLSpanElement>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null),
    systemReduced = useReducedMotion(),
    reduced = reducedMotion ?? systemReduced;
  useLayoutEffect(() => {
    const viewport = outer.current,
      text = content.current;
    if (!viewport || !text) return;
    const measure = () => {
      if (viewport.checkVisibility?.({ contentVisibilityAuto: true }) === false)
        return;
      const textRect = text.getBoundingClientRect(),
        contentWidth = textRect.width / windowZoom || text.scrollWidth,
        viewportWidth =
          viewport.getBoundingClientRect().width / windowZoom ||
          viewport.clientWidth;
      if (viewportWidth <= 0 || contentWidth - viewportWidth < 1) {
        setMeasurement(null);
        return;
      }
      const css = getComputedStyle(text),
        parsedFont = Number.parseFloat(css.fontSize),
        fontSize = Number.isFinite(parsedFont) ? parsedFont : 13,
        parsedSpeed = Number.parseFloat(
          css.getPropertyValue("--marquee-speed-em-per-second"),
        ),
        speed =
          Number.isFinite(parsedSpeed) && parsedSpeed > 0 ? parsedSpeed : 2;
      let scrollDistance = contentWidth - viewportWidth;
      if (scrollMode === "loop") {
        scrollDistance = contentWidth + 1.15 * fontSize;
        if (copy.current) {
          const measured =
            Math.abs(
              copy.current.getBoundingClientRect().left - textRect.left,
            ) / windowZoom;
          if (measured > 0) scrollDistance = measured;
        }
      }
      const speedPxPerSecond = fontSize * speed;
      setMeasurement((previous) =>
        previous?.contentWidth === contentWidth &&
        previous.scrollDistance === scrollDistance &&
        previous.speedPxPerSecond === speedPxPerSecond
          ? previous
          : { contentWidth, scrollDistance, speedPxPerSecond },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const node of [viewport, text, track.current])
      if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [children, scrollMode, windowZoom]);
  const overflow = measurement !== null,
    loop = scrollMode === "loop" && overflow && !reduced;
  let timing: CSSProperties | undefined;
  if (measurement && !reduced) {
    const travel = measurement.scrollDistance / measurement.speedPxPerSecond,
      duration = 0.35 + travel + (scrollMode === "loop" ? 1.85 : 0);
    const point = (value: number, time: number) =>
      `${value.toFixed(4)} ${((time / duration) * 100).toFixed(4)}%`;
    const samples = Array.from({ length: 33 }, (_, index) => {
      const progress = index / 32,
        inverse = 1 - progress,
        first = 3 * inverse ** 2 * progress,
        second = 3 * inverse * progress ** 2,
        cube = progress ** 3;
      return point(
        first * 0.6 + second + cube,
        0.35 + travel * (first * 0.49 + second * 0.7 + cube),
      );
    });
    timing = {
      "--marquee-duration": `${duration.toFixed(3)}s`,
      "--marquee-scroll-distance": `${measurement.scrollDistance}px`,
      "--marquee-scroll-timing": `linear(${[point(0, 0), ...samples, ...(scrollMode === "loop" ? [point(1, duration)] : [])].join(", ")})`,
    } as CSSProperties;
  }
  return (
    <span
      {...props}
      id={id}
      ref={outer}
      className={[
        "cx-marquee",
        animate && "cx-marquee-animate",
        animateOnGroupHover && "cx-marquee-group-hover",
        scrollMode === "stop-at-end" && "cx-marquee-stop",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-marquee-text
      data-marquee-overflowing={overflow || undefined}
      data-marquee-animatable={!!timing || undefined}
      draggable={false}
    >
      <span
        data-tooltip-enablement-target={tooltipTarget}
        className={["cx-marquee-clip", overflow && "cx-marquee-overflow"]
          .filter(Boolean)
          .join(" ")}
        style={timing}
      >
        <span
          ref={track}
          className={["cx-marquee-track", timing && "cx-marquee-scrolling"]
            .filter(Boolean)
            .join(" ")}
        >
          <span
            ref={content}
            className="cx-marquee-content"
            data-marquee-content
          >
            {children}
          </span>
          {loop ? (
            <span
              ref={copy}
              className="cx-marquee-content"
              aria-hidden
              inert
              data-marquee-copy
            >
              {children}
            </span>
          ) : null}
        </span>
      </span>
    </span>
  );
}
