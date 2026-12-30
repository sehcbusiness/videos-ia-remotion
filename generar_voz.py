"""Genera public/escenaN.mp3 y props.json con tiempos por palabra."""
import asyncio
import json
import os
import edge_tts

TEXTOS = [
    "¿Creías que hacer videos animados con IA te iba a costar cientos de dólares? El problema no es la IA, sino cómo lo estás armando.",
    "Mientras otros cobran cursos carísimos o mensualidades que no paran de subir, después de montar tu base puedes crear videos gratis e ilimitados.",
    "Primero defines el guion y las escenas. Segundo, armas o ajustas el código de animación. Tercero, subes a GitHub y dejas que el flujo automático genere la voz, sincronice subtítulos y renderice.",
    "Nada de pantallas estáticas: fondos con textura y movimiento, zoom en palabras clave, paneos laterales, contadores subiendo y transiciones rápidas.",
    "Si estás en Venezuela y quieres el paso a paso sin perder tiempo probando a ciegas, tienes la GUÍA a tres mil bolívares solo por estos próximos siete días. Toca el enlace de mi perfil o comenta GUÍA.",
]


async def escena(i, texto):
    audio = f"escena{i}.mp3"
    voz = edge_tts.Communicate(texto, "es-MX-JorgeNeural", rate="+18%", boundary="WordBoundary")
    words = []
    with open(f"public/{audio}", "wb") as f:
        async for c in voz.stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"] == "WordBoundary":
                inicio = c["offset"] / 1e7  # unidades de 100 ns a segundos
                words.append({"text": c["text"], "start": inicio, "end": inicio + c["duration"] / 1e7})
    if not words:
        raise RuntimeError(f"Sin tiempos por palabra en la escena {i}")
    return {"text": texto, "audio": audio, "words": words, "duration": words[-1]["end"] + 0.3}


async def main():
    os.makedirs("public", exist_ok=True)
    scenes = [await escena(i, t) for i, t in enumerate(TEXTOS)]
    with open("props.json", "w", encoding="utf-8") as f:
        json.dump({"scenes": scenes}, f, ensure_ascii=False, indent=2)


asyncio.run(main())
