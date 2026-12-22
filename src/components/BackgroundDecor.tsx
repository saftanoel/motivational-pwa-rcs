import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/theme';
import type { BackgroundDensity, SpritePack } from '../data/types';

const DECOR_ICONS_COZY = [
  '/assets/icons/flower.png',
  '/assets/icons/jar.png',
  '/assets/icons/heart.png',
  '/assets/decor/icon_1.png',
  '/assets/decor/icon_2.png',
  '/assets/decor/icon_3.png',
  '/assets/decor/icon_4.png',
  '/assets/decor/icon_5.png',
  '/assets/decor/icon_6.png',
  '/assets/decor/icon_7.png',
  '/assets/decor/icon_8.png',
  '/assets/decor/icon_9.png',
  '/assets/decor/icon_10.png',
  '/assets/decor/icon_11.png',
  '/assets/decor/icon_12.png',
  '/assets/decor/icon_13.png',
  '/assets/decor/icon_14.png',
  '/assets/decor/icon_15.png',
];

const DECOR_ICONS_FLORAL = [
  '/assets/icons/flower.png',
  '/assets/decor/icon_1.png',
  '/assets/decor/icon_2.png',
  '/assets/decor/icon_14.png',
];

const DECOR_ICONS_CHERRIES = [
  '/assets/icons/heart.png',
  '/assets/decor/icon_4.png',
  '/assets/decor/icon_5.png',
  '/assets/decor/icon_7.png',
];

interface ParticleConfig {
  id: string;
  src: string;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  xMove: number;
  yMove: number;
  filter: string;
}

const HEART_FILTERS = [
  "none", // Default pink
  "hue-rotate(-15deg) saturate(0.8) brightness(1.1)", // Light Pink
  "saturate(0.3) brightness(1.4)", // Pale pink
  "hue-rotate(25deg) saturate(0.5) brightness(1.2)", // Peach
  "hue-rotate(40deg) saturate(0.4) brightness(1.1)", // Tan
  "hue-rotate(15deg) saturate(0.4) brightness(0.9)", // Dusty Rose
  "hue-rotate(10deg) saturate(0.5) brightness(0.7)", // Mauve
  "hue-rotate(20deg) saturate(0.3) brightness(0.6)", // Dark Mauve
];

// Chosen once per page load, outside rendering, so the layout varies between
// launches while each render stays pure (same inputs, same particles).
const SESSION_SEED = Math.floor(Math.random() * 0x1_0000_0000);

/** mulberry32: a small deterministic PRNG returning numbers in [0, 1). */
function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateParticles(density: BackgroundDensity, spritePack: SpritePack, seed: number): ParticleConfig[] {
  const random = seededRng(seed);
  let COLS = 5;
  let ROWS = 10;

  if (density === 'low') {
    COLS = 3; ROWS = 6;
  } else if (density === 'high') {
    COLS = 6; ROWS = 12;
  }

  let currentPack = DECOR_ICONS_COZY;
  if (spritePack === 'floral') currentPack = DECOR_ICONS_FLORAL;
  if (spritePack === 'cherries') currentPack = DECOR_ICONS_CHERRIES;

  const generated: ParticleConfig[] = [];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cellLeft = col * (100 / COLS);
      const cellTop = row * (100 / ROWS);

      const left = cellLeft + 2 + random() * ((100 / COLS) - 10);
      const top = cellTop + 2 + random() * ((100 / ROWS) - 8);

      const src = currentPack[Math.floor(random() * currentPack.length)];
      const filter = src === '/assets/icons/heart.png'
        ? HEART_FILTERS[Math.floor(random() * HEART_FILTERS.length)]
        : "none";

      generated.push({
        id: `${row}-${col}`,
        src,
        left,
        top,
        size: 1.0 + random() * 3.0,
        duration: 24 + random() * 48,
        delay: random() * -120,
        xMove: 5 + random() * 10,
        yMove: 10 + random() * 15,
        filter,
      });
    }
  }
  return generated;
}

export function BackgroundDecor() {
  const { preferences } = useTheme();
  const particles = useMemo(
    () => generateParticles(preferences.backgroundDensity, preferences.spritePack, SESSION_SEED),
    [preferences.backgroundDensity, preferences.spritePack],
  );

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {particles.map((p) => {
        return (
          <motion.div
            key={p.id}
            className="absolute opacity-[0.20]"
            initial={{ 
              left: `${p.left}%`, 
              top: `${p.top}%`, 
              y: 0,
              x: 0,
              rotate: 0 
            }}
            animate={preferences.reduceMotion ? undefined : {
              y: [-p.yMove, p.yMove, -p.yMove],
              x: [-p.xMove, p.xMove, -p.xMove],
              rotate: [-4, 4, -4]
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: p.delay
            }}
            style={{
              width: `${p.size}rem`,
              height: `${p.size}rem`
            }}
          >
            <img 
              src={p.src} 
              alt="" 
              className="w-full h-full object-contain pixel-img" 
              style={{ filter: p.filter }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}
