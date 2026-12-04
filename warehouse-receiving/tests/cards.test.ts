import { expect, test } from "bun:test";
import { confirmationView, resultBlocks } from "../src/cards";

test("до сохранения VoiceOS показывает товар и оба количества и даёт подтвердить или отменить", () => {
  const { root } = confirmationView;
  expect(confirmationView.schemaVersion).toBe(1);
  expect(root.children[0].bind).toBe("{{sku}}");
  expect(root.children[0].options).toContainEqual({ value: "mugs", label: "Кружки" });
  expect(root.children[1].text).toContain("{{received_total}}");
  expect(root.children[2].text).toContain("{{damaged_packaging}}");
  expect(root.footer[0].items.map(({ role }) => role)).toEqual(["cancel", "confirm"]);
  expect(JSON.parse(JSON.stringify(confirmationView))).toEqual(confirmationView);
});

test("результат по кружкам показывает план, полученное, недостачу и повреждения упаковки раздельно", () => {
  const blocks = resultBlocks({
    sku: "mugs",
    expected: 5,
    received_total: 4,
    shortage: 1,
    damaged_packaging: 1,
  });

  expect(blocks).toEqual([
    { type: "header", title: "Приёмка сохранена", trailing: "Кружки" },
    {
      type: "stats",
      items: [
        { label: "По накладной", value: "5" },
        { label: "Получено коробок", value: "4" },
        { label: "Недостача", value: "1" },
      ],
    },
    {
      type: "stats",
      items: [
        { label: "Из полученных с повреждённой упаковкой", value: "1" },
      ],
    },
  ]);
});

test("результат использует данные другой позиции и сохраняет видимые нули", () => {
  const [header, quantities, damage] = resultBlocks({
    sku: "plates",
    expected: 8,
    received_total: 8,
    shortage: 0,
    damaged_packaging: 0,
  });

  expect(header).toMatchObject({ trailing: "Тарелки" });
  expect(quantities).toMatchObject({ items: [{ value: "8" }, { value: "8" }, { value: "0" }] });
  expect(damage).toMatchObject({ items: [{ value: "0" }] });
});
