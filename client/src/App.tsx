import { useCallback, useEffect, useState } from "react";
import { ApiInspector } from "./components/ApiInspector";
import { CalculatorKeypad } from "./components/CalculatorKeypad";
import { HistoryPanel } from "./components/HistoryPanel";
import type { ApiLog, HistoryEntry, HttpMethod, OperatorSymbol } from "./types";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

const KEY_TO_OP: Record<string, OperatorSymbol> = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

const TRAILING_OP_RE = /\s[+−×÷]\s$/;

export default function App() {
  const [expression, setExpression] = useState("0");
  const [evaluatedExpr, setEvaluatedExpr] = useState("");
  const [justEvaluated, setJustEvaluated] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showInspector, setShowInspector] = useState(false);
  const [apiLog, setApiLog] = useState<ApiLog | null>(null);

  /** Shared fetch wrapper that handles network errors and records API traffic. */
  const callApi = useCallback(
    async <T extends { error?: string }>(
      method: HttpMethod,
      url: string,
      requestBody?: string,
    ): Promise<{ ok: boolean; status: number; data: T } | null> => {
      const init: RequestInit = { method };
      if (requestBody !== undefined) {
        init.headers = { "Content-Type": "application/json" };
        init.body = requestBody;
      }

      try {
        const response = await fetch(url, init);
        const data = (await response.json()) as T;

        setApiLog({
          method,
          url,
          requestBody,
          status: response.status,
          ok: response.ok,
          responseBody: JSON.stringify(data, null, 2),
        });

        return { ok: response.ok, status: response.status, data };
      } catch {
        setError(
          `Cannot reach API at ${API_BASE_URL}. Start the server with "npm run dev".`,
        );
        setApiLog({
          method,
          url,
          requestBody,
          status: null,
          ok: false,
          responseBody: "Network error (no HTTP response received)",
        });
        return null;
      }
    },
    [],
  );

  const loadHistory = useCallback(async () => {
    const res = await callApi<{ history?: HistoryEntry[]; error?: string }>(
      "GET",
      `${API_BASE_URL}/history`,
    );
    if (res?.ok && res.data.history) {
      setHistory(res.data.history);
    }
  }, [callApi]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleClear = useCallback(() => {
    setExpression("0");
    setEvaluatedExpr("");
    setJustEvaluated(false);
    setError(null);
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      if (loading) return;
      setError(null);

      if (justEvaluated) {
        setEvaluatedExpr("");
        setExpression(digit);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        if (prev === "0") return digit;
        // Replace a lone trailing "0" after space or "(" (e.g. "2 + 0" -> "2 + 5", "(0" -> "(5")
        if (/(?:^|\s|\()0$/.test(prev)) {
          return `${prev.slice(0, -1)}${digit}`;
        }
        return prev + digit;
      });
    },
    [justEvaluated, loading],
  );

  const handleDecimal = useCallback(() => {
    if (loading) return;
    setError(null);

    if (justEvaluated) {
      setEvaluatedExpr("");
      setExpression("0.");
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      if (TRAILING_OP_RE.test(prev) || prev.endsWith("(")) {
        return `${prev}0.`;
      }
      if (prev.endsWith(")")) return prev;
      const lastSegment = prev.split(/[\s(]/).pop() ?? "";
      if (lastSegment.includes(".")) return prev;
      return `${prev}.`;
    });
  }, [justEvaluated, loading]);

  const handleBackspace = useCallback(() => {
    if (loading) return;
    setError(null);

    if (justEvaluated) {
      setEvaluatedExpr("");
      setExpression("0");
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      if (TRAILING_OP_RE.test(prev)) {
        const next = prev.slice(0, -3);
        return next === "" ? "0" : next;
      }
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith("-"))) {
        return "0";
      }
      return prev.slice(0, -1);
    });
  }, [justEvaluated, loading]);

  const handleToggleSign = useCallback(() => {
    if (loading) return;
    setError(null);

    if (justEvaluated) {
      setEvaluatedExpr("");
      setJustEvaluated(false);
    }

    setExpression((prev) => {
      if (
        TRAILING_OP_RE.test(prev) ||
        prev === "0" ||
        prev.endsWith("(") ||
        prev.endsWith(")")
      ) {
        return prev;
      }
      const parts = prev.split(" ");
      const last = parts[parts.length - 1];
      if (!last || last === "0") return prev;
      parts[parts.length - 1] = last.startsWith("-") ? last.slice(1) : `-${last}`;
      return parts.join(" ");
    });
  }, [justEvaluated, loading]);

  const handleParen = useCallback(
    (paren: "(" | ")") => {
      if (loading) return;
      setError(null);

      if (justEvaluated) {
        if (paren === ")") return;
        setEvaluatedExpr("");
        setExpression("(");
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        if (paren === "(") {
          return prev === "0" ? "(" : `${prev}(`;
        }
        const openCount = (prev.match(/\(/g) ?? []).length;
        const closeCount = (prev.match(/\)/g) ?? []).length;
        if (
          openCount <= closeCount ||
          prev === "0" ||
          prev.endsWith("(") ||
          TRAILING_OP_RE.test(prev)
        ) {
          return prev;
        }
        return `${prev})`;
      });
    },
    [justEvaluated, loading],
  );

  const handleOperator = useCallback(
    (op: OperatorSymbol) => {
      if (loading) return;
      setError(null);

      if (justEvaluated) {
        setEvaluatedExpr("");
        setJustEvaluated(false);
      }

      setExpression((prev) => {
        if (TRAILING_OP_RE.test(prev)) {
          return `${prev.slice(0, -3)} ${op} `;
        }
        const cleaned = prev.endsWith(".") ? prev.slice(0, -1) : prev;
        return `${cleaned} ${op} `;
      });
    },
    [justEvaluated, loading],
  );

  const handleEquals = useCallback(async () => {
    if (loading) return;
    const trimmed = expression.trim();

    if (TRAILING_OP_RE.test(expression)) {
      return;
    }

    if (
      !trimmed.includes(" ") &&
      !trimmed.includes("(") &&
      !trimmed.includes(")")
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    const body = JSON.stringify({ expression: trimmed });
    const res = await callApi<{
      result?: number;
      entry?: HistoryEntry;
      error?: string;
    }>("POST", `${API_BASE_URL}/evaluate`, body);

    setLoading(false);
    if (!res) return;

    if (!res.ok) {
      setError(res.data.error ?? `Request failed with status ${res.status}`);
      return;
    }

    setEvaluatedExpr(`${trimmed} =`);
    setExpression(String(res.data.result ?? "0"));
    setJustEvaluated(true);

    if (res.data.entry) {
      setHistory((prev) => [res.data.entry!, ...prev]);
    }
  }, [callApi, expression, loading]);

  const handleDeleteOne = async (id: number) => {
    setError(null);
    const res = await callApi<{ deleted?: HistoryEntry; error?: string }>(
      "DELETE",
      `${API_BASE_URL}/history/${id}`,
    );
    if (res?.ok) {
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } else if (res) {
      setError(res.data.error ?? `Failed to delete entry #${id}`);
    }
  };

  const handleClearHistory = async () => {
    setError(null);
    const res = await callApi<{ deletedCount?: number; error?: string }>(
      "DELETE",
      `${API_BASE_URL}/history`,
    );
    if (res?.ok) {
      setHistory([]);
    }
  };

  const handleUseHistoryEntry = (entry: HistoryEntry) => {
    setError(null);
    setEvaluatedExpr(`${entry.expression} =`);
    setExpression(String(entry.result));
    setJustEvaluated(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === ".") {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === "(" || e.key === ")") {
        e.preventDefault();
        handleParen(e.key);
      } else if (e.key in KEY_TO_OP) {
        e.preventDefault();
        handleOperator(KEY_TO_OP[e.key]);
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        void handleEquals();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleBackspace,
    handleClear,
    handleDecimal,
    handleDigit,
    handleEquals,
    handleOperator,
    handleParen,
  ]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Calculator
            </h1>
            <p className="text-xs text-slate-400">
              Type a full calculation and press = to evaluate via your Express API.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInspector((v) => !v)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              showInspector
                ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
                : "border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
            }`}
          >
            {showInspector ? "Hide API Traffic" : "Show API Traffic"}
          </button>
        </header>

        <div className="grid gap-6 md:grid-cols-[340px_1fr]">
          <CalculatorKeypad
            expression={expression}
            evaluatedExpr={evaluatedExpr}
            loading={loading}
            error={error}
            onClear={handleClear}
            onBackspace={handleBackspace}
            onToggleSign={handleToggleSign}
            onParen={handleParen}
            onOperator={handleOperator}
            onDigit={handleDigit}
            onDecimal={handleDecimal}
            onEquals={() => void handleEquals()}
          />

          <HistoryPanel
            history={history}
            onRefresh={() => void loadHistory()}
            onClearAll={() => void handleClearHistory()}
            onSelect={handleUseHistoryEntry}
            onDelete={(id) => void handleDeleteOne(id)}
          />
        </div>

        {showInspector && apiLog && <ApiInspector apiLog={apiLog} />}
      </div>
    </main>
  );
}
