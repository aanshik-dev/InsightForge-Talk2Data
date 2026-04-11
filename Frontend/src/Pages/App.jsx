import React, { useState, useEffect } from "react";
import { Database, Zap, Shield, Clock, Github, Layers } from "lucide-react";
import QueryInterface from "./components/QueryInterface";
import DataDisplay from "./components/DataDisplay";

// import { getRelevantTables, generateSQL, generateInsights } from './lib/gemini';
import { getRelevantTables, generateSQL, generateInsights } from "./lib/groq";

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
    setResults(null);
    setSteps({
      selector: true,
      generator: false,
      executor: false,
      insights: false,
    });

    try {
      // Step 1: Table Selector
      const tables = await getRelevantTables(query);
      setSteps((s) => ({ ...s, generator: true }));

      // Step 2: SQL Generator
      const sql = await generateSQL(query, tables);
      setSteps((s) => ({ ...s, executor: true }));

      // Step 3: Execution Engine
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to execute query");
      }

      const { results: data } = await res.json();
      setSteps((s) => ({ ...s, insights: true }));

      // Step 4: Insight Generator
      const insights = await generateInsights(query, data);

      setResults({ data, sql, insights });
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-zinc-950" />
            </div>
            <span className="font-bold text-xl tracking-tight">
              ANTIGRAVITY
            </span>
            <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 text-[10px] font-bold rounded uppercase tracking-widest">
              v1.0
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a
              href="#"
              className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              Documentation
            </a>
            <a
              href="#"
              className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              API Reference
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <button className="p-2 text-zinc-400 hover:text-zinc-100 transition-colors">
              <Github className="w-5 h-5" />
            </button>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-full border border-zinc-800">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                System Online
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-16">
        {/* Hero Section */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1]">
            Query your data in{" "}
            <span className="text-zinc-500">plain English.</span>
          </h1>
          <p className="text-zinc-400 text-lg md:text-xl leading-relaxed">
            Antigravity uses a multi-agent architecture to transform natural
            language into verified SQL insights with transparent data sources.
          </p>
        </section>

        {/* Query Section */}
        <section className="space-y-12">
          <QueryInterface
            onQuery={handleQuery}
            isLoading={isLoading}
            steps={steps}
          />

          <div className="max-w-4xl mx-auto">
            {results ? (
              <DataDisplay {...results} />
            ) : error ? (
              <DataDisplay
                data={[]}
                sql=""
                insights={{ summary: "", insights: [], chartType: "none" }}
                error={error}
              />
            ) : (
              !isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      icon: Shield,
                      title: "Secure Execution",
                      desc: "Read-only database access with parameterized queries.",
                    },
                    {
                      icon: Clock,
                      title: "Fast Responses",
                      desc: "Optimized query execution and semantic caching.",
                    },
                    {
                      icon: Layers,
                      title: "Multi-Agent",
                      desc: "Domain-specific agents for selection, generation, and insights.",
                    },
                  ].map((feature, i) => (
                    <div
                      key={i}
                      className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-900 space-y-4"
                    >
                      <feature.icon className="w-6 h-6 text-zinc-500" />
                      <h3 className="font-semibold text-zinc-100">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-zinc-500 leading-relaxed">
                        {feature.desc}
                      </p>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-12 mt-24">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3 opacity-50">
            <Zap className="w-5 h-5" />
            <span className="font-bold tracking-tight">ANTIGRAVITY</span>
          </div>
          <p className="text-zinc-600 text-xs tracking-widest uppercase font-medium">
            © 2026 Antigravity Systems. Built for the Hackathon.
          </p>
          <div className="flex gap-6 text-zinc-500 text-xs font-medium uppercase tracking-widest">
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Terms
            </a>
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
