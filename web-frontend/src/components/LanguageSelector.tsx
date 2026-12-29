import { useState, useEffect, useRef } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface Language {
  code: string;
  name: string;
  nativeName: string;
}

const languages: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া' },
];

// Language name translations in different languages
const languageTranslations: Record<string, Record<string, string>> = {
  en: {
    English: 'English',
    Hindi: 'Hindi',
    Telugu: 'Telugu',
    Tamil: 'Tamil',
    Kannada: 'Kannada',
    Malayalam: 'Malayalam',
    Gujarati: 'Gujarati',
    Punjabi: 'Punjabi',
    Bengali: 'Bengali',
    Marathi: 'Marathi',
    Odia: 'Odia',
    Assamese: 'Assamese',
  },
  hi: {
    English: 'अंग्रेज़ी',
    Hindi: 'हिन्दी',
    Telugu: 'तेलुगू',
    Tamil: 'तमिल',
    Kannada: 'कन्नड़',
    Malayalam: 'मलयालम',
    Gujarati: 'गुजराती',
    Punjabi: 'पंजाबी',
    Bengali: 'बंगाली',
    Marathi: 'मराठी',
    Odia: 'ओड़िया',
    Assamese: 'असमिया',
  },
  te: {
    English: 'ఆంగ్లం',
    Hindi: 'హిందీ',
    Telugu: 'తెలుగు',
    Tamil: 'తమిళం',
    Kannada: 'కన్నడ',
    Malayalam: 'మలయాళం',
    Gujarati: 'గుజరాతీ',
    Punjabi: 'పంజాబీ',
    Bengali: 'బెంగాలీ',
    Marathi: 'మరాఠీ',
    Odia: 'ఒడియా',
    Assamese: 'అస్సామీస్',
  },
  ta: {
    English: 'ஆங்கிலம்',
    Hindi: 'இந்தி',
    Telugu: 'தெலுங்கு',
    Tamil: 'தமிழ்',
    Kannada: 'கன்னடம்',
    Malayalam: 'மலையாளம்',
    Gujarati: 'குஜராத்தி',
    Punjabi: 'பஞ்சாபி',
    Bengali: 'வங்காளி',
    Marathi: 'மராத்தி',
    Odia: 'ஒடியா',
    Assamese: 'அசாமிய',
  },
  kn: {
    English: 'ಆಂಗ್ಲ',
    Hindi: 'ಹಿಂದಿ',
    Telugu: 'ತೆಲುಗು',
    Tamil: 'ತಮಿಳು',
    Kannada: 'ಕನ್ನಡ',
    Malayalam: 'ಮಲಯಾಳಂ',
    Gujarati: 'ಗುಜರಾತಿ',
    Punjabi: 'ಪಂಜಾಬಿ',
    Bengali: 'ಬಂಗಾಳಿ',
    Marathi: 'ಮರಾಠಿ',
    Odia: 'ಒಡಿಯಾ',
    Assamese: 'ಅಸ್ಸಾಮಿ',
  },
  ml: {
    English: 'ഇംഗ്ലീഷ്',
    Hindi: 'ഹിന്ദി',
    Telugu: 'തെലുങ്ക്',
    Tamil: 'തമിഴ്',
    Kannada: 'കന്നഡ',
    Malayalam: 'മലയാളം',
    Gujarati: 'ഗുജറാത്തി',
    Punjabi: 'പഞ്ചാബി',
    Bengali: 'ബംഗാളി',
    Marathi: 'മറാഠി',
    Odia: 'ഒഡിയ',
    Assamese: 'അസമീസ്',
  },
  gu: {
    English: 'અંગ્રેજી',
    Hindi: 'હિંદી',
    Telugu: 'તેલુગુ',
    Tamil: 'તમિલ',
    Kannada: 'કન્નડ',
    Malayalam: 'મલયાળમ',
    Gujarati: 'ગુજરાતી',
    Punjabi: 'પંજાબી',
    Bengali: 'બંગાળી',
    Marathi: 'મરાઠી',
    Odia: 'ઓડિયા',
    Assamese: 'અસમિયા',
  },
  pa: {
    English: 'ਅੰਗਰੇਜ਼ੀ',
    Hindi: 'ਹਿੰਦੀ',
    Telugu: 'ਤੇਲਗੂ',
    Tamil: 'ਤਮਿਲ',
    Kannada: 'ਕੰਨੜ',
    Malayalam: 'ਮਲਿਆਲਮ',
    Gujarati: 'ਗੁਜਰਾਤੀ',
    Punjabi: 'ਪੰਜਾਬੀ',
    Bengali: 'ਬੰਗਾਲੀ',
    Marathi: 'ਮਰਾਠੀ',
    Odia: 'ਓਡੀਆ',
    Assamese: 'ਅਸਾਮੀ',
  },
  bn: {
    English: 'ইংরেজি',
    Hindi: 'হিন্দি',
    Telugu: 'তেলুগু',
    Tamil: 'তামিল',
    Kannada: 'কন্নড়',
    Malayalam: 'মলয়ালম',
    Gujarati: 'গুজরাটি',
    Punjabi: 'পাঞ্জাবি',
    Bengali: 'বাংলা',
    Marathi: 'মারাঠি',
    Odia: 'ওড়িয়া',
    Assamese: 'অসমীয়া',
  },
  mr: {
    English: 'इंग्रजी',
    Hindi: 'हिंदी',
    Telugu: 'तेलुगू',
    Tamil: 'तमिळ',
    Kannada: 'कन्नड',
    Malayalam: 'मल्याळम',
    Gujarati: 'गुजराती',
    Punjabi: 'पंजाबी',
    Bengali: 'बंगाली',
    Marathi: 'मराठी',
    Odia: 'ओडिया',
    Assamese: 'आसामी',
  },
  or: {
    English: 'ଇଂରାଜୀ',
    Hindi: 'ହିନ୍ଦୀ',
    Telugu: 'ତେଲୁଗୁ',
    Tamil: 'ତାମିଲ',
    Kannada: 'କନ୍ନଡ',
    Malayalam: 'ମଲୟାଳମ',
    Gujarati: 'ଗୁଜରାଟୀ',
    Punjabi: 'ପଞ୍ଜାବୀ',
    Bengali: 'ବଙ୍ଗାଳୀ',
    Marathi: 'ମରାଠୀ',
    Odia: 'ଓଡ଼ିଆ',
    Assamese: 'ଆସାମୀ',
  },
  as: {
    English: 'ইংৰাজী',
    Hindi: 'হিন্দী',
    Telugu: 'তেলেগু',
    Tamil: 'তামিল',
    Kannada: 'কন্নড়',
    Malayalam: 'মলয়ালম',
    Gujarati: 'গুজৰাটী',
    Punjabi: 'পাঞ্জাবী',
    Bengali: 'বঙালী',
    Marathi: 'মৰাঠী',
    Odia: 'ওড়িয়া',
    Assamese: 'অসমীয়া',
  },
};

const LanguageSelector = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<Language>(languages[0]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef(false);

  useEffect(() => {
    // Clear reload flag on mount (in case page was reloaded due to language change)
    sessionStorage.removeItem('languageChangeInProgress');

    // Only run once on mount
    if (isInitialized.current) return;
    isInitialized.current = true;

    // Get current language from cookie (Google Translate uses cookies)
    const getLanguageFromCookie = () => {
      const cookies = document.cookie.split(';');
      const googtransCookie = cookies.find(c => c.trim().startsWith('googtrans='));
      if (googtransCookie) {
        const value = googtransCookie.split('=')[1];
        if (value && value !== '') {
          // Format: /en/hi -> hi
          const parts = value.split('/');
          if (parts.length >= 3) {
            return parts[2];
          }
        }
      }
      return null;
    };

    // Load saved language preference or from cookie
    const savedLang = localStorage.getItem('selectedLanguage') || getLanguageFromCookie();
    if (savedLang) {
      const lang = languages.find(l => l.code === savedLang);
      if (lang) {
        setCurrentLanguage(lang);
      }
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = (langCode: string) => {
    // Don't do anything if selecting the same language
    if (langCode === currentLanguage.code) {
      setIsOpen(false);
      return;
    }

    // Set the cookie for Google Translate (this is the primary method)
    const domain = window.location.hostname;
    if (langCode === 'en') {
      // Clear the cookie for English
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + domain;
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    } else {
      // Set cookie for other languages
      document.cookie = `googtrans=/en/${langCode}; path=/; domain=${domain}`;
      document.cookie = `googtrans=/en/${langCode}; path=/;`;
    }

    localStorage.setItem('selectedLanguage', langCode);
    const lang = languages.find(l => l.code === langCode) || languages[0];
    setCurrentLanguage(lang);
    setIsOpen(false);

    // Function to trigger language change via select element
    const triggerLanguageChange = () => {
      const selectElement = document.querySelector<HTMLSelectElement>('.goog-te-combo');
      if (selectElement) {
        // Check if value needs to change
        if (selectElement.value !== langCode) {
          selectElement.value = langCode;
          // Create and dispatch change event
          const event = new Event('change', { bubbles: true, cancelable: true });
          selectElement.dispatchEvent(event);
          
          // Also try triggering via iframe if available
          const iframe = document.querySelector<HTMLIFrameElement>('iframe.goog-te-menu-frame');
          if (iframe?.contentDocument) {
            const iframeSelect = iframe.contentDocument.querySelector<HTMLSelectElement>('select');
            if (iframeSelect && iframeSelect.value !== langCode) {
              iframeSelect.value = langCode;
              iframeSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
        }
        return true;
      }
      return false;
    };

    // Try immediately
    if (triggerLanguageChange()) {
      // If successful, reload page to apply translation (Google Translate needs this)
      // Use a flag to prevent infinite loops
      const reloadFlag = sessionStorage.getItem('languageChangeInProgress');
      if (!reloadFlag) {
        sessionStorage.setItem('languageChangeInProgress', 'true');
        setTimeout(() => {
          window.location.reload();
        }, 100);
      }
      return;
    }

    // If select doesn't exist yet, wait for Google Translate to initialize
    let attempts = 0;
    const maxAttempts = 15; // Try for up to 3 seconds (15 * 200ms)
    
    const checkAndTrigger = setInterval(() => {
      attempts++;
      if (triggerLanguageChange()) {
        clearInterval(checkAndTrigger);
        // Reload after successful trigger
        const reloadFlag = sessionStorage.getItem('languageChangeInProgress');
        if (!reloadFlag) {
          sessionStorage.setItem('languageChangeInProgress', 'true');
          setTimeout(() => {
            window.location.reload();
          }, 100);
        }
      } else if (attempts >= maxAttempts) {
        clearInterval(checkAndTrigger);
        // If still not found after max attempts, reload anyway (cookie is set)
        const reloadFlag = sessionStorage.getItem('languageChangeInProgress');
        if (!reloadFlag) {
          sessionStorage.setItem('languageChangeInProgress', 'true');
          setTimeout(() => {
            window.location.reload();
          }, 100);
        }
      }
    }, 200);
  };

  return (
    <div className="relative notranslate" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex min-h-[44px] items-center gap-1 px-1.5 text-ink sm:gap-1.5 sm:px-2 transition-colors hover:text-brick"
      >
        <span className="hidden sm:inline notranslate">{currentLanguage.nativeName}</span>
        <span className="sm:hidden notranslate">{currentLanguage.code.toUpperCase()}</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} aria-hidden />
      </button>

      {isOpen && (
        <div className="notranslate fixed inset-x-4 z-50 mt-2 max-h-[70dvh] overflow-y-auto border border-ink bg-white sm:absolute sm:inset-x-auto sm:right-0 sm:w-64">
          {languages.map((lang) => {
            const isCurrent = currentLanguage.code === lang.code;
            // The name in the current language, or in the language itself when browsing in English
            const localName = currentLanguage.code === 'en' || isCurrent
              ? lang.nativeName
              : languageTranslations[currentLanguage.code]?.[lang.name] || lang.nativeName;
            return (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className={cn(
                  'notranslate flex min-h-[44px] w-full items-center gap-3 border-b border-rule px-4 py-2 text-left transition-colors last:border-b-0 hover:bg-brick-wash',
                  isCurrent && 'font-semibold text-brick'
                )}
              >
                <span className="notranslate">{lang.name}</span>
                {!(currentLanguage.code === 'en' && lang.code === 'en') && (
                  <span className="notranslate text-stone">{localName}</span>
                )}
                {isCurrent && <Check className="ml-auto h-4 w-4" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
