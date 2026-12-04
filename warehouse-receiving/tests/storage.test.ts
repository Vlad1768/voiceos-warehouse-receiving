import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { recordReceipt } from "../src/storage.ts";

const mugs = { sku: "mugs", received_total: 4, damaged_packaging: 1 };

function fixture(run: (directory: string, ledgerPath: string) => void) {
  const directory = mkdtempSync(join(tmpdir(), "receiving-"));
  try {
    run(directory, join(directory, "receipts.json"));
  } finally {
    rmSync(directory, { recursive: true });
  }
}

test("records a shortage, handles repeats and replaces the result on correction", () => {
  fixture((_directory, ledgerPath) => {
    const paths = { ledgerPath };
    const result = { ...mugs, expected: 5, shortage: 1 };
    assert.deepEqual(recordReceipt(mugs, paths), result);
    recordReceipt(mugs, paths);
    assert.deepEqual(JSON.parse(readFileSync(ledgerPath, "utf8")), [
      { invoice_id: "demo-001", ...result },
    ]);

    const correction = recordReceipt({ ...mugs, received_total: 5 }, paths);
    assert.equal(correction.shortage, 0);
    assert.deepEqual(JSON.parse(readFileSync(ledgerPath, "utf8")), [
      { invoice_id: "demo-001", ...correction },
    ]);
  });
});

test("keeps separate rows for each invoice and SKU and clamps overages to zero shortage", () => {
  fixture((directory, ledgerPath) => {
    recordReceipt(mugs, { ledgerPath });
    const plates = recordReceipt({ ...mugs, sku: "plates", received_total: 10 }, { ledgerPath });
    assert.equal(plates.shortage, 0);

    const invoicePath = join(directory, "alternate.json");
    writeFileSync(invoicePath, JSON.stringify({
      invoice_id: "demo-002",
      items: [{ sku: "mugs", name: "Кружки", expected: 10 }],
    }));
    assert.equal(recordReceipt(mugs, { invoicePath, ledgerPath }).shortage, 6);
    const rows = JSON.parse(readFileSync(ledgerPath, "utf8"));
    assert.deepEqual(rows.map(({ invoice_id, sku }: { invoice_id: string; sku: string }) => [
      invoice_id, sku,
    ]), [["demo-001", "mugs"], ["demo-001", "plates"], ["demo-002", "mugs"]]);
  });
});

test("rejects invalid entries without changing the stored ledger", () => {
  fixture((_directory, ledgerPath) => {
    const paths = { ledgerPath };
    recordReceipt(mugs, paths);
    const before = readFileSync(ledgerPath, "utf8");
    assert.throws(() => recordReceipt({ ...mugs, sku: "unknown" }, paths), /SKU/);
    for (const invalid of [
      { received_total: -1 }, { received_total: 4.5 },
      { damaged_packaging: -1 }, { damaged_packaging: 1.5 }, { damaged_packaging: 5 },
    ]) {
      assert.throws(() => recordReceipt({ ...mugs, ...invalid }, paths), RangeError);
    }
    assert.equal(readFileSync(ledgerPath, "utf8"), before);
  });
});
