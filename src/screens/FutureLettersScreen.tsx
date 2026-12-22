import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SEED_FUTURE_LETTERS } from '../data/seed';
import type { FutureLetter, FutureLetterOpens } from '../data/types';
import { isFutureLetterOpens, isLocalFutureLetters } from '../data/validate';
import { nowMs } from '../lib/clock';
import { dateInputToLocalMidnight, isUnlocked } from '../lib/dates';
import { newLocalId } from '../lib/ids';
import { readJSON, writeJSON } from '../lib/storage';
import { useNow } from '../lib/useNow';

const PIXEL = { imageRendering: 'pixelated' as const };
const NO_LOCAL_LETTERS: FutureLetter[] = [];
const NO_OPENS: FutureLetterOpens = {};

const LOCKED_MESSAGE = 'Nu trișa! 🤫 Rămâne sigilat până la data stabilită.';
const MISSING_FIELDS_MESSAGE = 'Te rog scrie un titlu, un gând și alege o dată!';
const INVALID_DATE_MESSAGE = 'Data aleasă nu este validă.';

function formatDate(timestampMs: number): string {
  return new Date(timestampMs).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function FutureLettersScreen() {
  const [searchParams, setSearchParams] = useSearchParams();
  // ?write=true (the hidden shortcut on Home) opens the writing modal from the first render.
  const [isModalOpen, setIsModalOpen] = useState(() => searchParams.get('write') === 'true');
  const [selectedLetter, setSelectedLetter] = useState<FutureLetter | null>(null);
  // Seed letters are read-only and never copied to storage; only local letters are stored.
  const [localLetters, setLocalLetters] = useState<FutureLetter[]>(() =>
    readJSON('futureLetters', NO_LOCAL_LETTERS, isLocalFutureLetters),
  );
  const [opens, setOpens] = useState<FutureLetterOpens>(() =>
    readJSON('futureLetterOpens', NO_OPENS, isFutureLetterOpens),
  );
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newText, setNewText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [lockedNotice, setLockedNotice] = useState(false);
  const now = useNow();

  // The effect only removes the parameter, so a reload does not reopen the modal.
  useEffect(() => {
    if (searchParams.has('write')) {
      const next = new URLSearchParams(searchParams);
      next.delete('write');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const letters = [...SEED_FUTURE_LETTERS, ...localLetters].sort((a, b) => b.createdAt - a.createdAt);

  const openWriteModal = () => {
    setFormError(null);
    setLockedNotice(false);
    setIsModalOpen(true);
  };

  const handleSealLetter = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = newTitle.trim();
    const content = newText.trim();
    if (!title || !content || !newDate) {
      setFormError(MISSING_FIELDS_MESSAGE);
      return;
    }
    const unlockAt = dateInputToLocalMidnight(newDate);
    if (unlockAt === null) {
      setFormError(INVALID_DATE_MESSAGE);
      return;
    }
    const letter: FutureLetter = {
      id: newLocalId(),
      title,
      content,
      unlockAt,
      createdAt: nowMs(),
      origin: 'local',
    };
    const next = [...localLetters, letter];
    setLocalLetters(next);
    writeJSON('futureLetters', next); // a failure shows the storage banner
    setIsModalOpen(false);
    setFormError(null);
    setNewTitle('');
    setNewDate('');
    setNewText('');
  };

  const handleOpenLetter = (letter: FutureLetter) => {
    const t = nowMs();
    if (!isUnlocked(letter, t)) {
      setLockedNotice(true);
      return;
    }
    setLockedNotice(false);
    if (!Object.hasOwn(opens, letter.id)) {
      const next = { ...opens, [letter.id]: t };
      setOpens(next);
      writeJSON('futureLetterOpens', next);
    }
    setSelectedLetter(letter);
  };

  return (
    <main aria-labelledby="future-letters-title" className="flex-1 w-full overflow-y-auto pt-[max(env(safe-area-inset-top),20px)] px-4 pb-10 flex flex-col relative">
      {/* Header */}
      <div className="flex flex-col items-center mb-8 text-center">
        <h2 id="future-letters-title" className="font-pixel text-xl text-theme-text font-bold mb-3 leading-snug">
          Scrisori către viitor
        </h2>
        <p className="font-pixel text-[10px] text-dusty-rose">
          Gânduri sigilate care își așteaptă rândul.
        </p>
      </div>

      {/* Sealed Envelopes List */}
      <div className="flex flex-col gap-4 pb-[220px] relative z-10 w-full max-w-sm mx-auto">
        {lockedNotice && (
          <p role="alert" className="text-center font-pixel text-[10px] text-theme-text game-panel px-4 py-3">
            {LOCKED_MESSAGE}
          </p>
        )}
        {letters.length === 0 ? (
          <p className="text-center font-pixel text-[10px] text-[var(--accent-primary)] opacity-70">Niciun gând sigilat încă.</p>
        ) : (
          letters.map((letter) => {
            const unlocked = isUnlocked(letter, now);
            const openedAt = Object.hasOwn(opens, letter.id) ? opens[letter.id] : null;

            return (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                key={letter.id}
                onClick={() => handleOpenLetter(letter)}
                className="flex flex-row items-center justify-between p-4 bg-[#ebd5d5] rounded-sm cursor-pointer text-left"
                style={{
                  border: '3px solid var(--accent-primary)',
                  boxShadow: '4px 4px 0px rgba(139, 94, 94, 0.2)',
                }}
              >
                <div className="flex items-center gap-3">
                  {openedAt !== null ? (
                    <img src="/assets/open_when/letter_icon.png" alt="Deschisă" className="w-5 h-5 object-contain shrink-0" style={PIXEL} />
                  ) : (
                    <img src="/assets/lock.png" alt="Sigilată" className="w-5 h-5 object-contain shrink-0" style={PIXEL} />
                  )}
                  <span className="block font-pixel text-[11px] text-theme-text font-bold">
                    {openedAt !== null ? 'Deschisă pe:' : 'Se deschide pe:'}
                    <br />
                    <span className="text-[10px] text-[var(--accent-primary)] font-normal mt-1 block">
                      {formatDate(openedAt ?? letter.unlockAt)}
                    </span>
                    <span className="text-[8px] text-[var(--accent-primary)] opacity-70 font-normal mt-1 block">
                      {openedAt !== null ? 'A fost desigilată! 💖' : unlocked ? 'Poate fi deschisă acum.' : 'Rămâne sigilată până la data stabilită.'}
                    </span>
                  </span>
                </div>
                {/* Sealed decorative icon */}
                <img
                  src="/assets/open_when/letter_icon.png"
                  alt=""
                  className={`w-10 h-10 shrink-0 ${unlocked ? 'opacity-100' : 'opacity-60'}`}
                  style={PIXEL}
                />
              </motion.button>
            );
          })
        )}
      </div>

      {/* Decorative Pile of Letters Footer */}
      <img
        src="/assets/pile_of_envelopes.png"
        alt=""
        className="fixed bottom-[calc(75px+env(safe-area-inset-bottom))] left-1/2 transform -translate-x-1/2 w-[85%] max-w-[280px] object-contain pointer-events-none z-0 opacity-95"
        style={PIXEL}
      />

      {/* Floating Action Button */}
      <motion.button
        type="button"
        aria-label="Scrie o scrisoare"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={openWriteModal}
        className="fixed right-6 bottom-[calc(85px+env(safe-area-inset-bottom))] z-40 w-[60px] h-[60px] flex items-center justify-center cursor-pointer"
      >
        <img
          src="/assets/add_button.png"
          alt=""
          className="w-full h-full object-contain"
          style={{
            ...PIXEL,
            filter: 'drop-shadow(0px 4px 0px rgba(139, 94, 94, 0.4))'
          }}
        />
      </motion.button>

      {/* Writing Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-dark-brown/40 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />

            {/* Modal Body */}
            <motion.form
              role="dialog"
              aria-labelledby="write-letter-title"
              noValidate
              onSubmit={handleSealLetter}
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-[var(--bg-secondary)] rounded-sm p-6 flex flex-col gap-4"
              style={{
                border: '3px solid var(--accent-primary)',
                boxShadow: '8px 8px 0px rgba(139, 94, 94, 0.2)',
              }}
            >
              <button
                type="button"
                aria-label="Închide"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-2 right-3 text-[var(--accent-primary)] font-pixel text-xl hover:scale-110 transition-transform"
              >
                x
              </button>

              <h3 id="write-letter-title" className="font-pixel text-lg text-theme-text text-center mb-2">
                Scrie-ți un gând...
              </h3>

              <div className="flex flex-col gap-1">
                <input
                  type="text"
                  aria-label="Titlu"
                  placeholder="Titlu scurt (ex: 1 Ianuarie 2027)"
                  className="w-full p-2 bg-transparent font-pixel text-[10px] text-theme-text placeholder:text-[var(--accent-primary)]/60 focus:outline-none"
                  style={{ border: '2px solid #ebd5d5', borderRadius: '4px' }}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div
                className="w-full p-3 bg-transparent rounded-sm"
                style={{ border: '2px dashed #ebd5d5' }}
              >
                <textarea
                  aria-label="Mesaj"
                  className="w-full h-32 bg-transparent resize-none font-pixel text-[10px] text-theme-text placeholder:text-[var(--accent-primary)]/60 focus:outline-none leading-relaxed"
                  placeholder="Dragă eu din viitor..."
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="future-letter-date" className="font-pixel text-[9px] text-theme-text">Când să se deschidă?</label>
                <input
                  id="future-letter-date"
                  type="date"
                  className="w-full p-2 bg-transparent font-pixel text-[10px] text-theme-text focus:outline-none"
                  style={{ border: '2px solid #ebd5d5', borderRadius: '4px' }}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </div>

              {formError && (
                <p role="alert" className="font-pixel text-[10px] text-[#C73866] text-center">
                  {formError}
                </p>
              )}

              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full mt-2 py-3 bg-[#ebd5d5] text-theme-text font-pixel text-[11px] font-bold rounded-sm"
                style={{ border: '2px solid var(--accent-primary)' }}
              >
                Sigilează cu încredere
              </motion.button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Read Letter Modal */}
      <AnimatePresence>
        {selectedLetter && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-dark-brown/40 backdrop-blur-sm"
              onClick={() => setSelectedLetter(null)}
            />
            <motion.div
              role="dialog"
              aria-labelledby="read-letter-title"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-[var(--bg-secondary)] rounded-sm p-6 flex flex-col gap-4"
              style={{
                border: '3px solid var(--accent-primary)',
                boxShadow: '8px 8px 0px rgba(139, 94, 94, 0.2)',
                maxHeight: '80vh'
              }}
            >
              <button
                type="button"
                aria-label="Închide"
                onClick={() => setSelectedLetter(null)}
                className="absolute top-2 right-3 text-[var(--accent-primary)] font-pixel text-xl hover:scale-110 transition-transform"
              >
                x
              </button>
              <h3 id="read-letter-title" className="font-pixel text-lg text-theme-text text-center mb-2">
                {selectedLetter.title || 'Scrisoarea ta 🌸'}
              </h3>
              <div className="w-full p-4 bg-transparent rounded-sm overflow-y-auto" style={{ border: '2px dashed #ebd5d5' }}>
                <p className="font-pixel text-[11px] text-theme-text leading-relaxed whitespace-pre-wrap">
                  {selectedLetter.content}
                </p>
              </div>
              <p className="text-center font-pixel text-[9px] text-[var(--accent-primary)] mt-2 opacity-70">
                {Object.hasOwn(opens, selectedLetter.id)
                  ? `Deschisă pe: ${formatDate(opens[selectedLetter.id])}`
                  : `Se deschide pe: ${formatDate(selectedLetter.unlockAt)}`}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
