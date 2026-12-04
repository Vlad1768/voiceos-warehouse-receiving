// T07 · Описание инструмента record_receipt и разбор неоднозначных фраз приёмки.
// Описание читает модель VoiceOS, чтобы выбрать инструмент и извлечь итог.
// parseReceiptPhrase — детерминированный разбор тех же правил: по нему тесты
// проверяют, что примеры в описании согласованы между собой.

export const RECEIPT_TOOL_NAME = "record_receipt";

/** Товары демо-накладной demo-001 и как их называют вслух. */
export const SKU_ALIASES: Record<string, string[]> = {
  mugs: ["кружк", "кружек", "кружка"],
  plates: ["тарел", "тарелок"],
  bowls: ["миск", "мисок"],
};

export const receiptToolDescription = [
  "Записывает итог приёмки одной позиции накладной demo-001: сколько коробок товара получено всего и у скольких из них помята или повреждена упаковка.",
  "Используй, когда кладовщик вслух называет товар и количество коробок, например «Кружки. Три коробки целые, одна мятая».",
  "",
  "Как считать:",
  "- received_total — ВСЕ полученные коробки, включая мятые. «Три целые и одна мятая» → received_total=4, damaged_packaging=1.",
  "- «Четыре коробки, из них одна мятая» → received_total=4, damaged_packaging=1 (мятая уже входит в четыре, не прибавляй её).",
  "- «Пять, все целые» или мятые не названы → damaged_packaging=0.",
  "- damaged_packaging не может быть больше received_total.",
  "- Одна команда сообщает итог всей строки, а не добавку к прошлому вызову.",
  "",
  "Исправления: если кладовщик поправляет себя («поправка», «нет», «вернее», «точнее», «исправь»), бери ТОЛЬКО последние названные числа. «Четыре, одна мятая. Поправка, всего три, одна из них мятая» → received_total=3, damaged_packaging=1. Товар из начала фразы сохраняется, если в поправке он не назван.",
  "",
  "Помятая упаковка не значит, что товар внутри испорчен: не называй его браком и не уменьшай received_total.",
  "",
  "Если неясен товар или число (не назван товар, прозвучало «несколько», «пара-тройка», два разных итога без слова-поправки), НЕ вызывай инструмент: задай один короткий уточняющий вопрос, например «Сколько коробок кружек всего?».",
].join("\n");

export const receiptInputSchema = {
  type: "object",
  properties: {
    sku: {
      type: "string",
      enum: Object.keys(SKU_ALIASES),
      description: "Код товара из накладной demo-001: «кружки» → mugs, «тарелки» → plates, «миски» → bowls.",
    },
    received_total: {
      type: "integer",
      minimum: 0,
      description: "Всего получено коробок, ВКЛЮЧАЯ мятые. «Три целые и одна мятая» → 4.",
    },
    damaged_packaging: {
      type: "integer",
      minimum: 0,
      description: "Сколько из полученных коробок с помятой или повреждённой упаковкой. Не больше received_total. Не названы → 0.",
    },
  },
  required: ["sku", "received_total", "damaged_packaging"],
  additionalProperties: false,
} as const;

export type ReceiptInput = { sku: string; received_total: number; damaged_packaging: number };
export type ParseResult =
  | { ok: true; value: ReceiptInput }
  | { ok: false; question: string };

const NUMBER_WORDS: Record<string, number> = {
  ноль: 0, ни: 0,
  один: 1, одна: 1, одну: 1, одной: 1, одно: 1,
  два: 2, две: 2, двух: 2,
  три: 3, трёх: 3, трех: 3,
  четыре: 4, четырёх: 4, четырех: 4,
  пять: 5, пяти: 5,
  шесть: 6, шести: 6,
  семь: 7, семи: 7,
  восемь: 8, восьми: 8,
  девять: 9, девяти: 9,
  десять: 10, десяти: 10,
  одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14,
  пятнадцать: 15, шестнадцать: 16, семнадцать: 17, восемнадцать: 18,
  девятнадцать: 19, двадцать: 20,
};

const VAGUE = /несколько|пара|пару|немного|много|около|примерно|где-то/;
const CORRECTION = /(?:^|[\s,.!?:;—-])(?:поправка|исправь|исправление|вернее|точнее|нет)(?=[\s,.!?:;—-]|$)/;
const NONE_DAMAGED = /(мятых|помятых|поврежденных|повреждений)\s+нет/g;
const DAMAGED = /^(мят|помят|поврежд|битая|битые|битых|разорван|порван)/;
const INTACT = /^(цел|нормальн|хорош)/;

function toNumber(tok: string): number | undefined {
  if (/^\d+$/.test(tok)) return Number(tok);
  return NUMBER_WORDS[tok];
}

function findSku(text: string): string | undefined {
  for (const [sku, aliases] of Object.entries(SKU_ALIASES)) {
    if (aliases.some((a) => text.includes(a))) return sku;
  }
  return undefined;
}

type Segment = { total?: number; intact?: number; damaged?: number; allIntact: boolean };

function parseSegment(text: string): Segment {
  const toks = text.split(/[^a-zа-яё0-9-]+/i).filter(Boolean);
  const seg: Segment = { allIntact: /все\s+цел|без\s+повреж|ни\s+одной\s+(мят|помят|поврежд)/.test(text) };
  for (let i = 0; i < toks.length; i++) {
    const n = toNumber(toks[i]);
    if (n === undefined) continue;
    if (toks[i] === "ни") continue;
    const prev = toks[i - 1] ?? "";
    const next = toks.slice(i + 1, i + 4);
    if (prev === "всего" || prev === "итого") { seg.total = n; continue; }
    const kind = next.find((t) => DAMAGED.test(t) || INTACT.test(t) || toNumber(t) !== undefined);
    if (kind && DAMAGED.test(kind)) seg.damaged = n;
    else if (kind && INTACT.test(kind)) seg.intact = n;
    else if (seg.total === undefined) seg.total = n;
  }
  return seg;
}

const ASK_TOTAL = "Сколько коробок всего, включая мятые?";

/** Разбирает реплику кладовщика по правилам из receiptToolDescription. */
export function parseReceiptPhrase(phrase: string): ParseResult {
  const text = phrase.toLowerCase().replace(/ё/g, "е").replace(NONE_DAMAGED, "все целые");
  if (VAGUE.test(text)) return { ok: false, question: ASK_TOTAL };

  const sku = findSku(text);
  if (!sku) return { ok: false, question: "Какой это товар из накладной?" };

  // После слова-поправки действуют только последние названные числа.
  const parts = text.split(CORRECTION);
  let seg = parseSegment(parts[parts.length - 1]);
  if (seg.total === undefined && seg.intact === undefined && seg.damaged === undefined) {
    seg = parseSegment(text);
  }

  const damaged = seg.allIntact ? 0 : seg.damaged ?? 0;
  let total: number | undefined;
  if (seg.intact !== undefined && seg.total !== undefined) {
    // «Всего пять: четыре целые и одна мятая» — проверяем согласованность.
    if (seg.intact + damaged !== seg.total) return { ok: false, question: ASK_TOTAL };
    total = seg.total;
  } else if (seg.intact !== undefined) {
    total = seg.intact + damaged;
  } else {
    total = seg.total;
  }

  if (total === undefined) return { ok: false, question: ASK_TOTAL };
  if (damaged > total) return { ok: false, question: "Мятых больше, чем всего коробок. Сколько всего и сколько мятых?" };
  return { ok: true, value: { sku, received_total: total, damaged_packaging: damaged } };
}
