// MDC 95 by study: lollipop per study, dot area = retest pairs
// (output$r_lab_plot in app_v7.R).
import { scaleBand, scaleLinear, scaleSqrt } from "d3-scale";
import { AxisBottom, ChartFrame, Empty, useTooltip, useWidth } from "./common.jsx";

export default function LabPlot({ rows }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  if (!rows.length) return <Empty>No per-study retest data for this outcome.</Empty>;

  const data = [...rows].sort((a, b) => b.mdc95_pct - a.mdc95_pct);
  const m = { top: 8, right: 28, bottom: 48, left: 78 };
  const height = Math.max(200, 44 * data.length + m.top + m.bottom);
  const x = scaleLinear().domain([0, Math.max(...data.map((d) => d.mdc95_pct))]).nice().range([m.left, width - m.right]);
  const y = scaleBand().domain(data.map((d) => d.study)).range([m.top, height - m.bottom]).padding(0.3);
  const r = scaleSqrt().domain([0, Math.max(...data.map((d) => d.retest_pairs))]).range([0, 11]);

  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="MDC 95 by study"
                subtitle="Dot area is proportional to the number of test–retest pairs.">
      <svg width={width} height={height} className="svg">
        <AxisBottom scale={x} y={height - m.bottom} x0={m.left} x1={width - m.right} grid={height - m.top - m.bottom}
                    title="MDC 95 (% of expected value)" />
        {data.map((d) => {
          const cy = y(d.study) + y.bandwidth() / 2;
          return (
            <g key={d.study} {...tooltip.tipProps([d.study, `MDC 95 ${d.mdc95_pct}% · ${d.retest_pairs} pairs`,
                                                   `Learning effect ${d.learning_effect_pct}%`], d.study)}
               className={tooltip.tip && tooltip.tip.id !== d.study ? "dim" : ""}>
              <text x={m.left - 10} y={cy} dy="0.32em" textAnchor="end" className="axis-label">{d.study}</text>
              <line x1={x(0)} x2={x(d.mdc95_pct)} y1={cy} y2={cy} style={{ stroke: "var(--ink-20)" }} strokeWidth={1.5} />
              <circle cx={x(d.mdc95_pct)} cy={cy} r={Math.max(3, r(d.retest_pairs))} style={{ fill: "var(--accent)" }} />
              <rect x={m.left} width={Math.max(0, width - m.left - m.right)} y={y(d.study)} height={y.bandwidth()} fill="transparent" />
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
