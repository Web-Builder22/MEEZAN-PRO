import React from 'react';
import { Language } from './translations';

/**
 * Centralized Brand Configuration for Meezan Pro
 */
export const BRAND = {
  name: 'Meezan Pro',
  displayName: 'Meezan Pro',
  nameUr: 'میزان پرو',
  tagline: 'Every Account. Perfectly Balanced.',
  taglineSecondary: 'Balance your business. Flow with confidence.',
  taglineUr: 'ہر کھاتہ۔ مکمل توازن کے ساتھ۔',
  category: 'Modern Business Accounting & Financial Management SaaS',
  categoryUr: 'جدید کاروباری اکاؤنٹنگ اور مالیاتی مینجمنٹ سسٹم',
  copyrightYear: 2026,
  getCopyright(lang: Language = 'en') {
    return lang === 'en'
      ? `© ${this.copyrightYear} ${this.name}. All rights reserved.`
      : `© ${this.copyrightYear} ${this.name}. جملہ حقوق محفوظ ہیں۔`;
  },
  getName(lang: Language = 'en') {
    return lang === 'en' ? this.name : `${this.name} (${this.nameUr})`;
  },
  getTagline(lang: Language = 'en') {
    return lang === 'en' ? this.tagline : this.taglineUr;
  },
  exportPrefix: 'meezan_pro_backup',
  defaultBusinessName: 'Meezan Pro Business'
} as const;

interface MeezanLogoProps {
  size?: 'sm' | 'md' | 'lg' | number;
  className?: string;
}

/**
 * Bespoke MeezanFlow Balance Scale Mark (SVG)
 */
export function MeezanFlowLogo({ size = 'md', className = '' }: MeezanLogoProps) {
  const normalizedSize: 'sm' | 'md' | 'lg' =
    typeof size === 'number'
      ? size <= 30
        ? 'sm'
        : size >= 40
        ? 'lg'
        : 'md'
      : size;

  const dimensions =
    normalizedSize === 'sm'
      ? 'h-7 w-7'
      : normalizedSize === 'lg'
      ? 'h-11 w-11'
      : 'h-8 w-8';

  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`${dimensions} shrink-0 select-none ${className}`}
    >
      <rect width="32" height="32" rx="9" fill="#0b3327" stroke="#d9b449" strokeWidth="1.2" />
      <path
        d="M16 6v20M7 11h18M7 11l-3 8a4 4 0 0 0 6 0zM25 11l-3 8a4 4 0 0 0 6 0z"
        stroke="#d9b449"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Extracts 1-2 uppercase initials from a customer or supplier name
 */
export function getPartyInitials(name: string): string {
  if (!name || !name.trim()) return 'MP';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
}

interface PartyAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
  className?: string;
}

/**
 * Clean Party Avatar matching MeezanFlow surface tokens
 */
export function PartyAvatar({
  name,
  size = 'md',
  showBadge = false,
  className = ''
}: PartyAvatarProps) {
  const initials = getPartyInitials(name);
  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
      ? 'h-12 w-12 text-base'
      : 'h-[42px] w-[42px] text-[14px]';

  return (
    <div
      className={`relative ${boxClass} rounded-[12px] bg-[var(--bg2)] border border-[var(--line)] flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <span className="font-semibold text-[var(--good)] leading-none">
        {initials}
      </span>
      {showBadge && (
        <span
          className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full bg-[var(--good)] border-2 border-[var(--card)]"
          title="Verified Account"
        />
      )}
    </div>
  );
}
