import { Navigate, Route, Routes } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { CozyPixelBackground } from './components/CozyPixelBackground';
import { IOSInstallPrompt } from './components/IOSInstallPrompt';
import { StorageBanner } from './components/StorageBanner';
import { UpdatePrompt } from './components/UpdatePrompt';
import { FutureLettersScreen } from './screens/FutureLettersScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LettersScreen } from './screens/LettersScreen';
import { NotesScreen } from './screens/NotesScreen';
import { SettingsScreen } from './screens/SettingsScreen';

function App() {
  return (
    <CozyPixelBackground>
      <div className="flex-1 w-full min-h-0 flex flex-col z-10 relative">
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/notes" element={<NotesScreen />} />
          <Route path="/letters" element={<FutureLettersScreen />} />
          <Route path="/open-when" element={<LettersScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <BottomNav />

      <StorageBanner />
      <UpdatePrompt />
      <IOSInstallPrompt />

      {/* Landscape blocker: the layout is designed for portrait use on phones. */}
      <div className="hidden [@media(max-height:600px)_and_(orientation:landscape)]:flex fixed inset-0 z-9999 bg-theme-secondary flex-col items-center justify-center p-8 text-center text-theme-text">
        <span className="text-5xl mb-6 transform -rotate-90">📱</span>
        <h2 className="font-pixel text-xl font-bold mb-3 leading-snug text-theme-accent">
          Te rog rotește<br />telefonul!
        </h2>
        <p className="font-pixel text-[12px] leading-relaxed max-w-[280px] text-theme-accent">
          Această aplicație este gândită să fie folosită doar în modul portret.
        </p>
      </div>
    </CozyPixelBackground>
  );
}

export default App;
