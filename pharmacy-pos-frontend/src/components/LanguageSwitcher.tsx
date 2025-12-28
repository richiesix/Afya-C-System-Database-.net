import React, { useState } from 'react';
import { setLanguage, getLanguage } from '../services/i18nService';

const LanguageSwitcher: React.FC = () => {
  const [lang, setLang] = useState(getLanguage());

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLanguage(e.target.value as 'en' | 'fr');
    setLang(e.target.value as 'en' | 'fr');
    window.location.reload(); // Reload to apply language change everywhere
  };

  return (
    <select
      value={lang}
      onChange={handleChange}
      className="border rounded px-2 py-1 text-sm bg-white"
      aria-label="Select language"
    >
      <option value="en">English</option>
      <option value="fr">Français</option>
    </select>
  );
};

export default LanguageSwitcher; 