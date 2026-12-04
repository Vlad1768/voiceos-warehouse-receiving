import { expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportCsv, makeCsv } from "../tools/export-csv";

const mugs = { sku: "mugs", expected: 5, received_total: 4, shortage: 1, damaged_packaging: 1 };

test("две позиции, кириллица, числа и экранирование", () => {
  const text = makeCsv([mugs, { ...mugs, sku: 'Чашки; "XL"' }], new Map([["mugs", "Кружки"]]));
  expect(text.charCodeAt(0)).toBe(0xfeff);
  expect(text.split("\r\n").slice(1)).toEqual(['"Кружки";5;4;1;1', '"Чашки; ""XL""";5;4;1;1', ""]);
});

test("повторная выгрузка сохраняет исходную ведомость", async () => {
  const dir = await mkdtemp(join(tmpdir(), "receipt-export-"));
  try {
    const input = join(dir, "ledger.json");
    const output = join(dir, "report.csv");
    const original = JSON.stringify([mugs]);
    await writeFile(input, original);
    await exportCsv(input, output);
    await exportCsv(input, output);
    expect(await readFile(output, "utf8")).toBe(makeCsv([mugs]));
    await expect(exportCsv(input, input)).rejects.toThrow("отдельный файл");
    expect(await readFile(input, "utf8")).toBe(original);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
