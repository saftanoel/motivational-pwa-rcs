import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SEED_JAR_MESSAGES } from '../data/seed';
import type { JarHistory } from '../data/types';
import { isJarHistory } from '../data/validate';
import { pickJarMessage } from '../lib/pick';
import { readJSON, writeJSON } from '../lib/storage';

const EMPTY_HISTORY: JarHistory = { recentIds: [] };
const OPEN_DELAY_MS = 400;

export function NotesScreen() {
  const [jarState, setJarState] = useState<'idle' | 'shaking' | 'open'>('idle');
  const [currentMessage, setCurrentMessage] = useState('');
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (openTimer.current !== null) clearTimeout(openTimer.current);
    },
    [],
  );

  const handleOpen = () => {
    if (jarState !== 'idle') return;
    setJarState('shaking');

    // Selection happens here, in the event handler, never during render.
    const history = readJSON('jarHistory', EMPTY_HISTORY, isJarHistory);
    const result = pickJarMessage(SEED_JAR_MESSAGES, history.recentIds);
    if (result === null) {
      setCurrentMessage('Borcanul e gol deocamdată! 🫙');
    } else {
      setCurrentMessage(result.chosen.text);
      writeJSON('jarHistory', { recentIds: result.nextRecentIds }); // a failure shows the storage banner
    }
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      setJarState('open');
    }, OPEN_DELAY_MS);
  };

  return (
    <main aria-label="Borcanul cu bilețele" className="flex-1 w-full overflow-y-auto pt-[max(env(safe-area-inset-top),20px)] px-4 pb-10 flex flex-col items-center justify-center relative">

      {/* Dimmed Background Overlay and Centered Note */}
      <AnimatePresence>
        {jarState === 'open' && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            {/* Soft Dark Overlay */}
            <motion.div
              className="absolute inset-0 bg-dark-brown/30 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setJarState('idle')}
            />

            {/* The Note Paper */}
            <motion.div
              role="dialog"
              aria-label="Bilețel"
              className="relative z-10 flex flex-col items-center justify-center w-[90%] max-w-[380px]"
              initial={{ scale: 0.2, y: '40vh', opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: '20vh', opacity: 0, transition: { duration: 0.3 } }}
              transition={{ type: "spring", damping: 18, stiffness: 120 }}
            >
              <div className="relative w-full drop-shadow-2xl">
                {/* Main Parchment Image */}
                <img
                  src="/assets/icons/note-paper.png"
                  alt=""
                  className="w-full object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />

                {/* Note Content */}
                <motion.div
                  className="absolute inset-0 flex flex-col items-center justify-center pt-2 pb-10 px-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.8 }}
                >
                  <div className="w-[85%] max-w-[280px] flex flex-col items-center justify-center text-center">
                    <p className="font-pixel text-[13px] sm:text-[15px] text-theme-text leading-loose wrap-break-word whitespace-pre-wrap">
                      {currentMessage}
                    </p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Jar Area */}
      <div className="relative z-20 flex flex-col items-center justify-center mt-32">

        {/* Instruction Text */}
        <AnimatePresence>
          {jarState === 'idle' && (
            <motion.div
              className="absolute top-[-80px] flex flex-col items-center text-center w-max px-4 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <p className="font-pixel text-[15px] sm:text-[13px] text-theme-text drop-shadow-md tracking-wide">
                Apasă-mă ca să-ți faci ziua mai bună! (sper)
              </p>
              
              {/* Bouncing Pixel Arrow */}
              <motion.div
                className="mt-2 text-theme-text text-[14px] font-pixel drop-shadow-md"
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                ▼
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Jar Container */}
        <button
          type="button"
          aria-label="Deschide borcanul"
          className="relative flex items-center justify-center cursor-pointer"
          onClick={handleOpen}
        >
          {jarState === 'idle' ? (
            <motion.img
              src="/assets/icons/jar-closed.png"
              alt=""
              className="w-40 sm:w-48 object-contain drop-shadow-lg"
              style={{ imageRendering: 'pixelated' }}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            />
          ) : jarState === 'shaking' ? (
            <motion.img
              src="/assets/icons/jar-closed.png"
              alt=""
              className="w-40 sm:w-48 object-contain drop-shadow-lg"
              style={{ imageRendering: 'pixelated' }}
              animate={{
                x: [-6, 6, -6, 6, 0],
                rotate: [-4, 4, -4, 4, 0]
              }}
              transition={{ duration: 0.4 }}
            />
          ) : (
            <img
              src="/assets/icons/jar-open.png"
              alt=""
              className="w-48 sm:w-56 object-contain drop-shadow-lg -ml-4"
              style={{ imageRendering: 'pixelated' }}
            />
          )}
        </button>
      </div>
    </main>
  );
}
