'use client';

import { Magnet } from '@/components/motion/Magnet';

interface LiveProjectButtonProps {
  href?: string;
  className?: string;
}

export function LiveProjectButton({
  href = '#projects',
  className = '',
}: LiveProjectButtonProps) {
  return (
    <Magnet padding={40} strength={5}>
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noreferrer' : undefined}
        className={`inline-block rounded-full border-2 border-[#D7E2EA] text-[#D7E2EA] font-medium uppercase tracking-widest px-8 py-3 sm:px-10 sm:py-3.5 text-sm sm:text-base transition-colors duration-200 hover:bg-[#D7E2EA]/10 ${className}`}
      >
        Live Project
      </a>
    </Magnet>
  );
}
