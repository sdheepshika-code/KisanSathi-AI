import type { DayForecastPoint } from '../../types/agri';

export function MinimalPriceLineChart({
  data,
  strokeColor = '#C85A32',
}: {
  data: DayForecastPoint[];
  strokeColor?: string;
}) {
  const width = 520;
  const height = 170;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const prices = data.map((d) => d.priceInr);
  const minP = Math.max(0, Math.floor(Math.min(...prices) * 0.85));
  const maxP = Math.max(minP + 2, Math.ceil(Math.max(...prices) * 1.1));

  const xAt = (idx: number) =>
    padLeft + (idx / Math.max(1, data.length - 1)) * plotW;
  const yAt = (val: number) =>
    padTop + plotH - ((val - minP) / Math.max(1, maxP - minP)) * plotH;

  const points = data.map((pt, i) => `${xAt(i)},${yAt(pt.priceInr)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto"
      role="img"
      aria-label="7-day mandi price trend line chart"
    >
      {[0, 0.5, 1].map((frac) => {
        const y = padTop + plotH * frac;
        const label = Math.round(maxP - (maxP - minP) * frac);
        return (
          <g key={frac}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E5E7EB"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="11"
              fill="#6B7280"
              className="font-mono"
            >
              ₹{label}
            </text>
          </g>
        );
      })}

      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />

      {data.map((pt, i) => {
        const cx = xAt(i);
        const cy = yAt(pt.priceInr);
        return (
          <g key={pt.day}>
            <circle
              cx={cx}
              cy={cy}
              r="3.5"
              fill="#FFFFFF"
              stroke={strokeColor}
              strokeWidth="2"
            />
            <text
              x={cx}
              y={height - 6}
              textAnchor="middle"
              fontSize="11"
              fill="#6B7280"
            >
              {pt.day}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
