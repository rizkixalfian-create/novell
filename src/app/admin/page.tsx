"use client";

import { useEffect, useState } from "react";
import { Activity, Database, Server, Shield } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface HealthData {
  app: string;
  version: string;
  status: string;
  runtime: string;
  sources: Record<string, string>;
  database: string;
  aiService: string;
  timestamp: string;
}

export default function AdminPage() {
  const { library, comments } = useApp();
  const [health, setHealth] = useState<HealthData | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((j) => {
        if (j?.success) setHealth(j.data);
      })
      .catch(() => {});
  }, []);

  const totalComments = Object.values(comments).reduce((acc, arr) => acc + arr.length, 0);

  return (
    <div className="space-y-6 py-4">
      <div className="glass-strong rounded-3xl p-6 flex items-center gap-3">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-2xl"
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
        >
          <Shield className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Monitoring API terpusat, sumber data, database, dan aktivitas pengguna
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass rounded-2xl p-5 space-y-1">
          <Activity className="h-4 w-4" style={{ color: "var(--success)" }} />
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Status API</p>
          <p className="text-xl font-bold uppercase">{health?.status || "Loading..."}</p>
        </div>

        <div className="glass rounded-2xl p-5 space-y-1">
          <Database className="h-4 w-4" style={{ color: "var(--accent)" }} />
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Database</p>
          <p className="text-sm font-bold">{health?.database || "Memeriksa..."}</p>
        </div>

        <div className="glass rounded-2xl p-5 space-y-1">
          <Server className="h-4 w-4" style={{ color: "var(--warning)" }} />
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>AI GPU Service</p>
          <p className="text-sm font-bold">{health?.aiService || "Memeriksa..."}</p>
        </div>

        <div className="glass rounded-2xl p-5 space-y-1">
          <Shield className="h-4 w-4" style={{ color: "var(--accent)" }} />
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Library / Komentar</p>
          <p className="text-xl font-bold">
            {library.length} / {totalComments}
          </p>
        </div>
      </div>

      {health && (
        <div className="glass rounded-3xl p-6 space-y-3">
          <h2 className="text-base font-bold">Sumber Data Aktif</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(health.sources).map(([key, val]) => (
              <div key={key} className="glass-subtle rounded-2xl p-4">
                <p className="text-xs font-bold uppercase" style={{ color: "var(--accent)" }}>
                  {key}
                </p>
                <p className="mt-1 text-sm">{val}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
