import test from "node:test";
import assert from "node:assert/strict";
import { parseAnalysis } from "../src/lib/llm.mjs";

test("parses a valid structured LLM response", () => {
  const result = parseAnalysis(JSON.stringify({
    sentiment: "mixed",
    summary: "Fast delivery but damaged packaging.",
    topics: ["delivery", "packaging"]
  }));

  assert.equal(result.sentiment, "mixed");
  assert.deepEqual(result.topics, ["delivery", "packaging"]);
});

test("rejects invalid sentiment", () => {
  assert.throws(() => parseAnalysis(JSON.stringify({
    sentiment: "very good",
    summary: "Good",
    topics: ["quality"]
  })));
});

test("rejects malformed JSON", () => {
  assert.throws(() => parseAnalysis("{invalid"));
});

test("rejects missing topics", () => {
  assert.throws(() => parseAnalysis(JSON.stringify({
    sentiment: "positive",
    summary: "Good experience"
  })));
});
