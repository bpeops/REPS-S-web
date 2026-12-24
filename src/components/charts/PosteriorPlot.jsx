// Prior vs posterior density of each model's headline quantity, one panel per
// model with its own scales (output$r_posterior_plot in app_v7.R).
import { scaleLinear } from "d3-scale";
import { area } from "d3-shape";
import { mdcName } from "../../lib/thresholds.js";
import { AxisBottom, ChartFrame, Empty, Legend, useTooltip, useWidth } from "./common.jsx";

// Panel order as in v7 (facet_wrap sorts the model names).
const MODELS = [["MCID", () => "MCID"], ["MDC", (label) => mdcName(label)], ["SWC", () => "SWC 0.5"]];
const FILL = { Prior: "var(--prior)", Posterior: "var(--accent)" };

export default function PosteriorPlot({ outcome, curves }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  const panels = MODELS.map(([model, name]) => ({ model, name: name(outcome.label),
    curves: ["Prior", "Posterior"].map((s) => curves.find((c) => c.model === model && c.source === s)).filter(Boolean) }))
    .filter((p) => p.curves.length);
  if (!panels.length) return <Empty>No posterior draws available for this outcome.</Empty>;

  const m = { top: 24, right: 16, bottom: 26, left: 16 }, ph = 150;
  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="Prior and posterior densities"
                subtitle="A posterior much narrower than its prior means the pooled data were informative."
                legend={<Legend items={["Prior", "Posterior"].map((s) => ({ key: s, label: s, color: FILL[s] }))} />}>
      {panels.map((p) => {
        const xs = p.curves.flatMap((c) => c.x), ys = p.curves.flatMap((c) => c.y);
        const x = scaleLinear().domain([Math.min(...xs), Math.max(...xs)]).range([m.left, width - m.right]);
        const y = scaleLinear().domain([0, Math.max(...ys)]).range([ph - m.bottom, m.top]);
        const path = area().x((d) => x(d[0])).y0(y(0)).y1((d) => y(d[1]));
        return (
          <svg key={p.model} width={width} height={ph + 18} className="svg panel">
            <text x={m.left} y={14} className="panel__title">{p.name}</text>
            <AxisBottom scale={x} y={ph - m.bottom} x0={m.left} x1={width - m.right} ticks={6} />
            {p.curves.map((c) => {
              const id = `${p.model}|${c.source}`;
              return (
                <path key={c.source} d={path(c.x.map((v, i) => [v, c.y[i]]))}
                      style={{ fill: FILL[c.source] }} opacity={tooltip.tip && tooltip.tip.id !== id ? 0.25 : 0.6}
                      {...tooltip.tipProps([`${p.name} · ${c.source}`], id)} />
              );
            })}
            <text x={(m.left + width - m.right) / 2} y={ph + 12} textAnchor="middle" className="axis__title">% of expected value</text>
          </svg>
        );
      })}
    </ChartFrame>
  );
}
