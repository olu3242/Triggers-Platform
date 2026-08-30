import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (code: string) => void;
  t: (key: string) => string;
  availableLanguages: Language[];
  loading: boolean;
}

interface Language {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

interface Translation {
  [key: string]: string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children, remote = true }: { children: ReactNode; remote?: boolean }) {
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    return localStorage.getItem('preferred_language') || 'en';
  });
  const [availableLanguages, setAvailableLanguages] = useState<Language[]>(remote ? [] : [{ id: 'en', name: 'English', code: 'en', is_active: true }]);
  const [translations, setTranslations] = useState<Translation>({});
  const [loading, setLoading] = useState(remote);

  useEffect(() => {
    if (!remote) return;
    loadLanguages();
    loadTranslations(currentLanguage);
  }, [remote]);

  useEffect(() => {
    if (!remote) return;
    loadTranslations(currentLanguage);
  }, [currentLanguage, remote]);

  async function loadLanguages() {
    try {
      const { data, error } = await supabase
        .from('languages')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setAvailableLanguages(data || []);
    } catch (error) {
      console.error('Error loading languages:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadTranslations(languageCode: string) {
    try {
      const { data, error } = await supabase
        .from('translations')
        .select('key, value')
        .eq('language_code', languageCode);

      if (error) throw error;

      const translationMap: Translation = {};
      data?.forEach((item) => {
        translationMap[item.key] = item.value;
      });

      setTranslations(translationMap);
    } catch (error) {
      console.error('Error loading translations:', error);
    }
  }

  function setLanguage(code: string) {
    setCurrentLanguage(code);
    localStorage.setItem('preferred_language', code);
  }

  function t(key: string): string {
    return translations[key] || key;
  }

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        t,
        availableLanguages,
        loading,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
