// Dependency-free, server-rendered charts (plain SVG + CSS). No client
// bundle, no chart library — keeps the dashboard fast and the build simple.
import { formatCurrency } from "@/lib/utils";

export type BarDatum = {
  label: string;
  value: number;
  count: number;
  color: string; // hex, e.g. "#6366f1"
};

export function PipelineBarChart({ data }: { data: BarDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-3">
      {data.map((d) => {
        const pct = Math.round((d.value / max) * 100);
        return (
          <div key={d.label} className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-sm text-muted-foreground">
              {d.label}
            </span>
            <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-muted">
              <div
                className="h-full rounded-md transition-all"
                style={{
                  width: `${d.value === 0 ? 0 : Math.max(pct, 3)}%`,
                  backgroundColor: d.color,
                }}
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium tabular-nums">
                {d.count}
              </span>
            </div>
            <span className="w-24 shrink-0 text-right text-sm font-medium tabular-nums">
              {formatCurrency(d.value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export type DonutSegment = { label: string; value: number; color: string };

export function Donut({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  const radius = 60;
  const stroke = 22;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-6">
      <svg width="150" height="150" viewBox="0 0 150 150" className="shrink-0">
        <g transform="translate(75,75) rotate(-90)">
          <circle
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-muted"
            strokeWidth={stroke}
          />
          {total > 0 &&
            segments.map((seg) => {
              const frac = seg.value / total;
              const dash = frac * circumference;
              const el = (
                <circle
                  key={seg.label}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return el;
            })}
        </g>
        <text
          x="75"
          y="70"
          textAnchor="middle"
          className="fill-foreground text-lg font-semibold"
        >
          {centerValue}
        </text>
        <text
          x="75"
          y="88"
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          {centerLabel}
        </text>
      </svg>

      <ul className="space-y-2 text-sm">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-muted-foreground">{seg.label}</span>
            <span className="ml-auto font-medium tabular-nums">{seg.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
