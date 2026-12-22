import { BackgroundDecor } from './BackgroundDecor';

export function CozyPixelBackground({ children }: { children: React.ReactNode }) {
  const pixelClipPath = `polygon(
    6px 0, calc(100% - 6px) 0, calc(100% - 6px) 2px, calc(100% - 4px) 2px, calc(100% - 4px) 4px, calc(100% - 2px) 4px, calc(100% - 2px) 6px, 100% 6px,
    100% 100%, 0 100%,
    0 6px, 2px 6px, 2px 4px, 4px 4px, 4px 2px, 6px 2px
  )`;

  return (
    <div 
      className="relative w-full overflow-hidden overscroll-none bg-theme-app"
      style={{ height: '100lvh', minHeight: '100lvh' }}
    >
      <BackgroundDecor />
      
      {/* App Layout Container - Full Viewport, No Margins */}
      <div className="absolute inset-0 w-full h-full flex flex-col z-10 pointer-events-auto">
        {children}
      </div>

      {/* Decorative Border Overlay - Does not affect layout */}
      <div 
        className="absolute inset-0 pointer-events-none z-50"
        style={{ clipPath: pixelClipPath }}
      >
        <div 
          className="w-full h-full border-theme-accent"
          style={{ 
            borderTopWidth: '4px',
            borderLeftWidth: '4px',
            borderRightWidth: '4px',
            borderBottomWidth: '0px',
          }}
        />
      </div>
    </div>
  );
}
