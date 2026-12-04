"""Распознать локальную запись приёмки и вывести текст в JSON."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys


# Грамматика состоит из отдельных слов. Кладовщик может произнести их в любом порядке.
VOCABULARY = """
прими примите принимаю принимаем принято записать запиши зафиксируй исправь
поправка нет вернее уточнение всего это вся партия накладная по товар из них
поставка приняли привезли получили пришло поступило в с и без у все
кружка кружки кружек кружкам тарелка тарелки тарелок тарелкам
миска миски мисок чашка чашки чашек стакан стакана стаканы стаканов
ложки вилки блюдца
коробка коробку коробки коробок упаковка упаковку упаковки упаковок упаковкой
штука штуки штук ящик ящика ящиков
целая целые целых целый целую целое мятый мятая мятую мятые мятых
помятая помятый помятые помятых помятой повреждена повреждены
повреждения повреждений разбито
ноль один одна одну одно два две три четыре пять шесть семь восемь девять
десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать
семнадцать восемнадцать девятнадцать двадцать тридцать сорок пятьдесят сто
"""


def recognize(wav_path: Path, model_path: Path) -> str:
    from vosk import KaldiRecognizer, Model, SetLogLevel

    if not wav_path.is_file():
        raise ValueError("Входной WAV не найден")
    if not model_path.is_dir():
        raise ValueError("Папка модели Vosk не найдена")
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise ValueError("FFmpeg не найден в PATH")

    SetLogLevel(-1)
    try:
        model = Model(str(model_path))
    except Exception as error:
        # Vosk 0.3.45 использует базовый Exception при ошибке загрузки модели.
        raise ValueError("Не удалось загрузить модель Vosk из указанной папки") from error

    words = sorted(set(VOCABULARY.split())) + ["[unk]"]
    recognizer = KaldiRecognizer(model, 16000, json.dumps(words, ensure_ascii=False))
    command = [
        ffmpeg, "-nostdin", "-v", "error", "-f", "wav", "-i", str(wav_path.resolve()),
        "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "s16le", "pipe:1",
    ]
    segments = []
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as decoder:
        while chunk := decoder.stdout.read(8000):
            if recognizer.AcceptWaveform(chunk):
                segments.append(json.loads(recognizer.Result())["text"])
        if decoder.wait() != 0:
            raise ValueError("Не удалось прочитать аудиодорожку WAV")
    segments.append(json.loads(recognizer.FinalResult())["text"])
    return " ".join(segment for segment in segments if segment)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wav", type=Path, help="путь к записи команды в WAV")
    parser.add_argument("--model", type=Path, required=True, help="папка распакованной модели Vosk")
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        result = {"text": recognize(args.wav, args.model)}
    except (ImportError, OSError, RuntimeError, ValueError) as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False))
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
