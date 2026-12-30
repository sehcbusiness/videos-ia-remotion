/*
  npm i remotion @remotion/cli @remotion/google-fonts react react-dom
  npx remotion studio src/Index.tsx
  npx remotion render src/Index.tsx Video out/video.mp4
*/
import React from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  registerRoot,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily } = loadFont("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});

const C = {
  fondo: "#070A14",
  panel: "#111729",
  borde: "#27304D",
  texto: "#F4F6FF",
  gris: "#8C96B8",
  oro: "#FFC53D",
  menta: "#3DF5A6",
  coral: "#FF4D6D",
  violeta: "#7C6CFF",
};

type Palabra = { t: string; inicio: number; fin: number };
type Bloque = {
  id: "gancho" | "golpe" | "exclusivo" | "cierre";
  audio: string;
  inicio: number;
  duracion: number;
  subs: { palabras: Palabra[] }[];
};
type Props = { bloques: Bloque[] };

const limpiar = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");

// Frame en el que se pronuncia una palabra, para sincronizar las tarjetas
const cuando = (b: Bloque, clave: string, respaldo: number) => {
  const p = b.subs
    .flatMap((s) => s.palabras)
    .find((w) => limpiar(w.t).startsWith(limpiar(clave)));
  return p ? Math.max(0, Math.round(p.inicio * 30) - 4) : respaldo;
};

const Entrada: React.FC<{
  en?: number;
  x?: number;
  y?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ en = 0, x = 0, y = 70, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - en, fps, config: { damping: 14, stiffness: 180, mass: 0.7 } });
  return (
    <div
      style={{
        ...style,
        opacity: Math.min(1, Math.max(0, s * 1.4)),
        transform: `translate(${(1 - s) * x}px, ${(1 - s) * y}px) scale(${0.85 + 0.15 * s})`,
      }}
    >
      {children}
    </div>
  );
};

const tarjeta = (color: string): React.CSSProperties => ({
  background: C.panel,
  border: `3px solid ${color}`,
  borderRadius: 36,
  boxShadow: `0 0 60px ${color}33`,
  textAlign: "center",
  boxSizing: "border-box",
  width: "100%",
});

const pastilla = (color: string): React.CSSProperties => ({
  alignSelf: "center",
  background: color,
  color: C.fondo,
  borderRadius: 99,
  padding: "18px 44px",
  fontSize: 46,
  fontWeight: 900,
  whiteSpace: "nowrap",
});

const Fondo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.fondo, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.borde}66 2px, transparent 2px), linear-gradient(90deg, ${C.borde}66 2px, transparent 2px)`,
          backgroundSize: "90px 90px",
          backgroundPosition: `0px ${f * 1.2}px`,
        }}
      />
      {[
        { color: C.violeta, x: -250, y: 100, v: 40 },
        { color: C.menta, x: 500, y: 800, v: 55 },
        { color: C.oro, x: -150, y: 1400, v: 48 },
      ].map((l, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 800,
            height: 800,
            left: l.x + Math.sin(f / l.v) * 90,
            top: l.y + Math.cos(f / l.v) * 90,
            background: `radial-gradient(circle, ${l.color}30 0%, transparent 65%)`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const Gancho: React.FC<{ b: Bloque }> = ({ b }) => {
  const f = useCurrentFrame();
  const enGuia = cuando(b, "todos", 80);
  return (
    <>
      <Entrada style={{ ...tarjeta(C.menta), padding: "50px 30px 40px" }}>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 22, height: 220 }}>
          {[70, 110, 95, 160, 220].map((h, i) => (
            <div
              key={i}
              style={{
                width: 80,
                height: h * spring({ frame: f - 8 - i * 4, fps: 30, config: { damping: 12 } }),
                background: C.menta,
                borderRadius: 14,
              }}
            />
          ))}
        </div>
        <div style={{ fontSize: 108, lineHeight: 1.05, color: C.menta, marginTop: 30 }}>
          MILES DE
          <br />
          DÓLARES
        </div>
      </Entrada>

      {["GUÍA PREMIUM", "CURSO VIP", "MASTERCLASS"].map((nombre, i) => {
        const en = enGuia + i * 9;
        const raya = interpolate(f, [en + 10, en + 18], [0, 100], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <Entrada key={nombre} en={en} x={i % 2 ? -500 : 500} y={0}>
            <div
              style={{
                ...tarjeta(C.coral),
                position: "relative",
                padding: "26px 36px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 46 }}>{nombre}</span>
              <span style={{ fontSize: 34, color: C.coral, textAlign: "right" }}>
                CIENTOS DE
                <br />
                DÓLARES
              </span>
              <div
                style={{
                  position: "absolute",
                  left: "3%",
                  top: "48%",
                  width: `${raya * 0.94}%`,
                  height: 10,
                  borderRadius: 8,
                  background: C.coral,
                  transform: "rotate(-3deg)",
                }}
              />
            </div>
          </Entrada>
        );
      })}
    </>
  );
};

const Golpe: React.FC<{ b: Bloque }> = ({ b }) => {
  const enGuia = cuando(b, "unico", 70);
  const enGratis = cuando(b, "demas", 130);
  return (
    <>
      <Entrada style={{ textAlign: "center", fontSize: 58, color: C.gris }}>
        ¿GASTAR UN DINERAL?
        <div style={{ color: C.coral, fontSize: 90 }}>NO.</div>
      </Entrada>
      <Entrada en={enGuia} x={-600} y={0} style={{ ...tarjeta(C.oro), padding: "56px 30px" }}>
        <div style={{ fontSize: 44, color: C.gris }}>TU ÚNICO GASTO</div>
        <div style={{ fontSize: 100, color: C.oro, marginTop: 16 }}>
          SOLO
          <br />
          LA GUÍA
        </div>
      </Entrada>
      <Entrada en={enGratis} x={600} y={0} style={{ ...tarjeta(C.menta), padding: "50px 30px" }}>
        <div style={{ fontSize: 76, lineHeight: 1.15, color: C.menta }}>
          TODO LO DEMÁS
          <br />
          ES GRATIS
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 36 }}>
          {["VOZ", "ANIMACIÓN", "VIDEO"].map((t, i) => (
            <Entrada key={t} en={enGratis + 10 + i * 5}>
              <div style={{ background: `${C.menta}22`, borderRadius: 20, padding: "18px 24px", fontSize: 34 }}>
                ✓ {t}
              </div>
            </Entrada>
          ))}
        </div>
      </Entrada>
    </>
  );
};

const Exclusivo: React.FC<{ b: Bloque }> = ({ b }) => {
  const f = useCurrentFrame();
  const enAqui = cuando(b, "unico", 80);
  const enRuta = cuando(b, "sistema", 140);
  const pasos = ["GUION", "VOZ", "ANIMACIÓN", "VIDEO LISTO"];
  const linea = interpolate(f, [enRuta, enRuta + 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <>
      <Entrada style={{ ...tarjeta(C.violeta), padding: "44px 30px", fontSize: 82, lineHeight: 1.1 }}>
        LO QUE
        <br />
        <span style={{ color: C.violeta }}>NADIE DA</span>
      </Entrada>
      <Entrada en={enAqui} style={{ display: "flex", justifyContent: "center" }}>
        <div style={{ ...pastilla(C.oro), fontSize: 60, transform: `rotate(${Math.sin(f / 7) * 2}deg)` }}>
          SOLO AQUÍ
        </div>
      </Entrada>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            position: "absolute",
            left: 66,
            top: 60,
            width: 10,
            height: `calc((100% - 120px) * ${linea})`,
            background: C.menta,
            zIndex: 1,
          }}
        />
        {pasos.map((p, i) => (
          <Entrada key={p} en={enRuta + i * 12} x={400} y={0}>
            <div
              style={{
                ...tarjeta(C.borde),
                height: 128,
                display: "flex",
                alignItems: "center",
                gap: 40,
                padding: "0 30px",
                fontSize: 52,
              }}
            >
              <div
                style={{
                  position: "relative",
                  zIndex: 2,
                  width: 76,
                  height: 76,
                  borderRadius: 99,
                  background: C.menta,
                  color: C.fondo,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {i + 1}
              </div>
              {p}
            </div>
          </Entrada>
        ))}
      </div>
    </>
  );
};

const Cierre: React.FC<{ b: Bloque }> = ({ b }) => {
  const f = useCurrentFrame();
  const enBs = cuando(b, "3.000", 30);
  const enUsdt = cuando(b, "3 usdt", 70);
  const enOferta = cuando(b, "oferta", 130);
  const enCta = cuando(b, "entra", 180);
  return (
    <>
      <Entrada en={enOferta} y={-120} style={{ display: "flex", justifyContent: "center", minHeight: 100 }}>
        <div style={{ ...pastilla(C.coral), fontSize: 54, transform: `scale(${1 + Math.sin(f / 5) * 0.025})` }}>
          OFERTA DE 7 DÍAS
        </div>
      </Entrada>
      <Entrada en={enBs} style={{ ...tarjeta(C.oro), padding: "60px 30px" }}>
        <div style={{ fontSize: 160, lineHeight: 1, color: C.oro, whiteSpace: "nowrap" }}>3.000 BS</div>
      </Entrada>
      <Entrada en={enUsdt} style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40, color: C.gris, marginBottom: 24 }}>o</div>
        <div style={{ ...tarjeta(C.menta), padding: "48px 20px", fontSize: 66, color: C.menta, whiteSpace: "nowrap" }}>
          3 USDT · BINANCE
        </div>
      </Entrada>
      <Entrada en={enCta} style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 30 }}>
        <div style={{ ...tarjeta(C.violeta), padding: 32, fontSize: 52 }}>ENTRA A MI PERFIL</div>
        <div style={{ ...pastilla(C.texto), transform: `translateY(${Math.sin(f / 6) * 6}px)` }}>
          💬 COMENTA “GUÍA”
        </div>
      </Entrada>
    </>
  );
};

const CLAVES = ["miles", "dolares", "guia", "cientos", "dineral", "gratis", "nadie", "aqui", "sistema", "ruta", "3000", "usdt", "binance", "oferta", "7", "dias", "perfil", "comenta"];

const Subtitulos: React.FC<{ b: Bloque }> = ({ b }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const grupo = [...b.subs].reverse().find((g) => t >= g.palabras[0].inicio - 0.05);
  if (!grupo) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1430,
        height: 230,
        display: "flex",
        flexWrap: "wrap",
        alignContent: "center",
        justifyContent: "center",
        gap: "10px 22px",
      }}
    >
      {grupo.palabras.map((p, i) => {
        const activa = t >= p.inicio && t <= p.fin + 0.08;
        const clave = p.t.split(" ").some((w) => CLAVES.includes(limpiar(w)));
        return (
          <span
            key={`${p.inicio}-${i}`}
            style={{
              fontSize: 72,
              lineHeight: 1.2,
              textTransform: "uppercase",
              color: clave ? (activa ? C.fondo : C.oro) : C.texto,
              background: clave && activa ? C.oro : "transparent",
              borderRadius: 16,
              padding: "0 12px",
              textShadow: clave && activa ? "none" : "0 6px 18px #000",
              transform: `scale(${activa ? 1.08 : 1})`,
              whiteSpace: "nowrap",
            }}
          >
            {p.t}
          </span>
        );
      })}
    </div>
  );
};

const ESCENAS = { gancho: Gancho, golpe: Golpe, exclusivo: Exclusivo, cierre: Cierre };

const Video: React.FC<Props> = ({ bloques }) => (
  <AbsoluteFill style={{ fontFamily, fontWeight: 900, color: C.texto }}>
    <Fondo />
    {bloques.map((b) => {
      const Escena = ESCENAS[b.id];
      return (
        <Sequence key={b.id} from={b.inicio} durationInFrames={b.duracion}>
          <Audio src={staticFile(b.audio)} />
          <div
            style={{
              position: "absolute",
              top: 150,
              left: 80,
              right: 80,
              height: 1240,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 36,
            }}
          >
            <Escena b={b} />
          </div>
          <Subtitulos b={b} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

const calcular: CalculateMetadataFunction<Props> = async () => {
  const res = await fetch(staticFile("voz/subtitulos.json"));
  if (!res.ok) throw new Error("Falta public/voz/subtitulos.json: ejecuta python generar_voz.py");
  const data = await res.json();
  return { durationInFrames: data.totalFrames, props: { bloques: data.bloques } };
};

const Root: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={900}
    defaultProps={{ bloques: [] as Bloque[] }}
    calculateMetadata={calcular}
  />
);

registerRoot(Root);
