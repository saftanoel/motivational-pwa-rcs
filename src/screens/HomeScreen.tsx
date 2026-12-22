import { useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { PixelCard } from '../components/PixelCard';
import { FlowerPixelIcon, EnvelopePixelIcon, JarHeartsPixelIcon } from '../components/PixelIcons';
import { SEED_JAR_MESSAGES } from '../data/seed';
import { pickRandom } from '../lib/pick';

const STUDY_MESSAGES = SEED_JAR_MESSAGES.filter((m) => m.category === 'study');

export function HomeScreen() {
  const navigate = useNavigate();
  const [studyReward, setStudyReward] = useState<string | null>(null);

  const handleStudyClick = () => {
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    const chosen = pickRandom(STUDY_MESSAGES);
    setStudyReward(chosen ? chosen.text : 'Bravo pentru azi!');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full px-4 pt-[max(env(safe-area-inset-top),20px)] pb-[calc(120px+env(safe-area-inset-bottom))]">
      {/* Header */}
      <header className="shrink-0 text-center mt-2 mb-2 px-6 font-pixel">
        <h1 className="text-3xl text-theme-accent leading-tight flex items-center justify-center gap-2 font-bold">
          BUNĂ! <FlowerPixelIcon className="w-5 h-5" />
        </h1>
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col justify-between min-h-0 w-full">
        {/* Window illustration */}
        <div className="w-full px-4 flex-1 min-h-0 flex items-center justify-center my-2 relative">
          <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
            <div
              className="game-panel no-bevel flex items-center justify-center max-w-full max-h-full"
              style={{ '--inner-bg': 'var(--bg-primary)' } as CSSProperties}
            >
              <div className="p-1.5 flex items-center justify-center max-w-full max-h-full">
                <img
                  src="/assets/illustrations/home-window-scene.jpg"
                  alt="Pervaz în stil pixel art, cu o pisică ce doarme"
                  className="block w-full h-auto object-contain clip-to-corners"
                  style={{ maxHeight: '32vh' }}
                />
              </div>
            </div>

            {/* Hidden shortcut: write a letter for later. A real link, so it is keyboard-reachable. */}
            <Link
              to="/letters?write=true"
              aria-label="Scrie o scrisoare pentru mai târziu"
              className="absolute block w-[32px] h-[32px] cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-accent"
              style={{ bottom: '22%', right: '32px', zIndex: 50 }}
            >
              <motion.img
                src="/assets/icons/envelope.png"
                alt=""
                className="block w-full h-full object-contain"
                style={{
                  imageRendering: 'pixelated',
                  filter: 'drop-shadow(2px 2px 0px var(--shadow-color))',
                }}
                animate={{ y: [0, -4, 0] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
                whileHover={{ scale: 1.1 }}
              />
            </Link>
          </div>
        </div>

        <div role="group" aria-label="Scurtături" className="shrink-0 grid grid-cols-2 gap-3 px-5 pb-2">
          <PixelCard isInteractive onClick={handleStudyClick} className="col-span-2">
            <div className="w-full flex flex-row items-center justify-center gap-3">
              <FlowerPixelIcon className="w-8 h-8 shrink-0" />
              <p className="text-[13px] font-pixel font-medium text-theme-text text-left leading-snug">
                Am învățat azi
              </p>
            </div>
          </PixelCard>

          <PixelCard isInteractive onClick={() => navigate('/notes')}>
            <JarHeartsPixelIcon className="w-8 h-8 mb-2" />
            <p className="text-[13px] font-pixel font-medium text-theme-text text-center leading-snug">
              Deschide un<br />bilețel
            </p>
          </PixelCard>

          <PixelCard isInteractive onClick={() => navigate('/open-when')}>
            <EnvelopePixelIcon className="w-8 h-8 mb-2" />
            <p className="text-[13px] font-pixel font-medium text-theme-text text-center leading-snug">
              Deschide doar<br />când...
            </p>
          </PixelCard>
        </div>
      </div>

      {/* Study reward modal */}
      <AnimatePresence>
        {studyReward && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setStudyReward(null)}
            />
            <motion.div
              role="dialog"
              aria-labelledby="study-reward-title"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-xs bg-theme-secondary rounded-sm p-6 flex flex-col items-center justify-center text-center gap-4"
              style={{
                border: '3px solid var(--accent-primary)',
                boxShadow: '8px 8px 0px var(--shadow-color-light)',
              }}
            >
              <button
                type="button"
                aria-label="Închide"
                onClick={() => setStudyReward(null)}
                className="absolute top-2 right-3 text-theme-accent font-pixel text-xl hover:scale-110 transition-transform"
              >
                x
              </button>
              <h3 id="study-reward-title" className="font-pixel text-lg text-theme-accent font-bold">
                Bravo!
              </h3>
              <p className="font-pixel text-[11px] text-theme-text leading-relaxed mt-2">{studyReward}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
