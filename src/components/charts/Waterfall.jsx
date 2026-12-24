// Waterfall: one bar per participant, sorted by % change, colored by the highest
// threshold reached (output$r_waterfall_plot in app_v7.R).
import { scaleBand, scaleLinear } from "d3-scale";
import { BANDS, bandOf, mean, sd } from "../../lib/thresholds.js";
import { labelFor } from "../../lib/filters.js";
import { AxisLeft, BAND_VARS, ChartFrame, Empty, Legend, ThresholdLines, bandLabel, fmtPct, fmtVal,
         useTooltip, useWidth } from "./common.jsx";

export function participantLines(p, labels, unit = "") {
  return [
    `Pre ${fmtVal(p.pre)} → Post ${fmtVal(p.post)}${unit ? ` ${unit}` : ""}`,
    `${labelFor(labels, "sex", p.sex)} · ${labelFor(labels, "age", p.age_group)}`,
    `${labelFor(labels, "freq", p.freq)} per week · ${labelFor(labels, "rx", p.rx)}`,
  ];
}

export default function Waterfall({ outcome, rows, filterNote, labels }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  if (!rows.length) return <Empty>No participants match this filter combination.</Empty>;

  const t = outcome.thresholds;
  const data = [...rows].sort((a, b) => b.pct - a.pct).map((p) => ({ ...p, band: bandOf(p.pct, t) }));
  const present = BANDS.filter((b) => data.some((d) => d.band === b));
  const pcts = data.map((d) => d.pct);

  const m = { top: 10, right: 12, bottom: 12, left: 62 }, height = 400;
  const ext = [Math.min(0, ...pcts), Math.max(0, ...pcts)];
  const y = scaleLinear().domain(ext).nice(6).range([height - m.bottom, m.top]);
  const x = scaleBand().domain(data.map((d) => d.pid)).range([m.left, width - m.right]).paddingInner(0.1);
  const sdv = sd(pcts);

  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="Waterfall of individual % change"
      subtitle={`n = ${data.length}  ·  mean ${fmtPct(mean(pcts), true)} (SD ${Number.isNaN(sdv) ? "NA" : sdv.toFixed(1)})  ·  ${filterNote}`}
      legend={<Legend items={present.map((b) => ({ key: b, label: bandLabel(b, outcome.label), color: BAND_VARS[b] }))} />}>
      <svg width={width} height={height} className="svg">
        <AxisLeft scale={y} x={m.left} x1={width - m.right} yMid={(height - m.bottom + m.top) / 2}
                  title="% change from baseline" />
        <ThresholdLines thresholds={t} y={y} x0={m.left} x1={width - m.right} />
        <g className={tooltip.tip ? "has-hover" : ""}>
          {data.map((d) => (
            <rect key={d.pid} x={x(d.pid)} width={Math.max(x.bandwidth(), 0.5)}
                  y={Math.min(y(d.pct), y(0))} height={Math.max(Math.abs(y(d.pct) - y(0)), 0.5)}
                  style={{ fill: BAND_VARS[d.band] }}
                  className={tooltip.tip?.id === d.pid ? "is-hover" : ""}
                  {...tooltip.tipProps([`${fmtPct(d.pct, true)}  ${bandLabel(d.band, outcome.label)}`,
                                        ...participantLines(d, labels, outcome.unit)], d.pid)} />
          ))}
        </g>
      </svg>
    </ChartFrame>
  );
}
