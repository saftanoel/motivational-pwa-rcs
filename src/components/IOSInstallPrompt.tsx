import { useIOSInstallPrompt } from '../hooks/useIOSInstallPrompt';

export function IOSInstallPrompt() {
  const { shouldShowPrompt } = useIOSInstallPrompt();

  if (!shouldShowPrompt) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 animate-in fade-in duration-300 backdrop-blur-md"
      style={{ zIndex: 9999, background: 'rgba(0,0,0,0.7)' }}
    >
      <div
        className="relative max-w-xs w-full p-6 flex flex-col items-center text-center animate-in zoom-in-95 duration-300 game-panel"
        style={{ zIndex: 100 }}
      >
        <h3 className="font-pixel text-lg font-bold text-theme-text mb-4 leading-snug">
          Instalează aplicația<br/>pe ecranul principal
        </h3>

        <div className="font-pixel text-[11px] leading-loose text-left text-theme-text mb-6 w-full">
          <p className="mb-2 font-bold text-[12px] text-theme-accent text-center">Pași:</p>
          <ol className="list-decimal list-inside space-y-2">
            <li>Apasă butonul Share din Safari.</li>
            <li>Derulează și alege "Add to Home Screen".</li>
            <li>Apasă "Add".</li>
            <li>Deschide aplicația de pe Home Screen.</li>
          </ol>
        </div>

        <p className="font-pixel text-[9px] text-dusty-rose mb-2 text-center italic">
          *Pe iPhone, instalarea trebuie făcută din meniul Share al Safari.
        </p>
      </div>
    </div>
  );
}
