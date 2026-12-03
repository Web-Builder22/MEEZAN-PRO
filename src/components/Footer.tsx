import React from 'react';
import { BRAND } from '../brand';

interface FooterProps {
  hasMobileBottomNav?: boolean;
}

export default function Footer({ hasMobileBottomNav = false }: FooterProps) {
  return (
    <footer
      className={`w-full bg-[var(--bg2)] border-t border-[var(--line)] px-4 sm:px-8 py-6 ${
        hasMobileBottomNav ? 'pb-24 lg:pb-6' : ''
      } transition-colors duration-200`}
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center justify-center text-center gap-1.5">
        <p className="text-xs sm:text-sm font-bold text-[var(--ink)] flex items-center justify-center gap-2">
          <span className="font-mono font-bold text-[var(--good)]">
            &lt;/&gt;
          </span>
          <span>Crafted with ❤️ by M. Nouman</span>
        </p>
        <p className="text-xs text-[var(--mute)] font-medium">
          {BRAND.getCopyright('en')}
        </p>
      </div>
    </footer>
  );
}
