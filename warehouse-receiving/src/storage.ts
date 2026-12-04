import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

type ReceiptInput = {
  sku: string;
  received_total: number;
  damaged_packaging: number;
};

type ReceiptSummary = ReceiptInput & {
  expected: number;
  shortage: number;
};

type ReceiptRow = ReceiptSummary & { invoice_id: string };

type Invoice = {
  invoice_id: string;
  items: Array<{ sku: string; name: string; expected: number }>;
};

type StoragePaths = {
  invoicePath?: string;
  ledgerPath?: string;
};

const demoInvoice = fileURLToPath(new URL("../data/invoice.json", import.meta.url));
const demoLedger = fileURLToPath(new URL("../data/receipts.json", import.meta.url));

function readLedger(path: string): ReceiptRow[] {
  let data: string;
  try {
    data = readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const rows = JSON.parse(data);
  if (!Array.isArray(rows)) throw new Error("Ведомость должна содержать массив строк");
  return rows;
}

function writeLedger(path: string, rows: ReceiptRow[]): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporaryPath = path + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(temporaryPath, JSON.stringify(rows, null, 2) + "\n", { flag: "wx" });
    renameSync(temporaryPath, path);
  } catch (error) {
    try {
      unlinkSync(temporaryPath);
    } catch {
      // Keep the original write error if the temporary file cannot be removed.
    }
    throw error;
  }
}

export function recordReceipt(
  { sku, received_total, damaged_packaging }: ReceiptInput,
  { invoicePath = demoInvoice, ledgerPath = demoLedger }: StoragePaths = {},
): ReceiptSummary {
  if (!Number.isSafeInteger(received_total) || received_total < 0) {
    throw new RangeError("Количество полученных коробок должно быть целым и неотрицательным");
  }
  if (!Number.isSafeInteger(damaged_packaging) || damaged_packaging < 0 ||
      damaged_packaging > received_total) {
    throw new RangeError("Число повреждённых упаковок должно быть целым от нуля до числа полученных");
  }

  const invoice: Invoice = JSON.parse(readFileSync(invoicePath, "utf8"));
  const item = invoice.items.find((position) => position.sku === sku);
  if (!item) throw new Error("Неизвестный SKU: " + sku);

  const summary = {
    sku,
    expected: item.expected,
    received_total,
    shortage: Math.max(0, item.expected - received_total),
    damaged_packaging,
  };
  const rows = readLedger(ledgerPath);
  const row = { invoice_id: invoice.invoice_id, ...summary };
  const index = rows.findIndex((entry) => entry.invoice_id === row.invoice_id && entry.sku === sku);
  if (index === -1) rows.push(row);
  else rows[index] = row;

  writeLedger(ledgerPath, rows);
  return summary;
}
