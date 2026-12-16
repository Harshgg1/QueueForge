import test from "node:test";
import assert from "node:assert/strict";
import { cleanCsv } from "../src/services/csv.clean";

test("keeps the first exact row and measures missing cells after cleanup", () => {
    const report = cleanCsv(Buffer.from('\uFEFFname,value\r\n"A,B",2\r\n"A,B",2\r\n"two\nlines",4\r\nC,\r\n'));
    assert.equal(report.totalRows, 4);
    assert.equal(report.cleanedRows, 3);
    assert.equal(report.duplicatesRemoved, 1);
    assert.equal(report.missingValues, 1);
    assert.deepEqual(report.columns[1], { name: "value", missing: 1, min: 2, max: 4, mean: 3 });
    assert.equal(report.output.toString(), 'name,value\n"A,B",2\n"two\nlines",4\nC,\n');
});

test("escapes formulas and preserves negative numbers", () => {
    const report = cleanCsv(Buffer.from("label,num\n=1+2,-3"));
    assert.equal(report.output.toString(), "label,num\n'=1+2,-3\n");
});

test("rejects missing headers, invalid rows and oversized tables", () => {
    for (const input of ["", "a,b\n1", 'a\n"unclosed', "a,".repeat(256) + "b"]) {
        assert.throws(() => cleanCsv(Buffer.from(input)));
    }
});
