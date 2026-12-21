import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";

import { cleanFloat, evaluateTokens, tokenizeExpression } from "./parser.js";

const app = express();
const PORT = 3000;

// Allow our Vite React frontend (different port = different origin) to call this API.
app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"] }));

// Middleware that parses incoming JSON request bodies into req.body.
app.use(express.json());

/** Parses a query parameter (always a string in URLs) into a finite number, or null. */
function parseQueryNumber(value: unknown): number | null {
  // Reject non-strings and empty strings because Number("") silently becomes 0.
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Validates that a JSON body value is an actual finite number. */
function parseBodyNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

type OperationFn = (a: number, b: number) => { result: number } | { error: string };

const operations: Record<string, OperationFn> = {
  add: (a, b) => ({ result: a + b }),
  subtract: (a, b) => ({ result: a - b }),
  multiply: (a, b) => ({ result: a * b }),
  divide: (a, b) =>
    b === 0 ? { error: "Cannot divide by zero." } : { result: a / b },
};

const OP_SYMBOLS: Record<string, string> = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
};

interface HistoryEntry {
  id: number;
  expression: string;
  result: number;
  createdAt: string;
}

// Stored in memory for learning: restarting the server resets the array.
let nextHistoryId = 1;
const history: HistoryEntry[] = [];

/** Validates result finiteness, cleans float noise, records history, and responds. */
function recordAndRespond(
  res: Response,
  expression: string,
  rawResult: number,
): void {
  if (!Number.isFinite(rawResult)) {
    res.status(400).json({ error: "Result is out of numeric range." });
    return;
  }

  const result = cleanFloat(rawResult);
  const entry: HistoryEntry = {
    id: nextHistoryId++,
    expression,
    result,
    createdAt: new Date().toISOString(),
  };
  history.unshift(entry);

  res.json({ result, entry });
}

/** Validates inputs, runs a single binary operation, records history, and sends JSON. */
function sendCalculation(
  res: Response,
  opName: string,
  a: number | null,
  b: number | null,
): void {
  if (a === null || b === null) {
    res.status(400).json({ error: "Both 'a' and 'b' must be valid numbers." });
    return;
  }

  if (!Object.hasOwn(operations, opName)) {
    const allowed = Object.keys(operations).join(", ");
    res.status(400).json({ error: `Unsupported operation. Use one of: ${allowed}.` });
    return;
  }

  const outcome = operations[opName](a, b);
  if ("error" in outcome) {
    res.status(400).json(outcome);
    return;
  }

  recordAndRespond(res, `${a} ${OP_SYMBOLS[opName]} ${b}`, outcome.result);
}

// Style 1: GET endpoints with query parameters (e.g. GET /add?a=2&b=3)
for (const name of Object.keys(operations)) {
  app.get(`/${name}`, (req: Request, res: Response) => {
    sendCalculation(
      res,
      name,
      parseQueryNumber(req.query.a),
      parseQueryNumber(req.query.b),
    );
  });
}

// Style 2: POST endpoint for a single operation (e.g. { "a": 2, "b": 3, "op": "add" })
app.post("/calculate", (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ error: "Request body must be a JSON object." });
    return;
  }

  const op = typeof body.op === "string" ? body.op : "";
  sendCalculation(res, op, parseBodyNumber(body.a), parseBodyNumber(body.b));
});

// Style 3: POST endpoint for full chained expressions (e.g. { "expression": "2 + 2 + 2 + 2" })
app.post("/evaluate", (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown> | undefined;
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.expression !== "string"
  ) {
    res.status(400).json({ error: "Request body must include an 'expression' string." });
    return;
  }

  const trimmed = body.expression.trim();
  const tokens = tokenizeExpression(trimmed);
  if ("error" in tokens) {
    res.status(400).json(tokens);
    return;
  }

  const outcome = evaluateTokens(tokens);
  if ("error" in outcome) {
    res.status(400).json(outcome);
    return;
  }

  recordAndRespond(res, trimmed, outcome.result);
});

// History endpoints: GET (read), DELETE /history/:id (delete one), DELETE /history (clear all)
app.get("/history", (_req: Request, res: Response) => {
  res.json({ history });
});

app.delete("/history/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "History id must be a positive integer." });
    return;
  }

  const index = history.findIndex((item) => item.id === id);
  if (index === -1) {
    res.status(404).json({ error: "History entry not found." });
    return;
  }

  const [removed] = history.splice(index, 1);
  res.json({ deleted: removed });
});

app.delete("/history", (_req: Request, res: Response) => {
  const deletedCount = history.length;
  history.length = 0;
  res.json({ deletedCount });
});

// JSON 404 handler (replaces Express's default HTML 404 page).
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found." });
});

// JSON error handler for malformed JSON sent to express.json().
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Invalid JSON body." });
    return;
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(`Calculator API running at http://localhost:${PORT}`);
});
