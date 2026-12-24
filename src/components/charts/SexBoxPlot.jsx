// Trainer chart: % change by sex as Tukey box plots (median, IQR, 1.5 × IQR
// whiskers, as ggplot2::geom_boxplot) over every participant as a jittered dot
// colored by band. Replaces v7's mean column, which hid the spread when
// changes were negative or skewed. The mean and its 95% CI are a diamond marker.
import { scaleBand, scaleLinear } from "d3-scale";
import { BANDS, bandOf, boxStats, summarize } from "../../lib/thresholds.js";
import { AxisLeft, BAND_VARS, ChartFrame, Empty, Legend, ThresholdLines, bandLabel, fmtPct,
         useTooltip, useWidth } from "./common.jsx";
import { participantLines } from "./Waterfall.jsx";

const SEXES = [["F", "Female"], ["M", "Male"]];

// Stable horizontal jitter in [-1, 1] from the participant code, so dots keep
// their place when filters change.
function jitter(pid) {
  let h = 2166136261;
  for (let i = 0; i < pid.length; i++) h = Math.imul(h ^ pid.charCodeAt(i), 16777619);
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

export default function SexBoxPlot({ outcome, rows, filterNote, labels }) {
  const [ref, width] = useWidth();
  const tooltip = useTooltip();
  const t = outcome.thresholds;
  const groups = SEXES.map(([code, name]) => {
    const d = rows.filter((r) => r.sex === code).map((p) => ({ ...p, band: bandOf(p.pct, t) }));
    const pcts = d.map((p) => p.pct);
    return { code, name, d, s: d.length ? summarize(pcts, t) : null, b: d.length ? boxStats(pcts) : null };
  }).filter((g) => g.d.length);
  if (!groups.length) return <Empty>No participants match this filter combination.</Empty>;

  const all = groups.flatMap((g) => g.d);
  const present = BANDS.filter((b) => all.some((p) => p.band === b));
  const vals = [0, ...all.map((p) => p.pct)];
  const m = { top: 10, right: 12, bottom: 44, left: 62 }, height = 440;
  const x = scaleBand().domain(groups.map((g) => g.code)).range([m.left, width - m.right]).padding(0.25);
  const y = scaleLinear().domain([Math.min(...vals), Math.max(...vals)]).nice(6).range([height - m.bottom, m.top]);
  const boxW = Math.min(x.bandwidth() * 0.5, 140);
  const dim = (id) => tooltip.tip && tooltip.tip.id !== id;

  return (
    <ChartFrame widthRef={ref} tooltip={tooltip} label="Relative change by sex (box plots)" subtitle={filterNote}
      legend={<Legend items={[...present.map((b) => ({ key: b, label: bandLabel(b, outcome.label), color: BAND_VARS[b] })),
                              { key: "mean", label: "Mean (95% CI)", color: "var(--ink)", shape: "diamond" }]} />}>
      <svg width={width} height={height} className="svg">
        <AxisLeft scale={y} x={m.left} x1={width - m.right} yMid={(height - m.bottom + m.top) / 2} title="Relative change (%)" />
        <ThresholdLines thresholds={t} y={y} x0={m.left} x1={width - m.right} />
        {groups.map(({ code, name, d, s, b }) => {
          const cx = x(code) + x.bandwidth() / 2, id = `box-${code}`, half = boxW / 2;
          const ci = Number.isFinite(s.lo) ? `${fmtPct(s.lo, true)} to ${fmtPct(s.hi, true)}` : "n/a (n = 1)";
          const boxTip = [`${name} · n = ${s.n}`, `Median ${fmtPct(b.median, true)} · IQR ${fmtPct(b.q1, true)} to ${fmtPct(b.q3, true)}`,
                          `Whiskers ${fmtPct(b.lower, true)} to ${fmtPct(b.upper, true)}${b.outliers ? ` · ${b.outliers} beyond` : ""}`,
                          `Mean ${fmtPct(s.mean, true)} (95% CI ${ci})`];
          return (
            <g key={code}>
              {d.map((p) => (
                <circle key={p.pid} cx={cx + jitter(p.pid) * x.bandwidth() * 0.4} cy={y(p.pct)} r={3}
                        style={{ fill: BAND_VARS[p.band] }} opacity={dim(p.pid) ? 0.15 : 0.55}
                        {...tooltip.tipProps([`${fmtPct(p.pct, true)}  ${bandLabel(p.band, outcome.label)}`,
                                              ...participantLines(p, labels, outcome.unit)], p.pid)} />
              ))}
              <g className={dim(id) ? "dim" : ""} {...tooltip.tipProps(boxTip, id)}>
                {/* whiskers */}
                <g style={{ stroke: "var(--ink)" }} strokeWidth={1.5}>
                  <line x1={cx} x2={cx} y1={y(b.q3)} y2={y(b.upper)} />
                  <line x1={cx} x2={cx} y1={y(b.q1)} y2={y(b.lower)} />
                  <line x1={cx - half * 0.35} x2={cx + half * 0.35} y1={y(b.upper)} y2={y(b.upper)} />
                  <line x1={cx - half * 0.35} x2={cx + half * 0.35} y1={y(b.lower)} y2={y(b.lower)} />
                </g>
                {/* box: translucent so the dots stay readable underneath */}
                <rect x={cx - half} width={boxW} y={y(b.q3)} height={Math.max(1, y(b.q1) - y(b.q3))} rx={3}
                      style={{ fill: "var(--box-fill)", stroke: "var(--ink)" }} strokeWidth={1.5} />
                <line x1={cx - half} x2={cx + half} y1={y(b.median)} y2={y(b.median)}
                      style={{ stroke: "var(--ink)" }} strokeWidth={3} />
                {/* mean ± 95% CI */}
                {Number.isFinite(s.lo) && <line x1={cx + half + 12} x2={cx + half + 12} y1={y(s.lo)} y2={y(s.hi)}
                                                style={{ stroke: "var(--ink)" }} strokeWidth={1.5} />}
                <path d={`M${cx + half + 12},${y(s.mean) - 6}l6,6l-6,6l-6,-6z`}
                      style={{ fill: "var(--paper)", stroke: "var(--ink)" }} strokeWidth={1.5} />
                <rect x={cx - half - 4} width={boxW + 30} y={y(b.upper)} height={Math.max(1, y(b.lower) - y(b.upper))} fill="transparent" />
              </g>
              <text x={cx} y={height - m.bottom + 18} textAnchor="middle" className="axis-label axis-label--strong">{name}</text>
              <text x={cx} y={height - m.bottom + 34} textAnchor="middle" className="axis-label">n = {s.n}</text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
