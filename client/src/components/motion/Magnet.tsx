'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface MagnetProps {
  children: ReactNode;
  padding?: number;
  strength?: number;
  className?: string;
}

export function Magnet({
  children,
  padding = 80,
  strength = 3,
  className = '',
}: MagnetProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let wasActive = false;

    const handleMove = (e: MouseEvent) => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      const rect = outer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = Math.abs(e.clientX - centerX);
      const distY = Math.abs(e.clientY - centerY);

      if (
        distX < rect.width / 2 + padding &&
        distY < rect.height / 2 + padding
      ) {
        if (!wasActive) {
          inner.style.transition = 'transform 0.3s ease-out';
          wasActive = true;
        }
        const x = (e.clientX - centerX) / strength;
        const y = (e.clientY - centerY) / strength;
        inner.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      } else if (wasActive) {
        wasActive = false;
        inner.style.transition = 'transform 0.6s ease-in-out';
        inner.style.transform = 'translate3d(0px, 0px, 0)';
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [padding, strength]);

  return (
    <div ref={outerRef} className={`inline-block ${className}`}>
      <div
        ref={innerRef}
        style={{
          transform: 'translate3d(0px, 0px, 0)',
          transition: 'transform 0.6s ease-in-out',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
