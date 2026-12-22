import { NavLink } from 'react-router-dom';
import { HomePixelIcon, JarHeartsPixelIcon, EnvelopePixelIcon, GearPixelIcon } from './PixelIcons';

export function BottomNav() {
  const tabs = [
    { id: 'home', path: '/', icon: HomePixelIcon, label: 'Acasă' },
    { id: 'jar', path: '/notes', icon: JarHeartsPixelIcon, label: 'Bilețele' },
    { id: 'envelope', path: '/letters', icon: EnvelopePixelIcon, label: 'Scrisori' },
    { id: 'settings', path: '/settings', icon: GearPixelIcon, label: 'Setări' }
  ] as const;

  // Shared pixel texture for the nav and the bleed layer
  const pixelBackgroundStyle = {
    backgroundColor: 'var(--bg-primary)',
    backgroundImage: 'linear-gradient(45deg, var(--pattern-color) 25%, transparent 25%, transparent 75%, var(--pattern-color) 75%, var(--pattern-color)), linear-gradient(45deg, var(--pattern-color) 25%, transparent 25%, transparent 75%, var(--pattern-color) 75%, var(--pattern-color))',
    backgroundSize: '8px 8px',
    backgroundPosition: '0 0, 4px 4px',
    backgroundRepeat: "repeat"
  };

  return (
    <nav
      className="pixel-nav w-full shrink-0 relative z-40"
      style={{
        '--bottom-nav-base-height': '58px',
        '--bottom-nav-safe': 'env(safe-area-inset-bottom)',
        '--bottom-nav-height': 'calc(var(--bottom-nav-base-height) + var(--bottom-nav-safe))',
        '--bottom-nav-row-height': '64px',
        '--bottom-nav-visual-offset': '8px', /* Nudge buttons slightly higher than perfect center */
        '--bottom-nav-row-bottom': 'calc(((var(--bottom-nav-height) - var(--bottom-nav-row-height)) / 2) + var(--bottom-nav-visual-offset))',
        
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 'var(--bottom-nav-height)',
        padding: 0,
        margin: 0,
        boxSizing: 'border-box',
        ...pixelBackgroundStyle
      } as React.CSSProperties}
    >
      {/* Inner Button Row */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'var(--bottom-nav-row-bottom)',
          height: 'var(--bottom-nav-row-height)',
          padding: 0,
          margin: 0,
          display: 'flex',
          alignItems: 'end',
          justifyContent: 'space-around'
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.id}
              to={tab.path}
              className={({ isActive }) =>
                `flex justify-center items-center nav-button game-button ${isActive ? 'game-button-active' : ''}`
              }
              style={{ height: '56px', padding: '0 20px' }}
              aria-label={tab.label}
            >
              {({ isActive }) => (
                <div
                  className={`w-10 h-10 flex items-center justify-center transition-all duration-200 ${isActive ? 'opacity-100 scale-95' : 'opacity-50 scale-100'}`}
                >
                  <Icon className="w-full h-full" />
                </div>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
