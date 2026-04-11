import React, { useState } from "react";
// import { Zap, Github } from "lucide-react";
import QueryInterface from "./Components/QueryInterface";
import DataDisplay from "./Components/DataDisplay";

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [steps, setSteps] = useState({
    selector: false,
    generator: false,
    executor: false,
    insights: false,
  });

  const handleQuery = async (query) => {
    setIsLoading(true);
    setError(null);
    setSteps({
      selector: true,
      generator: true,
      executor: false,
      insights: false,
    });

    try {
      const response = await fetch("http://localhost:8000/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Analysis failed");
      }

      setSteps({
        selector: true,
        generator: true,
        executor: true,
        insights: true,
      });
      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-900 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center">
              {/* <Zap className="w-5 h-5 text-zinc-950" /> */}
            </div>
            <span className="font-bold text-xl tracking-tight">TALKTODATA</span>
          </div>
          <div className="flex items-center gap-4">
            {/* <Github className="w-5 h-5 text-zinc-400" /> */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-full border border-zinc-800">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Engine Online
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-12">
        <section className="text-center space-y-4">
          <h1 className="text-5xl font-bold tracking-tight">
            Talk to your <span className="text-zinc-500">CSVs.</span>
          </h1>
          <p className="text-zinc-400 text-lg">
            Instant SQL insights from your datasets using Llama 3.
          </p>
        </section>

        <QueryInterface
          onQuery={handleQuery}
          isLoading={isLoading}
          steps={steps}
        />

        <div className="max-w-5xl mx-auto">
          {results && <DataDisplay {...results} />}
          {error && <DataDisplay error={error} />}
        </div>
      </main>
    </div>
  );
}
