import test from "node:test";
import assert from "node:assert/strict";
import { validateFeedback } from "../src/lib/validation.mjs";

test("accepts a valid feedback payload", () => {
  const result = validateFeedback({
    customerId: "customer-1",
    text: "Great product and quick delivery.",
    source: "web"
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.customerId, "customer-1");
  assert.equal(result.value.source, "web");
});

test("rejects missing customer ID", () => {
  const result = validateFeedback({ text: "Some feedback" });
  assert.equal(result.ok, false);
});

test("rejects empty feedback text", () => {
  const result = validateFeedback({ customerId: "customer-1", text: "  " });
  assert.equal(result.ok, false);
});

test("rejects feedback that exceeds the maximum length", () => {
  const result = validateFeedback({
    customerId: "customer-1",
    text: "x".repeat(5001)
  });
  assert.equal(result.ok, false);
});

test("defaults source when omitted", () => {
  const result = validateFeedback({
    customerId: "customer-1",
    text: "Useful feedback"
  });
  assert.equal(result.value.source, "unspecified");
});
