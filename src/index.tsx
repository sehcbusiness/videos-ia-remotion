import React from "react";
import {
  AbsoluteFill, Audio, Composition, Easing, Sequence, interpolate, random,
  registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily } = loadFont("normal", { weights: ["600", "900"], subsets: ["latin"] });
const FPS = 30;
const Y = "#FFD23F", M = "#3EF0B0", R = "#FF5C6C", V = "#8C7CFF";

type Word = { text: string; start: number; end: number }; // segundos
type Scene = { text: string; duration: number; audio?: string; words?: Word[] };
type Props = { scenes: Scene[] };

const DEFAULTS: Scene[] = [
  { duration: 7.8, text: "¿Creías que hacer videos animados con IA te iba a costar cientos de dólares? El problema no es la IA, sino cómo lo estás armando." },
  { duration: 8, text: "Mientras otros cobran cursos carísimos o mensualidades que no paran de subir, después de montar tu base puedes crear videos gratis e ilimitados." },
  { duration: 9.5, text: "Primero defines el guion y las escenas. Segundo, armas o ajustas el código de animación. Tercero, subes a GitHub y dejas que el flujo automático genere la voz, sincronice subtítulos y renderice." },
  { duration: 8, text: "Nada de pantallas estáticas: fondos con textura y movimiento, zoom en palabras clave, paneos laterales, contadores subiendo y transiciones rápidas." },
  { duration: 12.5, text: "Si estás en Venezuela y quieres el paso a paso sin perder tiempo probando a ciegas, tienes la GUÍA a tres mil bolívares solo por estos próximos siete días. Toca el enlace de mi perfil o comenta GUÍA." },
];

/* ---------- Subtítulos ---------- */
const clean = (s: string) => s.toLowerCase().replace(/[^a-záéíóúñü0-9]/g, "");
const REPLACE = [
  ["tres mil bolívares", "3.000 BS"],
  ["solo por estos próximos siete días", "SOLO POR 7 DÍAS"],
];
const KEYS = ["ia", "cientos", "dólares", "problema", "carísimos", "gratis", "ilimitados", "guion",
  "código", "github", "voz", "movimiento", "zoom", "contadores", "venezuela", "guía", "3000bs", "solopor7días"];

const getWords = (s: Scene): Word[] => {
  if (s.words?.length) return s.words;
  // Estimación si aún no hay tiempos reales
  const list = s.text.split(" ");
  const total = list.reduce((a, w) => a + w.length + 2, 0);
  let t = 0;
  return list.map((text) => {
    const d = ((text.length + 2) / total) * (s.duration - 0.2);
    const w = { text, start: t, end: t + d };
    t += d;
    return w;
  });
};

const toScreen = (words: Word[]): Word[] => {
  const out: Word[] = [];
  for (let i = 0; i < words.length; i++) {
    const hit = REPLACE.find(([spoken]) =>
      spoken.split(" ").every((p, j) => clean(words[i + j]?.text ?? "") === clean(p)));
    if (hit) {
      const n = hit[0].split(" ").length;
      out.push({ text: hit[1], start: words[i].start, end: words[i + n - 1].end });
      i += n - 1;
    } else out.push(words[i]);
  }
  return out;
};

const pages = (words: Word[]) => {
  const res: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w) => {
    if (cur.length && (cur.length >= 4 || cur.map((x) => x.text).join(" ").length + w.text.length > 22)) {
      res.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.?!:]$/.test(w.text)) { res.push(cur); cur = []; }
  });
  if (cur.length) res.push(cur);
  return res;
};

const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const all = pages(words);
  const page = [...all].reverse().find((p) => t >= p[0].start) ?? all[0];
  const pop = spring({ frame: frame - page[0].start * FPS, fps: FPS, config: { damping: 14, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: 300, height: 230, display: "flex", flexWrap: "wrap",
      alignContent: "center", justifyContent: "center", gap: "8px 18px", transform: `scale(${0.85 + pop * 0.15})` }}>
      {page.map((w, i) => {
        const active = t >= w.start && (i === page.length - 1 || t < page[i + 1].start);
        const key = KEYS.includes(clean(w.text));
        return (
          <span key={i} style={{ fontSize: key ? 82 : 70, fontWeight: 900, textTransform: "uppercase", lineHeight: 1.1,
            color: active ? "#0A0C18" : key ? Y : "#fff", background: active ? (key ? Y : "#fff") : "transparent",
            borderRadius: 18, padding: "0 12px", textShadow: active ? "none" : "0 6px 24px #000" }}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- Piezas visuales ---------- */
const PATHS = {
  script: "M6 3h9l4 4v14H6zM9 11h7M9 15h7",
  code: "M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16",
  rocket: "M12 2c4 3 5 8 3 13H9C7 10 8 5 12 2zM9 13l-4 5h5M15 13l4 5h-5M12 18v4",
  zoom: "M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5M8 11h6M11 8v6",
  pan: "M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4",
  chart: "M4 20V12M10 20V8M16 20V4M2 21h20",
  bolt: "M13 2L4 14h7l-1 8 10-13h-7z",
  check: "M4 12l5 5L20 6",
};
const Icon: React.FC<{ n: keyof typeof PATHS; size?: number; color?: string }> = ({ n, size = 80, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[n]} />
  </svg>
);

const Pop: React.FC<{ at: number; x?: number; y: number; w?: number; tilt?: number; children: React.ReactNode }> =
  ({ at, x = 90, y, w = 900, tilt = 0, children }) => {
    const frame = useCurrentFrame();
    const s = spring({ frame: frame - at, fps: FPS, config: { damping: 11, stiffness: 170 } });
    const float = Math.sin((frame + at) / 18) * 7;
    return (
      <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, s * 2),
        transform: `translateY(${(1 - s) * 140 + float}px) scale(${0.6 + s * 0.4}) rotate(${tilt}deg)` }}>
        {children}
      </div>
    );
  };

const Card: React.FC<{ color?: string; children: React.ReactNode }> = ({ color = "#ffffff30", children }) => (
  <div style={{ background: "linear-gradient(145deg,#ffffff1c,#ffffff08)", border: `3px solid ${color}`, borderRadius: 40,
    padding: "34px 42px", display: "flex", alignItems: "center", justifyContent: "center", gap: 30,
    boxShadow: "0 30px 70px #0008", fontSize: 50, fontWeight: 600, textAlign: "center" }}>
    {children}
  </div>
);

const Badge: React.FC<{ color: string; children: React.ReactNode }> = ({ color, children }) => (
  <div style={{ background: color, color: "#0A0C18", borderRadius: 99, padding: "18px 30px", fontSize: 40, fontWeight: 900, textAlign: "center" }}>
    {children}
  </div>
);

const Big: React.FC<{ color?: string; size?: number; children: React.ReactNode }> = ({ color = "#fff", size = 120, children }) => (
  <div style={{ fontSize: size, fontWeight: 900, color, textAlign: "center", lineHeight: 1.02, letterSpacing: -3 }}>{children}</div>
);

const Background: React.FC<{ base: string; a: string; b: string }> = ({ base, a, b }) => {
  const f = useCurrentFrame();
  const glow = (color: string, x: number, y: number) => (
    <div style={{ position: "absolute", width: 1100, height: 1100, left: x, top: y,
      background: `radial-gradient(circle, ${color}55, transparent 68%)` }} />
  );
  return (
    <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
      {glow(a, -500 + Math.sin(f / 35) * 220, -250 + Math.cos(f / 45) * 180)}
      {glow(b, 350 + Math.cos(f / 40) * 220, 950 + Math.sin(f / 30) * 180)}
      <AbsoluteFill style={{ opacity: 0.18, backgroundSize: "90px 90px", backgroundPosition: `${f}px ${f * 1.5}px`,
        backgroundImage: "linear-gradient(#ffffff30 2px,transparent 2px),linear-gradient(90deg,#ffffff30 2px,transparent 2px)" }} />
      <svg width="1080" height="1920" viewBox="0 0 540 960" style={{ position: "absolute", opacity: 0.12, mixBlendMode: "overlay" }}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" seed={f % 6} /></filter>
        <rect width="540" height="960" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- Escenas ---------- */
type V_ = { at: (p: number) => number };

const Hook: React.FC<V_> = ({ at }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Pop at={0} y={220}><Big>VIDEOS<br />ANIMADOS<br /><span style={{ color: V }}>CON IA</span></Big></Pop>
      <Pop at={at(0.2)} y={700} tilt={-4}>
        <Card color={R}><span style={{ fontSize: 100, fontWeight: 900, color: R, position: "relative" }}>
          $$$
          <span style={{ position: "absolute", left: -20, top: "50%", height: 12, background: "#fff",
            width: `${interpolate(f, [at(0.4), at(0.5)], [0, 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%` }} />
        </span>¿Cientos de dólares?</Card>
      </Pop>
      <Pop at={at(0.55)} y={970} w={420}><Badge color="#fff">No es la IA</Badge></Pop>
      <Pop at={at(0.72)} x={220} y={1100} w={770} tilt={3}><Badge color={Y}>Es cómo lo armas</Badge></Pop>
    </>
  );
};

const Price: React.FC<V_> = ({ at }) => {
  const f = useCurrentFrame();
  const flip = at(0.55);
  const value = Math.round(interpolate(f, [0, flip - 8], [9, 497], { extrapolateRight: "clamp", easing: Easing.in(Easing.quad) }));
  return (
    <>
      {f < flip && new Array(16).fill(0).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`x${i}`) * 950, opacity: 0.55,
          top: ((random(`y${i}`) * 1900 + f * (14 + random(`v${i}`) * 14)) % 1900) - 100,
          transform: `rotate(${f * 4 + i * 40}deg) scaleX(${Math.cos(f / 7 + i)})`, width: 130, height: 68, borderRadius: 10,
          background: "#2FA875", border: "5px solid #9BF3CB", textAlign: "center", fontSize: 40, fontWeight: 900 }}>$</div>
      ))}
      {f < flip ? (
        <>
          <Pop at={0} y={250}><Big color={R} size={240}>${value}</Big></Pop>
          <Pop at={at(0.08)} y={600} tilt={-3}><Card color={R}><Icon n="chart" color={R} />Cursos carísimos</Card></Pop>
          <Pop at={at(0.25)} y={830} tilt={3}><Card color={R}><Icon n="chart" color={R} />Mensualidades que suben</Card></Pop>
        </>
      ) : (
        <>
          <Pop at={flip} y={320}><Big color={M} size={210}>GRATIS</Big></Pop>
          <Pop at={flip + 8} y={650}><Card color={M}><Icon n="check" color={M} />Videos ilimitados</Card></Pop>
          <Pop at={flip + 18} x={190} y={900} w={700}><Badge color={M}>Después de montar tu base</Badge></Pop>
        </>
      )}
    </>
  );
};

const Flow: React.FC<V_> = ({ at }) => {
  const f = useCurrentFrame();
  const steps = [
    ["script", "Guion y escenas", Y, 0.02],
    ["code", "Código de animación", V, 0.22],
    ["rocket", "Sube a GitHub", M, 0.45],
  ] as const;
  return (
    <>
      <div style={{ position: "absolute", left: 176, top: 360, width: 8, background: "#ffffff45",
        height: interpolate(f, [at(0.05), at(0.55)], [0, 500], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
      <Pop at={0} y={130}><Big size={100}>TU FLUJO</Big></Pop>
      {steps.map(([icon, label, color, p], i) => (
        <Pop key={label} at={at(p)} y={320 + i * 250}>
          <Card color={color}><Icon n={icon} color={color} /><div style={{ flex: 1, textAlign: "left" }}>{i + 1}. {label}</div></Card>
        </Pop>
      ))}
      {["Voz", "Subtítulos", "Render"].map((l, i) => (
        <Pop key={l} at={at(0.65 + i * 0.1)} x={80 + i * 320} y={1140} w={290}><Badge color="#fff">{l}</Badge></Pop>
      ))}
    </>
  );
};

const Motion: React.FC<V_> = ({ at }) => {
  const f = useCurrentFrame();
  const items = [["bolt", "Fondos vivos", Y], ["zoom", "Zoom clave", M], ["pan", "Paneos", V], ["chart", "Contadores", R]] as const;
  return (
    <>
      <Pop at={0} y={180}><Big>NADA<br /><span style={{ color: Y }}>ESTÁTICO</span></Big></Pop>
      {items.map(([icon, label, color], i) => (
        <Pop key={label} at={at(0.12 + i * 0.16)} x={90 + (i % 2) * 470} y={520 + Math.floor(i / 2) * 320} w={430} tilt={i % 2 ? 3 : -3}>
          <Card color={color}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <Icon n={icon} size={110} color={color} />
              <span style={{ fontSize: 42 }}>{label}</span>
            </div>
          </Card>
        </Pop>
      ))}
      <Pop at={at(0.75)} x={290} y={1160} w={500}>
        <Badge color={M}>{Math.min(100, Math.max(0, Math.round((f - at(0.75)) * 4)))}% en movimiento</Badge>
      </Pop>
    </>
  );
};

const Offer: React.FC<V_> = ({ at }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Pop at={0} x={240} y={150} w={600}><Badge color="#fff">Para Venezuela</Badge></Pop>
      <Pop at={at(0.1)} y={280}><Big size={110}>GUÍA<br />PASO A PASO</Big></Pop>
      <Pop at={at(0.42)} y={590}>
        <Card color={Y}><Big color={Y} size={190}>3.000 BS</Big></Card>
      </Pop>
      <Pop at={at(0.55)} x={190} y={920} w={700} tilt={-3}><Badge color={R}>SOLO POR 7 DÍAS</Badge></Pop>
      <Pop at={at(0.76)} y={1060}>
        <div style={{ transform: `scale(${1 + Math.sin(f / 5) * 0.035})` }}>
          <Card color={M}>Enlace en mi perfil o comenta <b style={{ color: M }}>GUÍA</b></Card>
        </div>
      </Pop>
    </>
  );
};

const VISUALS = [Hook, Price, Flow, Motion, Offer];
const THEMES = [
  { base: "#0D0B24", a: V, b: "#2D7BFF" },
  { base: "#210A18", a: R, b: "#FF9A3C" },
  { base: "#06181F", a: "#1FD1F9", b: V },
  { base: "#151028", a: "#E45CFF", b: Y },
  { base: "#071B14", a: M, b: Y },
];

/* ---------- Cámara y transiciones ---------- */
const SceneView: React.FC<{ scene: Scene; index: number; frames: number }> = ({ scene, index, frames }) => {
  const f = useCurrentFrame();
  const words = toScreen(getWords(scene));
  const at = (p: number) => Math.round(p * frames);
  const keys = [0, frames * 0.3, frames * 0.65, frames];
  const dir = index % 2 ? -1 : 1;
  const ease = { easing: Easing.inOut(Easing.cubic) };
  const x = interpolate(f, keys, [-25 * dir, 15 * dir, -10 * dir, 25 * dir], ease);
  const y = interpolate(f, keys, [15, -10, 10, -20], ease);
  // Golpe de zoom en cada palabra clave
  const punch = words.filter((w) => KEYS.includes(clean(w.text))).reduce((acc, w) =>
    acc + interpolate(f - w.start * FPS, [0, 4, 16], [0, 0.04, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), 0);
  const zoom = interpolate(f, keys, [1, 1.04, 1.01, 1.06], ease) + punch;
  const enter = spring({ frame: f, fps: FPS, durationInFrames: 10, config: { damping: 200 } });
  const exit = interpolate(f, [frames - 5, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const Visual = VISUALS[index % VISUALS.length];
  return (
    <AbsoluteFill>
      <Background {...THEMES[index % THEMES.length]} />
      <AbsoluteFill style={{ transform: `translate(${x + (1 - enter) * 500 * dir - exit * 500 * dir}px, ${y}px) scale(${zoom})`,
        filter: `blur(${(1 - enter) * 14 + exit * 14}px)` }}>
        <Visual at={at} />
      </AbsoluteFill>
      <Captions words={words} />
      {scene.audio ? <Audio src={staticFile(scene.audio)} /> : null}
    </AbsoluteFill>
  );
};

const toFrames = (s: Scene) => Math.ceil(s.duration * FPS);

export const Reel: React.FC<Props> = ({ scenes }) => {
  const { durationInFrames } = useVideoConfig();
  const f = useCurrentFrame();
  let from = 0;
  return (
    <AbsoluteFill style={{ fontFamily, color: "#fff" }}>
      {scenes.map((s, i) => {
        const frames = toFrames(s);
        const start = from;
        from += frames;
        return (
          <Sequence key={i} from={start} durationInFrames={frames}>
            <SceneView scene={s} index={i} frames={frames} />
          </Sequence>
        );
      })}
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, background: Y, width: `${(f / durationInFrames) * 100}%` }} />
    </AbsoluteFill>
  );
};

const Root: React.FC = () => (
  <Composition id="Reel" component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={1374}
    defaultProps={{ scenes: DEFAULTS }}
    calculateMetadata={({ props }) => ({ durationInFrames: props.scenes.reduce((a, s) => a + toFrames(s), 0) })} />
);

registerRoot(Root);
