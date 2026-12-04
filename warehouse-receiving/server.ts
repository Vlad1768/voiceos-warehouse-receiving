import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import invoice from "./data/invoice.json" with { type: "json" };
import { resultBlocks } from "./src/cards.ts";
import { recordReceipt } from "./src/storage.ts";
import {
  RECEIPT_TOOL_NAME,
  receiptInputSchema,
  receiptToolDescription,
} from "./src/voice.ts";

const skuCodes = invoice.items.map((item) => item.sku);

const receiptArguments = z.strictObject({
  sku: z.enum(skuCodes),
  received_total: z.number().int().nonnegative(),
  damaged_packaging: z.number().int().nonnegative(),
});

const server = new Server(
  { name: "warehouse-receiving", version: "1.0.0" },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [{
    name: RECEIPT_TOOL_NAME,
    description: receiptToolDescription,
    inputSchema: { ...receiptInputSchema, required: [...receiptInputSchema.required] },
  }],
}));

server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  if (params.name !== RECEIPT_TOOL_NAME) {
    throw new McpError(ErrorCode.InvalidParams, "Неизвестный инструмент: " + params.name);
  }
  const input = receiptArguments.safeParse(params.arguments);
  if (!input.success) {
    return {
      isError: true,
      content: [{
        type: "text",
        text: "Проверьте код товара из накладной и укажите целые неотрицательные количества коробок.",
      }],
    };
  }
  try {
    const result = recordReceipt(input.data, { ledgerPath: process.env.WAREHOUSE_LEDGER_PATH });
    const payload = { ...result, _voiceos_glance: { blocks: resultBlocks(result) } };
    return { content: [{ type: "text", text: JSON.stringify(payload) }] };
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: error instanceof Error ? error.message : "Ошибка приёмки" }],
    };
  }
});

await server.connect(new StdioServerTransport());
