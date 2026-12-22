import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SEED_OPEN_WHEN_CATEGORIES, SEED_OPEN_WHEN_MESSAGES } from '../data/seed';
import type { OpenWhenMessage, OpenWhenReads } from '../data/types';
import { isOpenWhenReads } from '../data/validate';
import { nowMs } from '../lib/clock';
import { pickOpenWhen } from '../lib/pick';
import { readJSON, writeJSON } from '../lib/storage';

const PIXEL = { imageRendering: 'pixelated' as const };
const EMPTY_READS: OpenWhenReads = {};
const CATEGORIES = [...SEED_OPEN_WHEN_CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);

export function LettersScreen() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentLetter, setCurrentLetter] = useState<OpenWhenMessage | null>(null);

  // Selection, the clock read and the write all happen in this event handler.
  const handleSignpostClick = (categoryId: string) => {
    const messages = SEED_OPEN_WHEN_MESSAGES.filter((m) => m.categoryId === categoryId);
    const reads = readJSON('openWhenReads', EMPTY_READS, isOpenWhenReads);
    const chosen = pickOpenWhen(messages, reads);
    setCurrentLetter(chosen);
    setIsModalOpen(true);
    if (chosen !== null) {
      writeJSON('openWhenReads', { ...reads, [chosen.id]: nowMs() }); // a failure shows the storage banner
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentLetter(null);
  };

  return (
    <main aria-labelledby="open-when-title" className="flex-1 flex flex-col min-h-0 w-full pt-[max(env(safe-area-inset-top),20px)] pb-[calc(120px+env(safe-area-inset-bottom))] relative">
      {/* Header */}
      <div className="shrink-0 text-center mb-4 mt-2">
        <h2 id="open-when-title" className="font-pixel text-lg text-theme-text font-bold">
          Deschide doar când...
        </h2>
      </div>

      {/* Main Content / Signpost Wrapper */}
      <div className="flex-1 min-h-0 w-full flex flex-col justify-end items-center relative">
        {/* Grass Base */}
        <div className="fixed left-0 right-0 z-30 pointer-events-none" style={{ bottom: 'calc(58px + env(safe-area-inset-bottom))' }}>
          <img
            src="/assets/open_when/grass_base.png"
            alt=""
            className="w-full h-auto object-contain object-bottom"
            style={{ ...PIXEL, display: 'block' }}
          />
        </div>

        {/* Sign Post Construction */}
        <div className="relative w-full flex flex-col items-center justify-end z-20 pb-[calc(70px+env(safe-area-inset-bottom))]" style={{ maxWidth: '300px' }}>
          {/* Authentic Vertical Pole — Single Left Pole Only */}
          <div style={{ position: 'absolute', left: '15%', top: '15px', bottom: '-200px', width: '16px', zIndex: -1 }}>
            <div
              className="w-full h-full"
              style={{
                ...PIXEL,
                backgroundImage: "url('/assets/pole-segment.png')",
                backgroundRepeat: 'repeat-y',
                backgroundSize: '100% auto',
              }}
            />
          </div>

          {/* Stacked Planks */}
          <div className="relative w-full flex flex-col items-center z-10" style={{ gap: '2px' }}>
            {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  className="relative cursor-pointer block"
                  style={{
                    width: '100%',
                    maxWidth: '240px',
                    margin: '0 auto 10px auto',
                    transition: 'transform 0.15s ease'
                  }}
                  onPointerDown={(e) => {
                    e.currentTarget.style.transform = 'scale(0.97)';
                  }}
                  onPointerUp={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  onPointerLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  onClick={() => handleSignpostClick(cat.id)}
                >
                  {/* Sign Board Plank */}
                  <img
                    src="/assets/open_when/sign_board_empty.png"
                    alt=""
                    style={{
                      ...PIXEL,
                      width: '100%',
                      height: 'auto',
                      objectFit: 'contain',
                      display: 'block'
                    }}
                  />

                  {/* Category Icon */}
                  <img
                    src={cat.icon}
                    alt=""
                    style={{
                      ...PIXEL,
                      position: 'absolute',
                      left: '8%',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 2,
                      width: '28px',
                      height: '28px',
                      objectFit: 'contain'
                    }}
                  />

                  {/* Category Label */}
                  <span
                    style={{
                      position: 'absolute',
                      left: '25%',
                      right: '10%',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 2,
                      textAlign: 'left'
                    }}
                    className="block font-pixel text-[9px] text-theme-text font-bold leading-tight"
                  >
                    {cat.label}
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Read Letter Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-dark-brown/30 backdrop-blur-[2px]"
              onClick={closeModal}
            />

            <motion.div
              role="dialog"
              aria-label="Scrisoare"
              className="relative z-10 flex flex-col items-center justify-center w-[90%] max-w-[380px]"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
            >
              <div className="relative w-full drop-shadow-2xl">
                {/* Main Parchment Image */}
                <img
                  src="/assets/icons/note-paper.png"
                  alt=""
                  className="w-full object-contain pointer-events-none"
                  style={{ imageRendering: 'pixelated' }}
                />

                {/* Note Content */}
                <div className="absolute inset-0 flex flex-col items-center pt-8 pb-12 px-8">
                  <button
                    type="button"
                    aria-label="Închide"
                    onClick={closeModal}
                    className="absolute top-4 right-6 text-[var(--accent-primary)] font-pixel text-xl hover:scale-110 transition-transform z-20"
                  >
                    x
                  </button>

                  {currentLetter ? (
                    <div className="w-full h-full flex flex-col pt-4">
                      <h3 className="font-pixel text-lg text-theme-text text-center mb-3 leading-snug shrink-0 px-2">
                        {currentLetter.title}
                      </h3>
                      <div className="flex-1 w-full overflow-y-auto px-1">
                        <p className="font-pixel text-[12px] sm:text-[14px] text-theme-text leading-loose wrap-break-word whitespace-pre-wrap text-center">
                          {currentLetter.content}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-center items-center h-full">
                      <p className="font-pixel text-[12px] text-theme-text text-center leading-relaxed">
                        Nu există încă<br />scrisori aici.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
