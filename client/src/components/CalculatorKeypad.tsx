import type { OperatorSymbol } from "../types";

interface CalculatorKeypadProps {
  expression: string;
  evaluatedExpr: string;
  loading: boolean;
  error: string | null;
  onClear: () => void;
  onBackspace: () => void;
  onToggleSign: () => void;
  onParen: (paren: "(" | ")") => void;
  onOperator: (op: OperatorSymbol) => void;
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onEquals: () => void;
}

const NUM_BTN =
  "h-14 rounded-2xl bg-slate-800 text-lg font-medium text-white transition hover:bg-slate-700 active:scale-95 disabled:opacity-50";
const FN_BTN =
  "h-14 rounded-2xl bg-slate-700/80 text-base font-semibold text-slate-200 transition hover:bg-slate-600 active:scale-95 disabled:opacity-50";
const OP_BTN =
  "h-14 rounded-2xl bg-indigo-600 text-xl font-semibold text-white transition hover:bg-indigo-500 active:scale-95 disabled:opacity-50";
const PAREN_BTN =
  "h-10 rounded-xl bg-slate-800/80 font-mono text-base font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95 disabled:opacity-50";

export function CalculatorKeypad({
  expression,
  evaluatedExpr,
  loading,
  error,
  onClear,
  onBackspace,
  onToggleSign,
  onParen,
  onOperator,
  onDigit,
  onDecimal,
  onEquals,
}: CalculatorKeypadProps) {
  const displaySizeClass =
    expression.length > 26
      ? "text-xl"
      : expression.length > 14
        ? "text-2xl"
        : "text-4xl";

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
      {/* Screen */}
      <div className="mb-4 flex min-h-[116px] flex-col justify-end rounded-2xl bg-slate-950 px-4 py-3 text-right">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-wider text-indigo-400">
            {loading ? "Calculating..." : ""}
          </span>
          <span className="min-h-[20px] break-all font-mono text-xs text-slate-400">
            {evaluatedExpr}
          </span>
        </div>
        <div
          className={`mt-1 break-words font-mono font-semibold leading-tight tracking-tight text-white ${displaySizeClass}`}
        >
          {expression}
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Parentheses */}
      <div className="mb-2.5 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => onParen("(")} className={PAREN_BTN}>
          (
        </button>
        <button type="button" onClick={() => onParen(")")} className={PAREN_BTN}>
          )
        </button>
      </div>

      {/* 4x5 Keypad Grid */}
      <div className="grid grid-cols-4 gap-2.5">
        <button type="button" onClick={onClear} className={FN_BTN}>
          C
        </button>
        <button type="button" onClick={onBackspace} className={FN_BTN}>
          ⌫
        </button>
        <button type="button" onClick={onToggleSign} className={FN_BTN}>
          ±
        </button>
        <button type="button" onClick={() => onOperator("÷")} className={OP_BTN}>
          ÷
        </button>

        {["7", "8", "9"].map((d) => (
          <button key={d} type="button" onClick={() => onDigit(d)} className={NUM_BTN}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => onOperator("×")} className={OP_BTN}>
          ×
        </button>

        {["4", "5", "6"].map((d) => (
          <button key={d} type="button" onClick={() => onDigit(d)} className={NUM_BTN}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => onOperator("−")} className={OP_BTN}>
          −
        </button>

        {["1", "2", "3"].map((d) => (
          <button key={d} type="button" onClick={() => onDigit(d)} className={NUM_BTN}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => onOperator("+")} className={OP_BTN}>
          +
        </button>

        <button type="button" onClick={() => onDigit("0")} className={`${NUM_BTN} col-span-2`}>
          0
        </button>
        <button type="button" onClick={onDecimal} className={NUM_BTN}>
          .
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onEquals}
          className="h-14 rounded-2xl bg-emerald-600 text-xl font-semibold text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-50"
        >
          =
        </button>
      </div>
    </section>
  );
}
