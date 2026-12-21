import type { ApiLog } from "../types";

interface ApiInspectorProps {
  apiLog: ApiLog;
}

export function ApiInspector({ apiLog }: ApiInspectorProps) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-slate-400">
          Last API Call
        </span>
        {apiLog.status !== null && (
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono font-semibold ${
              apiLog.ok
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-rose-500/20 text-rose-300"
            }`}
          >
            HTTP {apiLog.status}
          </span>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-indigo-300">
          {apiLog.method} {apiLog.url}
          {apiLog.requestBody ? `\n\n${apiLog.requestBody}` : ""}
        </pre>
        <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-slate-200">
          {apiLog.responseBody}
        </pre>
      </div>
    </section>
  );
}
