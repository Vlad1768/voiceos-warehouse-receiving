import { describe, expect, test } from "bun:test";
import { parseReceiptPhrase, receiptInputSchema, receiptToolDescription } from "../src/voice";
import { voiceCases } from "./voice-cases";

describe("parseReceiptPhrase", () => {
  for (const c of voiceCases) {
    test(c.phrase, () => {
      const r = parseReceiptPhrase(c.phrase);
      if (c.expect === "clarify") {
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.question.length).toBeLessThan(80);
      } else {
        expect(r).toEqual({ ok: true, value: c.expect });
      }
    });
  }

  test("«три целые и одна мятая» и «четыре, из них одна мятая» дают один итог", () => {
    expect(parseReceiptPhrase("Кружки, три целые и одна мятая")).toEqual(
      parseReceiptPhrase("Кружки, четыре коробки, из них одна мятая"),
    );
  });
});

describe("описание инструмента", () => {
  test("содержит ключевые правила", () => {
    for (const s of ["received_total=4, damaged_packaging=1", "Поправка", "уточняющий вопрос", "не называй его браком"]) {
      expect(receiptToolDescription).toContain(s);
    }
  });

  test("схема совпадает с контрактом #4", () => {
    expect(receiptInputSchema.required).toEqual(["sku", "received_total", "damaged_packaging"]);
    expect(receiptInputSchema.properties.received_total.type).toBe("integer");
    expect(receiptInputSchema.properties.sku.enum).toContain("mugs");
  });
});
