'use client';

import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Panel } from '@/features/admin/kit';

export interface Point {
  label: string;
  value: number;
  name?: string;
}

const HUE = 'var(--chart)';
/** Validated order for adjacent slices; the legend carries the names, so colour is never alone. */
const SLICES = ['#257de0', '#199e70', '#c98500', '#008300', '#8a63d2'];
const axis = {
  stroke: 'var(--line-strong)',
  tick: { fill: 'var(--muted)', fontSize: 12 },
  tickLine: false,
};
const grid = <CartesianGrid stroke="var(--line)" vertical={false} />;

function Frame({
  title,
  data,
  height = 240,
  children,
}: {
  title: string;
  data: Point[];
  height?: number;
  children: ReactNode;
}) {
  return (
    <Panel title={title}>
      <div className="grid gap-3">
        {data.length === 0 || data.every((d) => d.value === 0) ? (
          <p className="text-muted">Nothing recorded for this selection.</p>
        ) : (
          <>
            <div style={{ height }} aria-hidden="true">
              {children}
            </div>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm text-brand">
                Show the numbers
              </summary>
              <table className="w-full text-sm">
                <caption className="sr-only">{title}</caption>
                <thead className="sr-only">
                  <tr>
                    <th>Item</th>
                    <th>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((d, i) => (
                    <tr key={i} className="border-t border-line">
                      <th scope="row" className="py-1 text-left font-normal">
                        {d.name ? `${d.name}, ${d.label}` : d.label}
                      </th>
                      <td className="py-1 text-right tabular-nums">{d.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </div>
    </Panel>
  );
}

export function Trend({ title, data, area }: { title: string; data: Point[]; area?: boolean }) {
  const shared = [
    <XAxis key="x" dataKey="label" {...axis} minTickGap={24} />,
    <YAxis key="y" allowDecimals={false} width={36} {...axis} axisLine={false} />,
    <Tooltip key="t" />,
  ];
  return (
    <Frame title={title} data={data}>
      <ResponsiveContainer>
        {area ? (
          <AreaChart data={data} accessibilityLayer={false}>
            {grid}
            {shared}
            <Area
              dataKey="value"
              name="Members"
              stroke={HUE}
              strokeWidth={2}
              fill={HUE}
              fillOpacity={0.12}
              isAnimationActive={false}
            />
          </AreaChart>
        ) : (
          <LineChart data={data} accessibilityLayer={false}>
            {grid}
            {shared}
            <Line
              dataKey="value"
              name="Present"
              stroke={HUE}
              strokeWidth={2}
              dot={{ r: 4, fill: HUE }}
              isAnimationActive={false}
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </Frame>
  );
}

export function Bars({
  title,
  data,
  horizontal,
}: {
  title: string;
  data: Point[];
  horizontal?: boolean;
}) {
  return (
    <Frame title={title} data={data} height={horizontal ? Math.max(140, data.length * 36) : 240}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout={horizontal ? 'vertical' : 'horizontal'}
          margin={{ right: 32 }}
          accessibilityLayer={false}
        >
          {horizontal ? (
            <>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="label" width={130} {...axis} axisLine={false} />
            </>
          ) : (
            <>
              {grid}
              <XAxis dataKey="label" {...axis} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} width={36} {...axis} axisLine={false} />
            </>
          )}
          <Tooltip cursor={{ fill: 'var(--surface)' }} />
          <Bar
            dataKey="value"
            name="Count"
            fill={HUE}
            maxBarSize={horizontal ? 18 : 40}
            radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            isAnimationActive={false}
          >
            {horizontal && (
              <LabelList dataKey="value" position="right" fill="var(--ink)" fontSize={12} />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}

export function Donut({ title, data }: { title: string; data: Point[] }) {
  return (
    <Frame title={title} data={data} height={200}>
      <div className="flex h-full items-center gap-4">
        <div className="h-full min-w-0 flex-1">
          <ResponsiveContainer>
            <PieChart accessibilityLayer={false}>
              <Pie
                rootTabIndex={-1}
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius="55%"
                outerRadius="90%"
                paddingAngle={2}
                stroke="var(--bg)"
                isAnimationActive={false}
              >
                {data.map((d, i) => (
                  <Cell key={d.label} fill={SLICES[i % SLICES.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="grid gap-1 text-sm">
          {data.map((d, i) => (
            <li key={d.label} className="flex items-center gap-2">
              <span
                className="size-3 rounded-full"
                style={{ background: SLICES[i % SLICES.length] }}
              />
              {d.label}: {d.value}
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}
