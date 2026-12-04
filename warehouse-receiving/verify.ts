import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import preview from "./voiceos.integration.preview.json" with { type: "json" };
import manifest from "./voiceos.integration.json" with { type: "json" };
import invoice from "./data/invoice.json" with { type: "json" };
import { confirmationView, resultBlocks } from "./src/cards.ts";

const toolName = "record_receipt";
const fixture = preview.tools.record_receipt;
const rootDir = fileURLToPath(new URL(".", import.meta.url));
const { command, args } = manifest.runtime;
assert.equal(manifest.schemaVersion, 1);
assert.equal(preview.schemaVersion, 1);
assert.equal(manifest.runtime.kind, "local-mcp");
assert.equal(command, "bun");
assert.ok(args.length > 0, "В runtime отсутствует файл сервера");

const scratch = mkdtempSync(join(tmpdir(), "voiceos-receipt-"));
const ledgerPath = join(scratch, "receipts.json");
const client = new Client({ name: "warehouse-receiving-verify", version: "1.0.0" });
try {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [resolve(rootDir, args[0]), ...args.slice(1)],
    cwd: scratch,
    env: { WAREHOUSE_LEDGER_PATH: ledgerPath },
  });
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name), manifest.tools.map(tool => tool.name));
  const listed = tools.find(tool => tool.name === toolName);
  const declared = manifest.tools.find(tool => tool.name === toolName);
  assert.ok(declared && listed, "Инструмент приёмки должен быть объявлен и зарегистрирован");
  assert.deepEqual(declared.confirmation, confirmationView);
  assert.ok(listed.description?.trim(), "У инструмента отсутствует описание для модели");
  assert.equal(listed.description, declared.description);
  assert.deepEqual(listed.inputSchema, declared.inputSchema);
  assert.deepEqual(declared.inputSchema.properties.sku.enum, invoice.items.map(item => item.sku));

  async function verifyReceipt(input: typeof fixture.args, expectedShortage: number) {
    const result = await client.callTool({ name: toolName, arguments: input });
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.ok(Array.isArray(result.content), "MCP должен вернуть content");
    const text = result.content.find(item => item.type === "text");
    assert.ok(text && typeof text.text === "string", "VoiceOS ожидает MCP text с JSON");
    const data = JSON.parse(text.text);
    const expected = { ...input, expected: 5, shortage: expectedShortage };
    for (const [key, value] of Object.entries(expected)) assert.equal(data[key], value, key);
    const blocks = data._voiceos_glance?.blocks;
    assert.ok(Array.isArray(blocks), "Отсутствуют блоки карточки VoiceOS");
    assert.ok(blocks.length >= 1 && blocks.length <= 3, "Карточка VoiceOS должна содержать 1–3 блока");
    assert.equal(blocks.length, fixture.expectedGlanceBlocks);
    assert.deepEqual(blocks, resultBlocks(expected));
    assert.deepEqual(JSON.parse(readFileSync(ledgerPath, "utf8")), [{ invoice_id: "demo-001", ...expected }]);
  }

  await verifyReceipt(fixture.args, 1);
  await verifyReceipt(fixture.args, 1);
  await verifyReceipt({ ...fixture.args, received_total: 5 }, 0);
  const savedLedger = readFileSync(ledgerPath, "utf8");
  const rejected = await client.callTool({
    name: toolName,
    arguments: { ...fixture.args, received_total: 0, damaged_packaging: 1 },
  });
  assert.equal(rejected.isError, true, "Повреждённых упаковок не может быть больше полученных");
  assert.equal(readFileSync(ledgerPath, "utf8"), savedLedger);
  console.log("MCP OK: схема, карточка, запись, повтор, исправление и отказ при неверном числе.");
} finally {
  try {
    await client.close();
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
