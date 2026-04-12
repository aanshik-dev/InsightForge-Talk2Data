import React from "react";
import { Icon } from "@iconify/react";

export default function Documentation() {
  const sections = [
    {
      title: "System Architecture",
      icon: "solar:layers-minimalistic-bold-duotone",
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              step: "01",
              agent: "Table Selector",
              desc: "Identifies relevant tables using metadata embeddings to reduce query noise.",
            },
            {
              step: "02",
              agent: "SQL Generator",
              desc: "Translates natural language into precise, schema-aware SQLite queries.",
            },
            {
              step: "03",
              agent: "Execution Engine",
              desc: "Runs queries in a secure, read-only environment with parameterization.",
            },
            {
              step: "04",
              agent: "Insight Generator",
              desc: "Transforms raw data rows into narrative summaries and trend highlights.",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800"
            >
              <span className="text-xs font-mono text-zinc-500 mb-2 block">
                {item.step}
              </span>
              <h4 className="text-zinc-100 font-medium mb-1">{item.agent}</h4>
              <p className="text-sm text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: "Database Schema & Relationships",
      icon: "solar:database-bold-duotone",
      content: (
        <div className="space-y-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 text-sm">
                  <th className="pb-3 pr-4 font-medium">Table</th>
                  <th className="pb-3 pr-4 font-medium">Attributes</th>
                  <th className="pb-3 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-zinc-900">
                <tr>
                  <td className="py-4 pr-4 font-mono text-zinc-300">
                    customers
                  </td>
                  <td className="py-4 pr-4 text-zinc-500">
                    customer_id, name, age, job_type, region, segment, is_active
                  </td>
                  <td className="py-4 text-zinc-400">
                    Core demographic data and user segments (Platinum, Gold,
                    Silver).
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-mono text-zinc-300">
                    accounts
                  </td>
                  <td className="py-4 pr-4 text-zinc-500">
                    account_id, customer_id, type, balance, open_date, status
                  </td>
                  <td className="py-4 text-zinc-400">
                    Financial accounts linked to customers. Types: Savings,
                    Checking, CC.
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-mono text-zinc-300">
                    transactions
                  </td>
                  <td className="py-4 pr-4 text-zinc-500">
                    transaction_id, account_id, date, datetime, amount,
                    category, merchant
                  </td>
                  <td className="py-4 text-zinc-400">
                    Ledger of all movements. 'Salary' is income; others are
                    expenditure.
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-mono text-zinc-300">
                    support_tickets
                  </td>
                  <td className="py-4 pr-4 text-zinc-500">
                    ticket_id, customer_id, account_id, issue_type, sentiment,
                    resolution_time
                  </td>
                  <td className="py-4 text-zinc-400">
                    Customer service logs. Sentiment impacts account status
                    logic.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20">
            <h4 className="flex items-center gap-2 text-blue-400 text-sm font-semibold mb-2">
              <Icon icon="solar:link-bold" /> Relationship Logic
            </h4>
            <ul className="text-xs text-zinc-400 space-y-1 list-disc ml-4">
              <li>Transactions reach Customers via the Accounts table.</li>
              <li>
                Support Tickets use LEFT JOINs as account_id can be null (~22%).
              </li>
              <li>
                Data Dictionary is used for metadata reference only (never
                joined).
              </li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      title: "Core Techniques",
      icon: "solar:magic-stick-3-bold-duotone",
      content: (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Semantic Caching",
              desc: "Reduces latency by storing and retrieving similar NL queries.",
            },
            {
              title: "RAG Integration",
              desc: "Augments SQL generation with unstructured metadata context.",
            },
            {
              title: "Read-Only Isolation",
              desc: "Strict database roles ensure zero risk of data mutation.",
            },
          ].map((tech, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-900"
            >
              <h5 className="text-zinc-200 text-sm font-semibold mb-1">
                {tech.title}
              </h5>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {tech.desc}
              </p>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950 px-6 py-20">
      <div className="max-w-4xl mx-auto space-y-20">
        {/* Header */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-400">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-zinc-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-zinc-400"></span>
            </span>
            v1.0.0 Documentation
          </div>
          <h1 className="text-5xl font-bold tracking-tight">
            Technical <span className="text-zinc-500">Specifications.</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl">
            Deep dive into the Antigravity architecture, agent logic, and the
            underlying data structures powering Talk2Data.
          </p>
        </header>

        {/* Content Sections */}
        <div className="space-y-24">
          {sections.map((section, idx) => (
            <section key={idx} className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                  <Icon
                    icon={section.icon}
                    className="text-2xl text-zinc-400"
                  />
                </div>
                <h2 className="text-2xl font-semibold tracking-tight">
                  {section.title}
                </h2>
              </div>
              <div className="pl-2 border-l border-zinc-900 ml-6">
                {section.content}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
