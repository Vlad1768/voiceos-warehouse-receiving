# Голосовая приёмка поставки

[Скачать презентацию для защиты (PowerPoint)](https://disk.yandex.ru/i/jTpdzjghX--paA) · [Посмотреть демо VoiceOS, 27 секунд](https://disk.yandex.ru/i/c2cSvolBZRtyWA)

Интеграция для кладовщика малого бизнеса. Он считает коробки, называет товар, общее количество и число помятых упаковок. После подтверждения результат сверяется с накладной и сохраняется в локальной ведомости. Для пяти заказанных коробок кружек фраза «три целые и одна мятая» даёт четыре полученные коробки, недостачу одной и одну повреждённую упаковку.

Исходный коммит командной сборки: `3a8daffe365bf5c9b20d1bb0840fefcee57a94b1`. Для разработки используется Bun 1.4.5.

## Запуск из чистого клона

```sh
git clone https://github.com/Vlad1768/voiceos-warehouse-receiving.git
cd voiceos-warehouse-receiving/warehouse-receiving
bun install --frozen-lockfile
bun test
bun verify.ts
bun run bundle
```

## Демо в VoiceOS Studio на Windows

1. Откройте Studio, создайте черновик с инструментом `record_receipt`. В **Keep building → Show in File Explorer** откройте созданную Studio папку.
2. В манифесте черновика замените первый объект массива `tools` объектом из [Windows-конфигурации](docs/demo/voiceos-windows-tool.json). Остальные поля манифеста сохраните.
3. Из каталога `warehouse-receiving` выполните команды PowerShell. Вставьте выведенную строку в `server.ts` черновика, заменив содержимое.

   ```powershell
   $serverFile = (Resolve-Path './dist/voiceos-warehouse/src/server.mjs').Path
   'import "' + ([uri]::new($serverFile)).AbsoluteUri + '";'
   ```

4. Перезапустите интеграцию. Передайте в **Preview** фразу «Принимаю кружки. Три коробки целые, одна мятая», проверьте количества и нажмите **Сохранить**. Сверьте карточку со строкой в `dist/voiceos-warehouse/data/receipts.json`.
5. Для CSV выполните `bun tools/export-csv.ts dist/voiceos-warehouse/data/receipts.json receipts.csv`.

В демонстрации на Windows локальный Vosk распознал запись, оператор передал расшифровку в Preview. Проверка проходила с включённым VPN. [Запуск распознавателя Vosk](warehouse-receiving/tools/voice-input.md) · [Установка из папки](warehouse-receiving/README.md)
