import assert from "node:assert/strict";
import test from "node:test";
import { transactionLifecycleFromStoredStatus } from "genlayer-js/types";
import { finalizedAssessmentError } from "../../src/studio.ts";

test("a finalized leader return does not override validator disagreement", () => {
  const lifecycle = transactionLifecycleFromStoredStatus("FINALIZED", 2);
  assert.equal(lifecycle.outcome, "undetermined");
  assert.match(finalizedAssessmentError({ lifecycle, txExecutionResultName: "FINISHED_WITH_RETURN" }), /did not accept/);
});

test("assessment state is checked only after finalized agreement and successful execution", () => {
  const lifecycle = transactionLifecycleFromStoredStatus("FINALIZED", 1);
  assert.equal(finalizedAssessmentError({ lifecycle, txExecutionResultName: "FINISHED_WITH_RETURN" }), null);
  assert.match(finalizedAssessmentError({ lifecycle, txExecutionResultName: "FINISHED_WITH_ERROR" }), /successful execution could not be verified/);
  assert.match(finalizedAssessmentError({ txExecutionResultName: "FINISHED_WITH_RETURN" }), /outcome could not be verified/);
});
