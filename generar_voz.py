"""
pip install "edge-tts>=7.0"
python generar_voz.py   (ejecutar en la raíz del proyecto Remotion)
"""
import asyncio
import json
import math
import re
import unicodedata
from pathlib import Path

import edge_tts

VOZ = "es-MX-JorgeNeural"
RATE = "+18%"
FPS = 30
PAUSA_FRAMES = 4
COLA_FINAL_FRAMES = 30
SALIDA = Path(__file__).parent / "public" / "voz"

BLOQUES = [
    ("gancho", "¿Has visto esos videos animados que están haciendo y facturando miles de dólares, "
               "mientras todos te quieren vender una guía por cientos de dólares?"),
    ("golpe", "Te pintan que tienes que gastar un dineral en todo momento, cuando aquí lo único que "
              "gastarás es en comprar la guía, ya que todo lo demás es gratis."),
    ("exclusivo", "Además, esta guía tiene algo que nadie más te da y que el único lugar donde lo "
                  "encuentras es aquí: el sistema y la ruta real para armarlo sin perderte ni pagar de más."),
    ("cierre", "Por eso la tenemos a solo tres mil bolívares, o tres u s d t por binance, pero es solo "
               "una oferta de siete días. Entra a mi perfil o comenta GUÍA."),
]

# Lo que se narra -> lo que se lee en el subtítulo
REEMPLAZOS = {
    "tres mil bolívares": "3.000 BS",
    "tres u s d t por binance": "3 USDT · BINANCE",
    "siete días": "7 DÍAS",
}


def normalizar(texto: str) -> str:
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return re.sub(r"[^a-z0-9]", "", sin_tildes)


def aplicar_reemplazos(palabras: list) -> list:
    for hablado, visible in REEMPLAZOS.items():
        objetivo = normalizar(hablado)
        i = 0
        while i < len(palabras):
            acumulado, j = "", i
            while j < len(palabras) and len(acumulado) < len(objetivo):
                acumulado += normalizar(palabras[j]["t"])
                j += 1
            if acumulado == objetivo:
                palabras[i:j] = [{
                    "t": visible,
                    "inicio": palabras[i]["inicio"],
                    "fin": palabras[j - 1]["fin"],
                    "solo": True,
                }]
            i += 1
    return palabras


def agrupar(palabras: list) -> list:
    grupos, actual = [], []
    for p in palabras:
        if actual:
            largo = sum(len(x["t"]) for x in actual) + len(p["t"])
            pausa = p["inicio"] - actual[-1]["fin"]
            if len(actual) >= 3 or largo > 18 or pausa > 0.22 or p.get("solo") or actual[-1].get("solo"):
                grupos.append(actual)
                actual = []
        actual.append(p)
    if actual:
        grupos.append(actual)
    return [{"palabras": g} for g in grupos]


async def generar(bloque_id: str, texto: str):
    voz = edge_tts.Communicate(texto, VOZ, rate=RATE, boundary="WordBoundary")
    audio = bytearray()
    palabras = []
    async for chunk in voz.stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            inicio = chunk["offset"] / 10_000_000
            palabras.append({
                "t": chunk["text"],
                "inicio": round(inicio, 3),
                "fin": round(inicio + chunk["duration"] / 10_000_000, 3),
            })
    if not audio or not palabras:
        raise RuntimeError(f"Edge TTS no devolvió audio o tiempos en el bloque '{bloque_id}'")
    (SALIDA / f"{bloque_id}.mp3").write_bytes(audio)
    # Edge TTS entrega MP3 a 48 kbps constantes
    segundos = len(audio) * 8 / 48_000
    return segundos, agrupar(aplicar_reemplazos(palabras))


async def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    cursor, bloques = 0, []
    for bloque_id, texto in BLOQUES:
        segundos, subs = await generar(bloque_id, texto)
        duracion = math.ceil(segundos * FPS) + PAUSA_FRAMES
        bloques.append({
            "id": bloque_id,
            "audio": f"voz/{bloque_id}.mp3",
            "inicio": cursor,
            "duracion": duracion,
            "subs": subs,
        })
        cursor += duracion
        print(f"OK {bloque_id}: {segundos:.2f}s")

    bloques[-1]["duracion"] += COLA_FINAL_FRAMES
    total = cursor + COLA_FINAL_FRAMES
    (SALIDA / "subtitulos.json").write_text(
        json.dumps({"fps": FPS, "totalFrames": total, "bloques": bloques}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Listo: {total / FPS:.1f}s en {SALIDA}")


if __name__ == "__main__":
    asyncio.run(main())
