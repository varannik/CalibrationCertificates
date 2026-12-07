import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeFacts, type InstrumentFact } from "../shared/planner";

const today = "2026-12-06"; // a Sunday
const rows = (n: number, due: string | null, cls = "P", cert = true): InstrumentFact[] =>
  Array.from({ length: n }, (_, i) => ({ tag: `${cls}-${due}-${i}`, class: cls, due_on: due, has_certificate: cert }));

describe("computeFacts", () => {
  const facts = computeFacts("holcim", today, [...rows(22, "2026-11-01"), ...rows(30, "2026-12-20"), ...rows(74, "2027-09-01")], 20);

  it("counts overdue and due-soon instruments", () => {
    assert.equal(facts.totals.instruments, 126);
    assert.equal(facts.totals.overdue, 22);
    assert.equal(facts.totals.due_30_days, 30);
  });

  it("offers only Mondays at least four weeks out", () => {
    assert.ok(facts.candidates.length > 0);
    for (const c of facts.candidates) {
      assert.equal(new Date(`${c.audit_on}T00:00:00Z`).getUTCDay(), 1);
      assert.ok(c.audit_on >= "2027-01-03");
    }
  });

  it("chooses a feasible date where every instrument is in calibration", () => {
    const chosen = facts.candidates.find((c) => c.audit_on === facts.computed_choice)!;
    assert.ok(chosen.feasible);
    assert.equal(chosen.readiness_with_plan_pct, 100);
    assert.ok(chosen.campaign.start >= today && chosen.campaign.end < chosen.audit_on);
  });

  it("never offers an infeasible date when a feasible one exists", () => {
    assert.ok(facts.candidates.every((c) => c.feasible));
  });

  it("plans toward the audit date a quality engineer entered", () => {
    const set = computeFacts("holcim", today, [...rows(22, "2026-11-01"), ...rows(30, "2026-12-20"), ...rows(74, "2027-09-01")], 20, "2027-03-22");
    assert.deepEqual(set.candidates.map((c) => c.audit_on), ["2027-03-22"]);
    assert.equal(set.computed_choice, "2027-03-22");
    assert.equal(set.candidates[0].must_calibrate, 52);
    assert.ok(set.candidates[0].campaign.end < "2027-03-22");
  });

  it("plans nothing until an audit date is entered, or when it has passed", () => {
    const facts = (on: string | null) => computeFacts("holcim", today, rows(10, "2027-01-10"), 20, on);
    assert.equal(facts(null).candidates.length, 0);
    assert.equal(facts(null).computed_choice, null);
    assert.equal(facts("2026-12-01").candidates.length, 0);
    assert.equal(facts(null).totals.instruments, 10);
  });

  it("handles a site with no instruments", () => {
    const empty = computeFacts("fujairah", today, [], 20);
    assert.equal(empty.totals.instruments, 0);
    assert.ok(empty.candidates.every((c) => c.must_calibrate === 0));
  });
});
