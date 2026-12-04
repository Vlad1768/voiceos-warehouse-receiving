// Подготовленные реплики с ожидаемым итогом. Их же Настя произносит на демо-Mac
// (см. tests/voice-live-check.md). Это ожидания, а не результаты модели.

export type VoiceCase = {
  phrase: string;
  expect: { sku: string; received_total: number; damaged_packaging: number } | "clarify";
};

export const voiceCases: VoiceCase[] = [
  { phrase: "Кружки. Три коробки целые, одна мятая. Это вся партия.", expect: { sku: "mugs", received_total: 4, damaged_packaging: 1 } },
  { phrase: "По кружкам три целые и одна мятая", expect: { sku: "mugs", received_total: 4, damaged_packaging: 1 } },
  { phrase: "Кружки, четыре коробки, из них одна мятая", expect: { sku: "mugs", received_total: 4, damaged_packaging: 1 } },
  { phrase: "Кружки: четыре, одна мятая. Поправка, всего три, одна из них мятая", expect: { sku: "mugs", received_total: 3, damaged_packaging: 1 } },
  { phrase: "Кружек пять коробок, все целые", expect: { sku: "mugs", received_total: 5, damaged_packaging: 0 } },
  { phrase: "Кружки, пять коробок, мятых нет", expect: { sku: "mugs", received_total: 5, damaged_packaging: 0 } },
  { phrase: "Кружки 4, из них 2 с повреждённой упаковкой", expect: { sku: "mugs", received_total: 4, damaged_packaging: 2 } },
  { phrase: "Кружки, три целые и две помятые, нет, вернее две целые и две помятые", expect: { sku: "mugs", received_total: 4, damaged_packaging: 2 } },
  { phrase: "Кружки, всего пять: четыре целые и одна мятая", expect: { sku: "mugs", received_total: 5, damaged_packaging: 1 } },
  { phrase: "Тарелки, восемь коробок, из них две мятые", expect: { sku: "plates", received_total: 8, damaged_packaging: 2 } },
  { phrase: "Миски шесть, все целые", expect: { sku: "bowls", received_total: 6, damaged_packaging: 0 } },
  { phrase: "Три целые и одна мятая", expect: "clarify" },
  { phrase: "Кружки, несколько коробок мятые", expect: "clarify" },
  { phrase: "Кружки, всего пять: три целые и одна мятая", expect: "clarify" },
];
