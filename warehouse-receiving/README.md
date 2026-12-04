# Голосовая приёмка

Инструкция для сборки с манифестом `voiceos.integration.json`. Для локальной проверки установите [Bun](https://bun.sh/) и [VoiceOS](https://www.voiceos.com/downloads).

1. Скачайте проверенную версию проекта. Из корня клона перейдите в папку интеграции и выполните:

   ```sh
   cd warehouse-receiving
   bun install --frozen-lockfile
   bun test
   bun verify.ts
   ```

2. В VoiceOS откройте **Settings → Agent Mode → Integrations → Install from folder**. Выберите папку `warehouse-receiving`, содержащую манифест. Для уже установленной копии после обновления выберите **Reload**. [Инструкция VoiceOS](https://docs.voiceos.com/integrations/build-with-code)
3. Включите Agent Mode и скажите «По кружкам три целые коробки и одна с помятой упаковкой». На подтверждении ожидаются кружки, всего 4, с помятой упаковкой 1.
4. Подтвердите запись. Для накладной `demo-001` на карточке и в сохранённой строке должны совпасть план 5, получено 4, недостача 1, повреждена упаковка у 1 из полученных. При отмене прежняя строка должна сохраниться.
