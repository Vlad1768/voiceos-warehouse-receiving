# Распознавание записи для демо VoiceOS

В демо на Windows Vosk распознаёт русскую команду из WAV на компьютере кладовщика. Оператор передаёт полученный текст в **VoiceOS Studio → Preview**. VoiceOS выбирает инструмент приёмки, а после подтверждения показывает результат.

## Подготовка на Windows

В PowerShell с установленным Python 3.12 выполните команды установки. Первая загрузка требует подключения к интернету. [Установка Vosk](https://alphacephei.com/vosk/install) · [Русские модели](https://alphacephei.com/vosk/models)

```powershell
python -m pip install vosk==0.3.45
winget install --id Gyan.FFmpeg --exact
```

Откройте новый PowerShell, чтобы команда `ffmpeg` была доступна. Скачайте и распакуйте русскую модель в папку пользователя.

```powershell
$models = Join-Path $env:LOCALAPPDATA 'Vosk\models'
New-Item -ItemType Directory -Path $models -Force | Out-Null
$archive = Join-Path $models 'vosk-model-small-ru-0.22.zip'
Invoke-WebRequest 'https://alphacephei.com/vosk/models/vosk-model-small-ru-0.22.zip' -OutFile $archive
Expand-Archive -LiteralPath $archive -DestinationPath $models -Force
```

## Запуск из корня репозитория

Укажите путь к вашей записи. После установки распознавание работает локально.

```powershell
$model = Join-Path $env:LOCALAPPDATA 'Vosk\models\vosk-model-small-ru-0.22'
$wav = Read-Host 'Полный путь к WAV'
python .\warehouse-receiving\tools\recognize-receipt.py --model $model $wav
```

Для демонстрационной команды вывод был `{"text":"прими кружки три коробки целые одна мятая это вся партия"}`. Вставьте значение `text` в поле запроса **Preview**. Тишина даёт пустую строку. Если встретится `[unk]`, перепроверьте этот фрагмент перед отправкой.
