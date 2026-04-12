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
        <p className="text-zinc-500 text-sm italic">Data available, but schema mismatch for charting.</p>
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
              tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
            />
            <Tooltip
              // FIX 1: Change the cursor background to a dark zinc so it doesn't mix with white bars
              cursor={{ fill: '#27272a', opacity: 0.4 }} 
              contentStyle={{
                backgroundColor: "#18181b",
                border: "1px solid #3f3f46",
                borderRadius: "12px",
                boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)"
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
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis dataKey={xAxis} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} dy={10} />
            <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ stroke: '#3f3f46', strokeWidth: 2 }}
              contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" }}
              itemStyle={{ color: "#f4f4f5" }}
            />
            <Line
              type="monotone"
              dataKey={yAxis}
              stroke="#f4f4f5"
              strokeWidth={3}
              dot={{ fill: "#f4f4f5", r: 4, strokeWidth: 2, stroke: "#18181b" }}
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
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="#18181b" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" }}
            />
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};