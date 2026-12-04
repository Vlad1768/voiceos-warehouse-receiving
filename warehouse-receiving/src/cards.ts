const products = [
  { value: "mugs", label: "Кружки" },
  { value: "plates", label: "Тарелки" },
  { value: "bowls", label: "Миски" },
];

export const confirmationView = {
  schemaVersion: 1,
  root: {
    type: "card",
    title: "Проверьте приёмку",
    children: [
      { type: "select", bind: "{{sku}}", label: "Товар", required: true, options: products },
      { type: "text", text: "Получено коробок · {{received_total}}", variant: "subtitle" },
      { type: "text", text: "Из них с повреждённой упаковкой · {{damaged_packaging}}", variant: "subtitle" },
      { type: "text", text: "Для исправления скажите новое количество.", variant: "caption" },
    ],
    footer: [
      {
        type: "actions",
        items: [
          { label: "Отменить", role: "cancel" },
          { label: "Сохранить приёмку", role: "confirm", color: "accent" },
        ],
      },
    ],
  },
} as const;

type ReceiptResult = {
  sku: string;
  expected: number;
  received_total: number;
  shortage: number;
  damaged_packaging: number;
};

export function resultBlocks(result: ReceiptResult) {
  const product = products.find(({ value }) => value === result.sku);
  const productLabel = product?.label ?? (result.sku.trim().slice(0, 40) || "Товар");

  return [
    { type: "header" as const, title: "Приёмка сохранена", trailing: productLabel },
    {
      type: "stats" as const,
      items: [
        { label: "По накладной", value: String(result.expected) },
        { label: "Получено коробок", value: String(result.received_total) },
        { label: "Недостача", value: String(result.shortage) },
      ],
    },
    {
      type: "stats" as const,
      items: [
        { label: "Из полученных с повреждённой упаковкой", value: String(result.damaged_packaging) },
      ],
    },
  ];
}
