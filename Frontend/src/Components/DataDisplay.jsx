import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { motion } from "framer-motion";
import { Terminal, Info, AlertCircle, Lightbulb, Table } from "lucide-react";

const COLORS = ["#f4f4f5", "#a1a1aa", "#71717a", "#52525b", "#3f3f46"];

export default function DataDisplay({ data, sql, insights, error }) {
  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-900/50 p-6 rounded-2xl flex items-start gap-4">
        <AlertCircle className="w-6 h-6 text-red-500 shrink-0" />
        <div>
          <h3 className="text-red-500 font-semibold mb-1">Query Error</h3>
          <p className="text-red-200/70 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    // Enhanced check to prevent empty graphs
    if (
      insights.chartType === "none" ||
      !insights.chartConfig ||
      data.length === 0
    )
      return null;

    const { xAxis, yAxis } = insights.chartConfig;

    // Final safety check: ensure the keys actually exist in the first row of data
    if (!data[0].hasOwnProperty(xAxis) || !data[0].hasOwnProperty(yAxis)) {
      return (
        <div className="mt-8 p-6 bg-zinc-900/30 rounded-2xl border border-zinc-800 text-center">
          <p className="text-zinc-500 text-sm italic">
            Data available, but schema mismatch for charting.
          </p>
        </div>
      );
    }

    return (
      <div className="h-80 w-full mt-8 bg-zinc-900/30 rounded-2xl p-6 border border-zinc-800">
        <ResponsiveContainer width="100%" height="100%">
          {insights.chartType === "bar" ? (
            <BarChart data={data}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                vertical={false}
              />
              <XAxis
                dataKey={xAxis}
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                dy={10} // Add some padding
              />
              <YAxis
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) =>
                  value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value
                }
              />
              <Tooltip
                // FIX 1: Change the cursor background to a dark zinc so it doesn't mix with white bars
                cursor={{ fill: "#27272a", opacity: 0.4 }}
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #3f3f46",
                  borderRadius: "12px",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)",
                }}
                itemStyle={{ color: "#f4f4f5" }}
              />
              <Bar
                dataKey={yAxis}
                fill="#f4f4f5"
                radius={[4, 4, 0, 0]}
                // FIX 2: Prevents single-value queries from becoming a giant white block
                maxBarSize={60}
              />
            </BarChart>
          ) : insights.chartType === "line" ? (
            <LineChart data={data}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                vertical={false}
              />
              <XAxis
                dataKey={xAxis}
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                dy={10}
              />
              <YAxis
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: "#3f3f46", strokeWidth: 2 }}
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #3f3f46",
                  borderRadius: "12px",
                }}
                itemStyle={{ color: "#f4f4f5" }}
              />
              <Line
                type="monotone"
                dataKey={yAxis}
                stroke="#f4f4f5"
                strokeWidth={3}
                dot={{
                  fill: "#f4f4f5",
                  r: 4,
                  strokeWidth: 2,
                  stroke: "#18181b",
                }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          ) : (
            <PieChart>
              <Pie
                data={data}
                dataKey={yAxis}
                nameKey={xAxis}
                cx="50%"
                cy="50%"
                innerRadius={60} // Optional: Donut chart looks cleaner in dark mode
                outerRadius={80}
                paddingAngle={5}
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                    stroke="#18181b"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #3f3f46",
                  borderRadius: "12px",
                }}
              />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    );
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="bg-zinc-800/50 px-6 py-3 border-bottom border-zinc-800 flex items-center gap-2">
              <Info className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Analysis Summary
              </span>
            </div>
            <div className="p-6">
              <p className="text-zinc-100 text-lg leading-relaxed">
                {insights.summary}
              </p>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="bg-zinc-800/50 px-6 py-3 border-bottom border-zinc-800 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Generated SQL
              </span>
            </div>
            <div className="p-6">
              <code className="text-zinc-400 text-sm font-mono block whitespace-pre-wrap">
                {sql}
              </code>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden h-fit">
          <div className="bg-zinc-800/50 px-6 py-3 border-bottom border-zinc-800 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-zinc-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Key Insights
            </span>
          </div>
          <div className="p-6 space-y-4">
            {insights.insights.map((insight, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 mt-2 shrink-0" />
                <p className="text-zinc-300 text-sm">{insight}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {renderChart()}

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="bg-zinc-800/50 px-6 py-3 border-bottom border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Table className="w-4 h-4 text-zinc-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Raw Data
            </span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">
            {data.length} rows returned
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800">
                {data.length > 0 &&
                  Object.keys(data[0]).map((key) => (
                    <th
                      key={key}
                      className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider"
                    >
                      {key}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {data.map((row, i) => (
                <tr key={i} className="hover:bg-zinc-800/30 transition-colors">
                  {Object.values(row).map((val, j) => (
                    <td
                      key={j}
                      className="px-6 py-4 text-sm text-zinc-300 font-mono"
                    >
                      {val?.toString() || "NULL"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
