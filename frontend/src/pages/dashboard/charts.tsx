import type { ReactNode } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DotItemDotProps, LabelProps, TooltipContentProps } from 'recharts';
import type { Dashboard } from '../../api/types';
import { money, monthLabel, shortMoney } from '../../lib/format';

type Months = Dashboard['months'];
type Month = Months[number];

const axis = { fontSize: 13, fill: 'var(--ink-muted)' };

/** Recharts fills in the tooltip props when it clones this element, so they are optional here. */
type MonthTooltipProps = Partial<Pick<TooltipContentProps<number, string>, 'active' | 'payload' | 'label'>> & {
  render: (month: Month) => ReactNode;
};

function MonthTooltip({ active, payload, label, render }: MonthTooltipProps) {
  const month: Month | undefined = payload?.[0]?.payload;
  if (!active || !month) return null;
  const key = String(label);
  return (
    <div className="chart-tooltip">
      <div className="muted">
        {monthLabel(key)} {key.slice(0, 4)}
      </div>
      {render(month)}
    </div>
  );
}

/** Revenue won per month: a Sea Green line with a fading fill, the latest full month labelled. */
export function RevenueChart({ months, height = 330 }: { months: Months; height?: number }) {
  const labelled = months.length - 2;
  return (
    <div
      role="img"
      aria-label={`Revenue won per month: ${months.map((m) => `${monthLabel(m.month)} ${shortMoney(m.revenue)}`).join(', ')}`}
    >
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={months} margin={{ top: 28, right: 16, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenue-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity={0.28} />
              <stop offset="1" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--divider)" />
          <XAxis
            dataKey="month"
            tickFormatter={monthLabel}
            tick={axis}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval={0}
          />
          <YAxis tickFormatter={shortMoney} tick={axis} axisLine={false} tickLine={false} width={56} tickCount={5} />
          <Tooltip
            cursor={{ stroke: 'var(--divider)' }}
            content={<MonthTooltip render={(m: Month) => <div className="num">{money(m.revenue)}</div>} />}
          />
          <Area
            type="linear"
            dataKey="revenue"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill="url(#revenue-fade)"
            isAnimationActive={false}
            dot={(p: DotItemDotProps) => (
              <circle
                key={p.index}
                cx={p.cx}
                cy={p.cy}
                r={p.index === labelled ? 5 : 3}
                fill="var(--surface)"
                stroke="var(--primary-ink)"
                strokeWidth={2}
              />
            )}
            activeDot={{ r: 5, fill: 'var(--surface)', stroke: 'var(--primary-ink)', strokeWidth: 2 }}
            label={(p: LabelProps) =>
              p.index === labelled ? (
                <text
                  key="label"
                  x={p.x}
                  y={Number(p.y) - 14}
                  textAnchor="middle"
                  fontSize={13}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink)"
                >
                  {shortMoney(Number(p.value))}
                </text>
              ) : (
                <g key={p.index} />
              )
            }
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Deals won and lost per month, Sea Green and Coral. */
export function ClosedChart({ months, height = 340 }: { months: Months; height?: number }) {
  return (
    <div
      role="img"
      aria-label={`Deals won and lost per month: ${months.map((m) => `${monthLabel(m.month)} ${m.won} won, ${m.lost} lost`).join('; ')}`}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={months} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barGap={2} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke="var(--divider)" />
          <XAxis
            dataKey="month"
            tickFormatter={(m) => monthLabel(m).slice(0, 1)}
            tick={axis}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval={0}
          />
          {/* One step of headroom above the busiest month, so a month with one deal doesn't look like a quiet month on a scale of 4. */}
          <YAxis
            allowDecimals={false}
            domain={[0, (dataMax: number) => Math.max(2, dataMax + 1)]}
            tick={axis}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip
            cursor={{ fill: 'var(--surface-sunken)' }}
            content={
              <MonthTooltip
                render={(m: Month) => (
                  <div>
                    <span className="num">{m.won}</span> won, <span className="num">{m.lost}</span> lost
                  </div>
                )}
              />
            }
          />
          <Bar
            dataKey="won"
            name="Won"
            fill="var(--primary)"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Bar
            dataKey="lost"
            name="Lost"
            fill="var(--tertiary)"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
