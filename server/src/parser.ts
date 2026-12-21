export type Token =
  | { type: "number"; value: number }
  | { type: "op"; value: "+" | "-" | "*" | "/" }
  | { type: "paren"; value: "(" | ")" };

/** Cleans IEEE-754 floating-point noise (e.g. 0.1 + 0.2 -> 0.3). */
export function cleanFloat(value: number): number {
  return Number(value.toPrecision(15));
}

/** Tokenizes a math expression string safely without using eval(). */
export function tokenizeExpression(input: string): Token[] | { error: string } {
  const normalized = input
    .replaceAll("−", "-")
    .replaceAll("×", "*")
    .replaceAll("÷", "/");

  const tokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if ((ch >= "0" && ch <= "9") || ch === ".") {
      const start = i;
      let dotCount = 0;
      while (
        i < normalized.length &&
        ((normalized[i] >= "0" && normalized[i] <= "9") || normalized[i] === ".")
      ) {
        if (normalized[i] === ".") dotCount++;
        i++;
      }
      const raw = normalized.slice(start, i);
      if (dotCount > 1 || raw === ".") {
        return { error: `Invalid number "${raw}" in expression.` };
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        return { error: `Number "${raw}" is out of range.` };
      }
      tokens.push({ type: "number", value: num });
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }

    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }

    return { error: `Unexpected character "${ch}" in expression.` };
  }

  return tokens;
}

/** Evaluates a tokenized arithmetic expression respecting *, / before +, -. */
export function evaluateTokens(tokens: Token[]): { result: number } | { error: string } {
  if (tokens.length === 0) {
    return { error: "Expression cannot be empty." };
  }

  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token | undefined => tokens[pos++];

  function parseExpression(): { result: number } | { error: string } {
    let left = parseTerm();
    if ("error" in left) return left;

    while (true) {
      const tok = peek();
      if (tok?.type !== "op" || (tok.value !== "+" && tok.value !== "-")) {
        break;
      }
      consume();
      const right = parseTerm();
      if ("error" in right) return right;

      left = {
        result: tok.value === "+" ? left.result + right.result : left.result - right.result,
      };
    }

    return left;
  }

  function parseTerm(): { result: number } | { error: string } {
    let left = parseFactor();
    if ("error" in left) return left;

    while (true) {
      const tok = peek();
      if (tok?.type !== "op" || (tok.value !== "*" && tok.value !== "/")) {
        break;
      }
      consume();
      const right = parseFactor();
      if ("error" in right) return right;

      if (tok.value === "/" && right.result === 0) {
        return { error: "Cannot divide by zero." };
      }

      left = {
        result: tok.value === "*" ? left.result * right.result : left.result / right.result,
      };
    }

    return left;
  }

  function parseFactor(): { result: number } | { error: string } {
    const tok = peek();
    if (!tok) {
      return { error: "Incomplete expression." };
    }

    if (tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume();
      const inner = parseFactor();
      if ("error" in inner) return inner;
      return { result: tok.value === "-" ? -inner.result : inner.result };
    }

    if (tok.type === "paren" && tok.value === "(") {
      consume();
      const inner = parseExpression();
      if ("error" in inner) return inner;
      const closing = consume();
      if (closing?.type !== "paren" || closing.value !== ")") {
        return { error: "Mismatched parentheses in expression." };
      }
      return inner;
    }

    if (tok.type === "number") {
      consume();
      return { result: tok.value };
    }

    return { error: "Invalid expression syntax." };
  }

  const outcome = parseExpression();
  if ("error" in outcome) return outcome;

  if (pos < tokens.length) {
    return { error: "Invalid expression syntax." };
  }

  return outcome;
}
