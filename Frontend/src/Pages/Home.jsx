import React, { useState, useRef } from "react";
import { Icon } from "@iconify/react";
import QueryInterface from "../Components/QueryInterface";
import DataDisplay from "../Components/DataDisplay";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [steps, setSteps] = useState({
    selector: false,
    generator: false,
    executor: false,
    insights: false,
  });

  // Persists across renders — stores the session_id returned by the first query
  const sessionIdRef = useRef(null);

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
      const body = { query };

      // If we already have a session_id from a previous query, send it back
      // so the backend can retrieve the conversation history for this session.
      if (sessionIdRef.current) {
        body.session_id = sessionIdRef.current;
      }

      const response = await fetch("http://localhost:8000/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Analysis failed");
      }

      const data = await response.json();

      // Store the session_id for the next query
      if (data.session_id) {
        sessionIdRef.current = data.session_id;
      }

      setSteps({
        selector: true,
        generator: true,
        executor: true,
        insights: true,
      });
      console.log(data);
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Call this to start a brand-new conversation (e.g. a "New Chat" button)
  const handleNewSession = () => {
    sessionIdRef.current = null;
    setResults(null);
    setError(null);
    setSteps({
      selector: false,
      generator: false,
      executor: false,
      insights: false,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950">
      <main className="max-w-7xl mx-auto px-6 py-12 space-y-16">
        {/* Hero Section */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1]">
            Query your data in{" "}
            <span className="text-zinc-500">plain English.</span>
          </h1>
          <p className="text-zinc-400 text-lg md:text-xl leading-relaxed">
            Talk2Data uses a multi-agent architecture to transform natural
            language into verified SQL insights with transparent data sources.
          </p>

          {/* New session button — only shown once a session has started */}
          {sessionIdRef.current && (
            <button
              onClick={handleNewSession}
              className="mt-2 px-4 py-1.5 rounded-full border border-zinc-700 text-xs text-zinc-400 hover:border-zinc-500 hover:text-zinc-200 transition-colors"
            >
              Start new conversation
            </button>
          )}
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
                      icon: "material-symbols:shield-outline",
                      title: "Secure Execution",
                      desc: "Read-only database access with parameterized queries.",
                    },
                    {
                      icon: "tabler:clock",
                      title: "Fast Responses",
                      desc: "Optimized query execution and semantic caching.",
                    },
                    {
                      icon: "mage:stack-fill",
                      title: "Multi-Agent",
                      desc: "Domain-specific agents for selection, generation, and insights.",
                    },
                  ].map((feature, i) => (
                    <div
                      key={i}
                      className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-900 space-y-4"
                    >
                      <Icon
                        className="text-zinc-500 text-3xl"
                        icon={feature.icon}
                      />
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
    </div>
  );
}
