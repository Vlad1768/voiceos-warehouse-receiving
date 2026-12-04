import { readFile, writeFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const fields = ["expected", "received_total", "shortage", "damaged_packaging"] as const;

export function makeCsv(rows: unknown, names = new Map<string, string>()): string {

  if (!Array.isArray(rows)) throw new Error("Ожидается массив позиций ведомости.");
  const lines = ["Товар;По накладной;Получено;Недостача;С повреждённой упаковкой"];
  for (const row of rows) {
    if (!row || typeof row.sku !== "string" || !row.sku.trim() ||
        fields.some(key => !Number.isSafeInteger(row[key]) || row[key] < 0)) {
      throw new Error("Некорректная позиция ведомости.");
    }
    const name = names.get(row.sku) ?? row.sku;
    const safeName = /^[\s]*[=+@-]|^[\t\r\n]/.test(name) ? "'" + name : name;
    lines.push(['"' + safeName.replaceAll('"', '""') + '"', ...fields.map(key => row[key])].join(";"));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export async function exportCsv(input: string, output: string) {
  const source = await stat(input, { bigint: true });
  const target = await stat(output, { bigint: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (resolve(input) === resolve(output) || (target && source.dev === target.dev && source.ino === target.ino)) {
    throw new Error("Выберите отдельный файл для CSV.");
  }
  const invoiceFile = await readFile(join(dirname(input), "invoice.json"), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  const names = new Map<string, string>();
  if (invoiceFile) {
    for (const item of JSON.parse(invoiceFile.replace(/^\uFEFF/, "")).items) names.set(item.sku, item.name);
  }
  const csv = makeCsv(JSON.parse((await readFile(input, "utf8")).replace(/^\uFEFF/, "")), names);
  await writeFile(output, csv, "utf8");
}

if (import.meta.main) {
  try {
    const [input, output] = Bun.argv.slice(2);
    if (!input || !output) throw new Error("bun tools/export-csv.ts <ведомость.json> <выгрузка.csv>");
    await exportCsv(input, output);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
