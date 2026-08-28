import { useLanguage } from '../../contexts/LanguageContext';
import { Globe } from 'lucide-react';

export function LanguageSwitcher() {
  const { currentLanguage, setLanguage, availableLanguages, loading } = useLanguage();

  if (loading) {
    return (
      <div className="flex items-center space-x-2">
        <Globe className="h-4 w-4 text-dim animate-pulse" />
      </div>
    );
  }

  if (availableLanguages.length === 0) {
    return null;
  }

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLanguage = e.target.value;
    setLanguage(newLanguage);
  };

  return (
    <div className="relative inline-block">
      <div className="flex items-center space-x-2">
        <Globe className="h-4 w-4 text-fire" />
        <select
          value={currentLanguage}
          onChange={handleLanguageChange}
          className="bg-steel border border-graphite text-bone px-3 py-1.5 text-sm focus:outline-none focus:border-fire transition-colors font-barlow cursor-pointer hover:bg-charcoal"
        >
          {availableLanguages.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-charcoal">
              {lang.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
