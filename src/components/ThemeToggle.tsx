import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved !== 'light';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  return (
    <button
      id="theme-toggler"
      type="button"
      onClick={() => setDarkMode(!darkMode)}
      title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="w-[40px] h-[40px] rounded-[10px] border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--gold)] hover:bg-[var(--bg2)] transition-colors cursor-pointer flex items-center justify-center shrink-0"
      aria-label="Toggle theme"
    >
      {darkMode ? (
        <Sun className="h-[18px] w-[18px] text-[var(--gold)]" />
      ) : (
        <Moon className="h-[18px] w-[18px] text-[var(--ink)]" />
      )}
    </button>
  );
}
