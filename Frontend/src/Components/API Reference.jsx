import React from "react";
import { Icon } from "@iconify/react";

export default function APIReference() {
  const endpoints = [
    {
      method: "POST",
      path: "/api/analyze",
      desc: "The core intelligence endpoint. Processes natural language, manages multi-agent orchestration, and returns SQL + Insights.",
      payload: {
        query: "string (e.g., 'Show me total balance by region')",
        session_id: "string | null (for conversation history)",
      },
      response:
        "Returns session_id, raw data, columns, generated SQL, and AI insights.",
    },
    {
      method: "GET",
      path: "/api/session/{session_id}",
      desc: "Retrieves the full conversation history and metadata for a specific user session.",
      response: "Returns session_id, turn count, and history array.",
    },
    {
      method: "DELETE",
      path: "/api/session/{session_id}",
      desc: "Purges session data from the in-memory store to start a fresh context.",
      response: "{ 'cleared': 'uuid' }",
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950 px-6 py-20">
      <div className="max-w-4xl mx-auto space-y-16">
        {/* Header */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-medium text-blue-400">
            <Icon icon="solar:api-bold-duotone" /> REST API Documentation
          </div>
          <h1 className="text-5xl font-bold tracking-tight">
            Backend <span className="text-zinc-500">Integration.</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl">
            Detailed specifications for the Talk2Data FastAPI backend, including
            endpoint signatures and LLM provider constraints.
          </p>
        </header>

        {/* Endpoints Section */}
        <section className="space-y-8">
          <h2 className="text-2xl font-semibold flex items-center gap-3">
            <Icon
              icon="solar:round-alt-arrow-right-bold-duotone"
              className="text-zinc-500"
            />
            Endpoints
          </h2>
          <div className="space-y-6">
            {endpoints.map((ep, i) => (
              <div
                key={i}
                className="group p-6 rounded-2xl bg-zinc-900/30 border border-zinc-900 hover:border-zinc-700 transition-all"
              >
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span
                    className={`px-2 py-1 rounded text-xs font-bold ${
                      ep.method === "POST"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : ep.method === "GET"
                          ? "bg-blue-500/10 text-blue-400"
                          : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {ep.method}
                  </span>
                  <code className="text-zinc-300 font-mono text-sm">
                    {ep.path}
                  </code>
                </div>
                <p className="text-zinc-400 text-sm mb-4 leading-relaxed">
                  {ep.desc}
                </p>

                {ep.payload && (
                  <div className="mb-4">
                    <p className="text-[10px] uppercase tracking-widest text-zinc-600 font-bold mb-2">
                      Request Body
                    </p>
                    <pre className="p-3 rounded-lg bg-black/40 text-xs text-zinc-500 font-mono border border-zinc-800">
                      {JSON.stringify(ep.payload, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Infrastructure / Groq Section */}
        <section className="space-y-8">
          <h2 className="text-2xl font-semibold flex items-center gap-3">
            <Icon icon="solar:cpu-bold-duotone" className="text-zinc-500" />
            LLM Infrastructure
          </h2>
          <div className="p-8 rounded-3xl bg-gradient-to-br from-zinc-900 to-black border border-zinc-800">
            <div className="flex items-center gap-4 mb-6">
              <Icon
                icon="simple-icons:groq"
                className="text-4xl text-orange-500"
              />
              <div>
                <h3 className="text-xl font-bold">Groq LPU™ Inference</h3>
                <p className="text-sm text-zinc-500">
                  Real-time processing via Groq Free Tier
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-zinc-200 font-medium">
                  <Icon
                    icon="solar:bolt-circle-bold"
                    className="text-orange-400"
                  />
                  Models Used
                </div>
                <ul className="space-y-3">
                  <li className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                    <span className="text-zinc-400">Llama-3.1-8b-Instant</span>
                    <span className="text-zinc-500 font-mono text-xs">
                      Selector/SQL Agent
                    </span>
                  </li>
                  <li className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                    <span className="text-zinc-400">
                      Llama-3.3-70b-Versatile
                    </span>
                    <span className="text-zinc-500 font-mono text-xs">
                      Insight Agent
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4 p-4 rounded-xl bg-orange-500/5 border border-orange-500/10">
                <div className="flex items-center gap-2 text-orange-400 font-medium text-sm">
                  <Icon icon="solar:danger-triangle-bold" /> Rate Limits (Free
                  Tier)
                </div>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-2 bg-black/40 rounded-lg">
                    <p className="text-xs text-zinc-500">Instant</p>
                    <p className="text-lg font-bold">30 RPM</p>
                  </div>
                  <div className="p-2 bg-black/40 rounded-lg">
                    <p className="text-xs text-zinc-500">Versatile</p>
                    <p className="text-lg font-bold">30 RPM</p>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-600 italic">
                  *Rate limits apply to Requests Per Minute (RPM) and Tokens Per
                  Minute (TPM).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Technical Footer */}
        <footer className="pt-12 border-t border-zinc-900 flex justify-between items-center text-xs text-zinc-600">
          <p>Built with FastAPI & SQLite (In-Memory)</p>
          <p>Antigravity 2026</p>
        </footer>
      </div>
    </div>
  );
}
