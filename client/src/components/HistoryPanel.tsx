import type { HistoryEntry } from "../types";

interface HistoryPanelProps {
  history: HistoryEntry[];
  onRefresh: () => void;
  onClearAll: () => void;
  onSelect: (entry: HistoryEntry) => void;
  onDelete: (id: number) => void;
}

export function HistoryPanel({
  history,
  onRefresh,
  onClearAll,
  onSelect,
  onDelete,
}: HistoryPanelProps) {
  return (
    <section className="flex flex-col rounded-3xl border border-slate-800 bg-slate-900 p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">
          History ({history.length})
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Refresh
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/10"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
          No calculations yet. Type an expression (e.g. 2 + 2 + 2) and press =.
        </div>
      ) : (
        <ul className="max-h-[340px] divide-y divide-slate-800 overflow-y-auto">
          {history.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="flex-1 break-words text-left font-mono text-sm text-slate-300 hover:text-white"
                title="Click to load result into calculator"
              >
                <span className="text-slate-400">{item.expression} = </span>
                <span className="font-semibold text-emerald-300">
                  {item.result}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
