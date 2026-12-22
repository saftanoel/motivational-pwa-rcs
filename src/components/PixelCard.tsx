import type { ReactNode } from 'react';

interface PixelCardProps {
  children: ReactNode;
  className?: string;
  isInteractive?: boolean;
  onClick?: () => void;
}

/** A pixel-style panel. Interactive cards are real buttons, so they work with keyboards and screen readers. */
export function PixelCard({ children, className = '', isInteractive = false, onClick }: PixelCardProps) {
  const content = (
    <div className="flex-1 p-4 flex flex-col justify-center items-center pointer-events-none">{children}</div>
  );
  if (isInteractive) {
    return (
      <button type="button" onClick={onClick} className={`overflow-hidden game-button cursor-pointer ${className}`}>
        {content}
      </button>
    );
  }
  return <div className={`overflow-hidden game-panel ${className}`}>{content}</div>;
}
