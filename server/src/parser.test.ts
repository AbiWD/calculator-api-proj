import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanFloat, evaluateTokens, tokenizeExpression } from "./parser.js";

function evalExpr(input: string): { result: number } | { error: string } {
  const tokens = tokenizeExpression(input);
  if ("error" in tokens) return tokens;
  const outcome = evaluateTokens(tokens);
  if ("error" in outcome) return outcome;
  return { result: cleanFloat(outcome.result) };
}

describe("expression parser", () => {
  it("handles basic arithmetic", () => {
    assert.deepEqual(evalExpr("2 + 3"), { result: 5 });
    assert.deepEqual(evalExpr("10 - 4"), { result: 6 });
    assert.deepEqual(evalExpr("6 * 7"), { result: 42 });
    assert.deepEqual(evalExpr("20 / 4"), { result: 5 });
  });

  it("normalizes unicode operator symbols", () => {
    assert.deepEqual(evalExpr("(8 − 2) × 5 ÷ 3"), { result: 10 });
  });

  it("respects operator precedence", () => {
    assert.deepEqual(evalExpr("2 + 3 * 4"), { result: 14 });
    assert.deepEqual(evalExpr("10 - 6 / 2"), { result: 7 });
  });

  it("evaluates parentheses and nested groups", () => {
    assert.deepEqual(evalExpr("(2 + 3) * 4"), { result: 20 });
    assert.deepEqual(evalExpr("((10 - 2) / 4) * 3"), { result: 6 });
  });

  it("handles unary plus and minus", () => {
    assert.deepEqual(evalExpr("-5 + 3"), { result: -2 });
    assert.deepEqual(evalExpr("-(2 + 3)"), { result: -5 });
    assert.deepEqual(evalExpr("+4 * 2"), { result: 8 });
  });

  it("cleans floating-point precision noise", () => {
    assert.deepEqual(evalExpr("0.1 + 0.2"), { result: 0.3 });
    assert.deepEqual(evalExpr("1.5 * 0.2"), { result: 0.3 });
  });

  it("rejects divide by zero", () => {
    assert.deepEqual(evalExpr("10 / 0"), { error: "Cannot divide by zero." });
    assert.deepEqual(evalExpr("5 / (3 - 3)"), { error: "Cannot divide by zero." });
  });

  it("rejects empty and malformed expressions", () => {
    assert.deepEqual(evalExpr(""), { error: "Expression cannot be empty." });
    assert.deepEqual(evalExpr("   "), { error: "Expression cannot be empty." });
    assert.deepEqual(evalExpr("(2 + 3"), { error: "Mismatched parentheses in expression." });
    assert.deepEqual(evalExpr("2 +"), { error: "Incomplete expression." });
    assert.deepEqual(evalExpr("2 2"), { error: "Invalid expression syntax." });
    assert.deepEqual(evalExpr("1.2.3 + 1"), { error: 'Invalid number "1.2.3" in expression.' });
    assert.deepEqual(evalExpr(". + 1"), { error: 'Invalid number "." in expression.' });
    assert.deepEqual(evalExpr("2 & 3"), { error: 'Unexpected character "&" in expression.' });
  });
});
