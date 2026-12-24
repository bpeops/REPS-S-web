// Threshold profile: posterior median (dot) and 95% CrI (bar) for each threshold
// (output$r_threshold_plot in app_v7.R).
import { scaleBand, scaleLinear } from "d3-scale";
import { THRESHOLD_KEYS, THRESHOLD_NAMES, mdcName } from "../../lib/thresholds.js";
import { AxisBottom, ChartFrame, useTooltip, useWidth } from "./common.jsx";

export default function ProfilePlot({ outcome }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  const rows = THRESHOLD_KEYS.map((k) => ({ k, t: outcome.thresholds[k],
    name: k === "mdc95" ? mdcName(outcome.label) : THRESHOLD_NAMES[k] }));
  const vals = rows.flatMap(({ t }) => (t ? [t.est, t.lo, t.hi] : [])).filter((v) => v != null);

  const m = { top: 8, right: 20, bottom: 48, left: 78 }, height = 250;
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.05 || 1;
  const x = scaleLinear().domain([lo - pad, hi + pad]).nice().range([m.left, width - m.right]);
  const y = scaleBand().domain(THRESHOLD_KEYS).range([m.top, height - m.bottom]).padding(0.4);

  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="Threshold estimates with 95% credible intervals">
      <svg width={width} height={height} className="svg">
        <AxisBottom scale={x} y={height - m.bottom} x0={m.left} x1={width - m.right} grid={height - m.top - m.bottom}
                    title="% change from baseline (posterior median, 95% CrI)" />
        {rows.map(({ k, t, name }) => {
          const cy = y(k) + y.bandwidth() / 2, color = `var(--thr-${k})`;
          const lines = [name, t?.est == null ? (t ? "failed QA" : "not modeled")
            : `${t.est.toFixed(1)}% (${t.lo?.toFixed(1)}–${t.hi?.toFixed(1)})`];
          return (
            <g key={k} {...tooltip.tipProps(lines, k)} className={tooltip.tip && tooltip.tip.id !== k ? "dim" : ""}>
              <text x={m.left - 10} y={cy} dy="0.32em" textAnchor="end" className="axis-label">{name}</text>
              {t?.lo != null && t?.hi != null &&
                <line x1={x(t.lo)} x2={x(t.hi)} y1={cy} y2={cy} style={{ stroke: color }} strokeWidth={7} opacity={0.35} strokeLinecap="round" />}
              {t?.est != null && <circle cx={x(t.est)} cy={cy} r={6} style={{ fill: color }} />}
              {t?.est == null && <text x={m.left + 6} y={cy} dy="0.32em" className="axis-label muted-fill">{t ? "Failed QA" : "Not modeled"}</text>}
              <rect x={m.left} width={Math.max(0, width - m.left - m.right)} y={y(k)} height={y.bandwidth()} fill="transparent" />
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
