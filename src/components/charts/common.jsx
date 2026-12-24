// Shared chart pieces: plain SVG + d3-scale. Colors are CSS variables, so every
// chart follows the light/dark theme with no per-chart recoloring.
import { useLayoutEffect, useRef, useState } from "react";
import { THRESHOLD_KEYS, THRESHOLD_NAMES, est, mdcName } from "../../lib/thresholds.js";

export const fmtPct = (v, signed = false) => `${signed && v >= 0 ? "+" : signed ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
export const fmtVal = (x) => x == null ? "NA" : Math.abs(x) >= 100
  ? Math.round(x).toLocaleString("en-US") : Number(x.toPrecision(3)).toString();

export const BAND_VARS = {
  "≤ −MDC 95": "var(--band-decline)", "Within noise": "var(--band-noise)", "≥ SWC 0.2": "var(--thr-swc02)",
  "≥ SWC 0.5": "var(--thr-swc05)", "≥ MCID": "var(--thr-mcid)", "≥ MDC 95": "var(--thr-mdc95)",
};
export const bandLabel = (band, label) => band.replace("MDC 95", mdcName(label));

// Width of a container, kept current with ResizeObserver. A callback ref, so a
// chart that first rendered an empty state still gets measured once it mounts.
export function useWidth(initial = 720) {
  const [el, setEl] = useState(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    if (!el) return undefined;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width];
}

// Tooltip state for one chart. tipProps(lines, id) goes on any SVG mark.
export function useTooltip() {
  const [tip, setTip] = useState(null);
  const box = useRef(null);
  const move = (e, lines, id) => {
    const r = box.current.getBoundingClientRect();
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, lines, id });
  };
  const tipProps = (lines, id) => ({
    onPointerMove: (e) => move(e, lines, id),
    onPointerLeave: () => setTip(null),
  });
  const node = tip && (
    <div className="tip" role="tooltip"
         style={{ left: Math.min(tip.x + 12, tip.w - 230), top: tip.y + 14 }}>
      {tip.lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
  return { box, tip, tipProps, node };
}

// Frame: positioned box (for the tooltip), optional subtitle, then the SVG.
export function ChartFrame({ widthRef, tooltip, subtitle, legend, children, label }) {
  return (
    <figure className="chart" ref={widthRef} aria-label={label}>
      {subtitle && <figcaption className="chart__sub">{subtitle}</figcaption>}
      {legend}
      <div className="chart__plot" ref={tooltip.box}>
        {children}
        {tooltip.node}
      </div>
    </figure>
  );
}

export function AxisBottom({ scale, y, x0, x1, title, ticks = 6, format = (d) => d, grid = 0 }) {
  return (
    <g className="axis">
      {scale.ticks(ticks).map((t) => (
        <g key={t} transform={`translate(${scale(t)},0)`}>
          {grid > 0 && <line y1={y} y2={y - grid} className="grid" />}
          <text y={y + 16} textAnchor="middle">{format(t)}</text>
        </g>
      ))}
      {title && <text className="axis__title" x={(x0 + x1) / 2} y={y + 36} textAnchor="middle">{title}</text>}
    </g>
  );
}

export function AxisLeft({ scale, x, x1, title, ticks = 6, format = (d) => d, yMid }) {
  return (
    <g className="axis">
      {scale.ticks(ticks).map((t) => (
        <g key={t} transform={`translate(0,${scale(t)})`}>
          <line x1={x} x2={x1} className="grid" />
          <text x={x - 6} dy="0.32em" textAnchor="end">{format(t)}</text>
        </g>
      ))}
      {title && <text className="axis__title" transform={`translate(${x - 44},${yMid}) rotate(-90)`} textAnchor="middle">{title}</text>}
    </g>
  );
}

export function Legend({ items }) {
  return (
    <div className="legend">
      {items.map(({ key, label, color, shape }) => (
        <span key={key}><i className={shape ?? ""} style={{ background: color }} />{label}</span>
      ))}
    </div>
  );
}

// threshold_layers() in app_v7.R: dashed ±estimate lines, faint ±CrI bands, zero line.
export function ThresholdLines({ thresholds, y, x0, x1 }) {
  return (
    <g>
      {THRESHOLD_KEYS.map((k) => {
        const t = thresholds[k];
        if (est(t) == null) return null;
        const color = `var(--thr-${k})`;
        return (
          <g key={k}>
            {t.lo != null && t.hi != null && [1, -1].map((s) => (
              <rect key={s} x={x0} width={x1 - x0} y={Math.min(y(s * t.lo), y(s * t.hi))}
                    height={Math.abs(y(t.lo) - y(t.hi))} style={{ fill: color, opacity: 0.07 }} />
            ))}
            {[1, -1].map((s) => (
              <line key={s} x1={x0} x2={x1} y1={y(s * t.est)} y2={y(s * t.est)}
                    style={{ stroke: color }} strokeDasharray="4 4" strokeWidth={1.2}>
                <title>{`${s < 0 ? "−" : ""}${THRESHOLD_NAMES[k]} ${t.est.toFixed(1)}%`}</title>
              </line>
            ))}
          </g>
        );
      })}
      <line x1={x0} x2={x1} y1={y(0)} y2={y(0)} style={{ stroke: "var(--ink)" }} strokeWidth={1} />
    </g>
  );
}

export function Empty({ children }) {
  return <p className="chart__empty">{children}</p>;
}
