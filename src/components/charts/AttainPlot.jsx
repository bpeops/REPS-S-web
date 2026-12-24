// % of participants reaching each threshold, by data set
// (output$r_attain_plot in app_v7.R).
import { scaleBand, scaleLinear } from "d3-scale";
import { mdcName } from "../../lib/thresholds.js";
import { AxisLeft, ChartFrame, Empty, Legend, useTooltip, useWidth } from "./common.jsx";

const ORDER = ["SWC 0.2", "SWC 0.5", "MCID", "MDC 95"];
const SETS = [
  ["All", "var(--attain-all)"],
  ["Test-Retest Best Attempt", "var(--attain-best)"],
  ["Test-Retest First Attempt", "var(--attain-first)"],
];

export default function AttainPlot({ outcome, rows }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  if (!rows.length) return <Empty>No percent-attaining data for this outcome.</Empty>;

  const sets = SETS.filter(([s]) => rows.some((r) => r.data_included === s));
  const name = (th) => (th === "MDC 95" ? mdcName(outcome.label) : th);
  const m = { top: 10, right: 12, bottom: 30, left: 62 }, height = 320;
  const x = scaleBand().domain(ORDER.filter((o) => rows.some((r) => r.threshold === o))).range([m.left, width - m.right]).padding(0.2);
  const x2 = scaleBand().domain(sets.map(([s]) => s)).range([0, x.bandwidth()]).padding(0.08);
  const y = scaleLinear().domain([0, Math.max(...rows.map((r) => r.pct_at_median))]).nice(6).range([height - m.bottom, m.top]);

  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="Percent of participants reaching each threshold"
                legend={<Legend items={sets.map(([s, c]) => ({ key: s, label: s, color: c }))} />}>
      <svg width={width} height={height} className="svg">
        <AxisLeft scale={y} x={m.left} x1={width - m.right} yMid={(height - m.bottom + m.top) / 2} title="% of participants" />
        {x.domain().map((th) => (
          <text key={th} x={x(th) + x.bandwidth() / 2} y={height - m.bottom + 18} textAnchor="middle" className="axis-label">{name(th)}</text>
        ))}
        {rows.filter((r) => x.domain().includes(r.threshold)).map((r) => {
          const id = `${r.threshold}|${r.data_included}`;
          return (
            <rect key={id} x={x(r.threshold) + x2(r.data_included)} width={x2.bandwidth()}
                  y={y(r.pct_at_median)} height={y(0) - y(r.pct_at_median)}
                  style={{ fill: sets.find(([s]) => s === r.data_included)[1] }}
                  className={tooltip.tip && tooltip.tip.id !== id ? "dim" : ""}
                  {...tooltip.tipProps([`${name(r.threshold)} · ${r.data_included}`,
                                        `${r.pct_at_median.toFixed(1)}% (n = ${r.n})`], id)} />
          );
        })}
      </svg>
    </ChartFrame>
  );
}
