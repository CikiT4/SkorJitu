import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface Bar_ { name: string; contribution: number }

export default function ShapChart({ data }: { data: Bar_[] }) {
  return (
    <figure className="chart">
      <ResponsiveContainer width="100%" height={data.length * 44 + 40}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <XAxis type="number" tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />
          <ReferenceLine x={0} stroke="#14213d" />
          <Tooltip />
          <Bar dataKey="contribution" isAnimationActive={false}>
            {data.map((d) => <Cell key={d.name} fill={d.contribution > 0 ? "#a72b2b" : "#2438a8"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <figcaption>Red bars push the model toward higher risk. Blue bars push it lower. Units are the model's internal output, not percentages.</figcaption>
    </figure>
  );
}
