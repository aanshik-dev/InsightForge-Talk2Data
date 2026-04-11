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
    if (
      !insights ||
      insights.chartType === "none" ||
      !insights.chartConfig ||
      !data?.length
    )
      return null;
    const { xAxis, yAxis } = insights.chartConfig;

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
              />
              <YAxis
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                }}
              />
              <Bar dataKey={yAxis} fill="#f4f4f5" radius={[4, 4, 0, 0]} />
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
              />
              <YAxis
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                }}
              />
              <Line
                type="monotone"
                dataKey={yAxis}
                stroke="#f4f4f5"
                strokeWidth={2}
              />
            </LineChart>
          ) : (
            <PieChart>
              <Pie
                data={data}
                dataKey={yAxis}
                nameKey={xAxis}
                outerRadius={80}
                fill="#8884d8"
                label
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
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
            <div className="bg-zinc-800/50 px-6 py-3 border-b border-zinc-800 flex items-center gap-2">
              <Info className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold text-zinc-400 uppercase">
                Analysis Summary
              </span>
            </div>
            <div className="p-6">
              <p className="text-zinc-100 text-lg">{insights?.summary}</p>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="bg-zinc-800/50 px-6 py-3 border-b border-zinc-800 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold text-zinc-400 uppercase">
                SQL
              </span>
            </div>
            <div className="p-6">
              <code className="text-zinc-400 text-sm font-mono">{sql}</code>
            </div>
          </div>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="bg-zinc-800/50 px-6 py-3 border-b border-zinc-800 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-zinc-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase">
              Insights
            </span>
          </div>
          <div className="p-6 space-y-4">
            {insights?.insights.map((text, i) => (
              <div key={i} className="flex gap-3 text-sm text-zinc-300">
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 mt-1.5 shrink-0" />
                {text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {renderChart()}

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="bg-zinc-800/50 px-6 py-3 border-b border-zinc-800 flex justify-between">
          <span className="text-xs font-semibold text-zinc-400 uppercase">
            Raw Data
          </span>
          <span className="text-[10px] text-zinc-500">{data?.length} rows</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                {data?.length > 0 &&
                  Object.keys(data[0]).map((k) => (
                    <th
                      key={k}
                      className="px-6 py-4 text-zinc-500 uppercase text-[10px]"
                    >
                      {k}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {data?.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-zinc-900/50 hover:bg-zinc-800/30"
                >
                  {Object.values(row).map((v, j) => (
                    <td key={j} className="px-6 py-4 text-zinc-300 font-mono">
                      {v?.toString()}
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
