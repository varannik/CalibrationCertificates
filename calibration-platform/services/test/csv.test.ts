import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCsv, toCsv } from "../shared/csv";

describe("csv", () => {
  it("parses quotes, commas and line breaks", () => {
    const rows = parseCsv('tag,description\r\nPT-1,"Pressure, ""inlet""\nline 2"\r\n');
    assert.deepEqual(rows, [{ tag: "PT-1", description: 'Pressure, "inlet"\nline 2' }]);
  });

  it("quotes what needs quoting and defuses spreadsheet formulas", () => {
    assert.equal(toCsv([{ a: "x,y", b: "=SUM(A1)" }], ["a", "b"]), 'a,b\r\n"x,y",\'=SUM(A1)\r\n');
  });
});
