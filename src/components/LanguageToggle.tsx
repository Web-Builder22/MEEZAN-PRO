import { Language } from '../translations';

interface LanguageToggleProps {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export default function LanguageToggle({ language, setLanguage }: LanguageToggleProps) {
  const selectLanguage = (nextLang: Language) => {
    setLanguage(nextLang);
    document.documentElement.lang = nextLang;
    document.documentElement.dir = nextLang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('lang', nextLang);
  };

  const toggleLanguage = () => {
    selectLanguage(language === 'en' ? 'ur' : 'en');
  };

  return (
    <button
      id="language-btn"
      type="button"
      dir="ltr"
      onClick={toggleLanguage}
      aria-label="Toggle language between English and Urdu"
      className="inline-flex items-center p-0.5 rounded-full bg-[var(--bg2)] border border-[var(--line)] select-none cursor-pointer transition-colors hover:border-[var(--gold)]"
    >
      <span
        className={`px-2.5 py-1 rounded-full text-xs font-bold tracking-wide transition-colors ${
          language === 'en'
            ? 'bg-[var(--gold)] text-[var(--gi)]'
            : 'text-[var(--mute)] hover:text-[var(--ink)]'
        }`}
      >
        EN
      </span>
      <span
        className={`px-2.5 py-1 rounded-full text-xs font-bold leading-none transition-colors ${
          language === 'ur'
            ? 'bg-[var(--gold)] text-[var(--gi)]'
            : 'text-[var(--mute)] hover:text-[var(--ink)]'
        }`}
      >
        اردو
      </span>
    </button>
  );
}
