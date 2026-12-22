import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  MapPin,
  Check,
  ChevronRight,
  Sun,
  Moon,
  Search,
  Loader2,
  Compass,
  GraduationCap,
  Bell,
  BookOpen,
  Palette,
  Calendar,
  ShieldCheck
} from 'lucide-react';
import { Settings, CalendarType, PaliScript, ThemeColor } from '../../types';
import { PALI_SCRIPTS } from '../SettingsModal';
import { PaliText } from '../PaliText';
import { LabeledSelect } from '../LabeledSelect';
import { cn } from '../../lib/utils';
import { useI18n } from '../../hooks/useI18n';

export interface OnboardingModalProps {
  show: boolean;
  onClose: () => void;
  settings: Settings;
  onSave: (newSettings: Settings) => void;
}

const UI_LANG_CARDS = [
  { value: 'en', label: 'English', subLabel: 'English', lang: 'en', fontFamily: "'Manrope', ui-sans-serif, system-ui, sans-serif" },
  { value: 'si', label: 'සිංහල', subLabel: 'Sinhala', lang: 'si', fontFamily: "'sinhala-sans', 'Noto Sans Sinhala', sans-serif" },
  { value: 'my', label: 'မြန်မာ', subLabel: 'Burmese', lang: 'my', fontFamily: "'Noto Sans Myanmar', 'myanmar', 'Pyidaungsu', sans-serif" },
  { value: 'th', label: 'ไทย', subLabel: 'Thai', lang: 'th', fontFamily: "'Noto Sans Thai', 'thai', sans-serif" },
  { value: 'km', label: 'ខ្មែរ', subLabel: 'Khmer', lang: 'km', fontFamily: "'Noto Sans Khmer', 'khmer', sans-serif" },
  { value: 'lo', label: 'ລາວ', subLabel: 'Lao', lang: 'lo', fontFamily: "'lao-ui', 'lao', sans-serif" },
  { value: 'vi', label: 'Tiếng Việt', subLabel: 'Vietnamese', lang: 'vi', fontFamily: "'Manrope', ui-sans-serif, system-ui, sans-serif" },
  { value: 'ru', label: 'Русский', subLabel: 'Russian', lang: 'ru', fontFamily: "'Manrope', ui-sans-serif, system-ui, sans-serif" },
] as const;

const THEME_OPTIONS: Array<{
  id: ThemeColor;
  name: string;
  pali: string;
  desc: string;
  lightHex: string;
  darkHex: string;
  previewBg: string;
}> = [
  {
    id: 'saffron',
    name: 'Saffron',
    pali: 'Kāsāva',
    desc: 'Monastic robes & serene dawn',
    lightHex: '#7f5700',
    darkHex: '#e8ac41',
    previewBg: 'bg-[#7f5700]'
  },
  {
    id: 'indigo',
    name: 'Indigo',
    pali: 'Samatha',
    desc: 'Deep tranquility & night sky',
    lightHex: '#4f46e5',
    darkHex: '#818cf8',
    previewBg: 'bg-indigo-600'
  },
  {
    id: 'emerald',
    name: 'Emerald',
    pali: 'Arañña',
    desc: 'Forest monastery & Bodhi leaf',
    lightHex: '#059669',
    darkHex: '#34d399',
    previewBg: 'bg-emerald-600'
  },
  {
    id: 'rose',
    name: 'Rose',
    pali: 'Paduma',
    desc: 'Compassionate lotus blossom',
    lightHex: '#e11d48',
    darkHex: '#fb7185',
    previewBg: 'bg-rose-600'
  },
  {
    id: 'slate',
    name: 'Slate',
    pali: 'Pabbata',
    desc: 'Mountain hermitage & calm stone',
    lightHex: '#475569',
    darkHex: '#94a3b8',
    previewBg: 'bg-slate-700'
  }
];

const CALENDAR_STYLES: Array<{
  id: CalendarType;
  name: string;
  origin: string;
  desc: string;
  sampleName: string;
  samplePali: string;
}> = [
  {
    id: 'srilanka',
    name: 'Sri Lankan Tradition',
    origin: 'Sri Lanka & IIT',
    desc: 'Traditional Theravāda Poya calendar based on Sri Lankan Buddhist Era reckoning.',
    sampleName: 'Full Moon Poya Day',
    samplePali: 'Pasalosvaka Poya',
  },
  {
    id: 'thai',
    name: 'Thai Tradition',
    origin: 'Dhammayut & Mahanikaya',
    desc: 'Thai forest tradition lunar reckoning with 15-Kham and 8-Kham lunar day counting.',
    sampleName: '15-Kham Waxing Moon Uposatha',
    samplePali: 'Upasatha Khun 15 Kham',
  },
  {
    id: 'myanmar',
    name: 'Myanmar Tradition',
    origin: 'Myanmar / Burma',
    desc: 'Traditional Burmese Thandeikta calendar and lunar month calculations with Watat leap months.',
    sampleName: 'Full Moon Day of Tazaungmon',
    samplePali: 'La-Pyae Uposatha',
  },
  {
    id: 'lunar',
    name: 'Traditional Lunar',
    origin: 'Universal Astronomical',
    desc: 'Pure astronomical lunar calculation matching celestial sun-moon conjunctions.',
    sampleName: 'Astronomical Full Moon Phase',
    samplePali: 'Puṇṇamī Uposatha',
  },
];

type OnboardingStepId =
  | 'language'
  | 'script'
  | 'theme'
  | 'location'
  | 'identity'
  | 'monastic_details'
  | 'calendar'
  | 'analytics'
  | 'ready';

export function OnboardingModal({
  show,
  onClose,
  settings,
  onSave,
}: OnboardingModalProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [localSettings, setLocalSettings] = useState<Settings>(() => {
    const defaultRole = !settings.hasCompletedOnboarding ? 'monk' : (settings.userRole || 'monk');
    return {
      ...settings,
      userRole: defaultRole,
      isIITStudent: defaultRole === 'monk' ? (settings.isIITStudent ?? true) : false,
    };
  });
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [heroHeight, setHeroHeight] = useState<number | null>(null);

  // Reset scroll position to top whenever advancing or going back
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentStepIndex]);

  // Smoothly track ideal hero height as step content or viewport size changes
  useLayoutEffect(() => {
    if (!show) return;

    const computeHeroHeight = () => {
      const container = scrollContainerRef.current;
      const main = mainRef.current;
      if (!container || !main) return;
      const activeStep = main.querySelector(`[data-step="${currentStepId}"]`) as HTMLElement | null;
      if (!activeStep || activeStep.offsetHeight < 20) return;

      const containerH = container.clientHeight;
      const mainStyles = getComputedStyle(main);
      const mainPadY = (parseFloat(mainStyles.paddingTop) || 0) + (parseFloat(mainStyles.paddingBottom) || 0);
      const mainNaturalH = activeStep.offsetHeight + mainPadY;
      const minHero = 116;
      const available = containerH - minHero - mainNaturalH;
      const nextHeight = available > 0 ? Math.round(minHero + available * (6 / 7)) : minHero;

      setHeroHeight(prev => (prev === nextHeight ? prev : nextHeight));
    };

    computeHeroHeight();

    const observer = new ResizeObserver(() => {
      computeHeroHeight();
    });

    if (scrollContainerRef.current) observer.observe(scrollContainerRef.current);
    const activeStep = mainRef.current?.querySelector(`[data-step="${currentStepId}"]`);
    if (activeStep) observer.observe(activeStep);

    return () => observer.disconnect();
  }, [show, currentStepIndex]);

  // Search & Geocoding state
  const [addressSearch, setAddressSearch] = useState('');
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [locationSuccessMsg, setLocationSuccessMsg] = useState('');

  // Keep localSettings in sync if settings prop updates initially
  useEffect(() => {
    if (show) {
      const defaultRole = !settings.hasCompletedOnboarding ? 'monk' : (settings.userRole || 'monk');
      setLocalSettings({
        ...settings,
        userRole: defaultRole,
        isIITStudent: defaultRole === 'monk' ? (settings.isIITStudent ?? true) : false,
      });
      setCurrentStepIndex(0);
      setDirection(1);
    }
  }, [show]);

  const { tFor } = useI18n();
  const tr = (key: string) => tFor(localSettings.language, `onboarding.${key}`);

  // Real-time theme application so user experiences changes immediately
  const applyThemeLive = (themeColor: ThemeColor, darkMode: boolean) => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);

    const lightColors: Record<string, string> = {
      saffron: '#7f5700',
      indigo: '#4f46e5',
      emerald: '#059669',
      rose: '#e11d48',
      slate: '#475569'
    };
    const darkColors: Record<string, string> = {
      saffron: '#e8ac41',
      indigo: '#818cf8',
      emerald: '#34d399',
      rose: '#fb7185',
      slate: '#94a3b8'
    };

    const colorMap = darkMode ? darkColors : lightColors;
    const chosenAccent = colorMap[themeColor] || colorMap.saffron;
    root.style.setProperty('--accent', chosenAccent);
    root.style.setProperty('--saffron', chosenAccent);
  };

  // Dynamic step list (includes monastic_details only when Monastic/Bhikkhu is selected)
  const activeSteps: OnboardingStepId[] = [
    'language',
    'script',
    'theme',
    'location',
    'identity',
    ...(localSettings.userRole === 'monk' ? (['monastic_details'] as const) : []),
    'calendar',
    'analytics',
    'ready',
  ];
  const currentStepId: OnboardingStepId = activeSteps[currentStepIndex] || 'language';

  // Step transitions
  const handleNext = () => {
    if (currentStepIndex < activeSteps.length - 1) {
      setDirection(1);
      setCurrentStepIndex(prev => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setDirection(-1);
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleAnalyticsChoice = (analyticsConsent: boolean) => {
    setLocalSettings(prev => ({ ...prev, analyticsConsent }));
    handleNext();
  };

  const handleFinish = (analyticsConsent?: boolean) => {
    const finalSettings: Settings = {
      ...localSettings,
      hasCompletedOnboarding: true,
      ...(typeof analyticsConsent === 'boolean' ? { analyticsConsent } : {}),
    };
    onSave(finalSettings);
    onClose();
  };

  // Geolocation detection
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert(tr('locationStep.gpsError'));
      return;
    }
    setIsDetectingGps(true);
    setLocationSuccessMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsDetectingGps(false);
        const { latitude, longitude } = pos.coords;
        setLocalSettings(prev => ({
          ...prev,
          lat: parseFloat(latitude.toFixed(4)),
          lng: parseFloat(longitude.toFixed(4)),
          address: 'Current Location (GPS)',
        }));
        setLocationSuccessMsg(tr('locationStep.gpsSuccess'));
        setTimeout(() => setLocationSuccessMsg(''), 4000);
      },
      (err) => {
        setIsDetectingGps(false);
        console.error(err);
        alert(tr('locationStep.gpsError'));
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  // Address search via Nominatim
  const handleSearchLocation = async () => {
    if (!addressSearch.trim()) return;
    setIsSearchingLocation(true);
    setLocationSuccessMsg('');
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressSearch)}&limit=1`);
      const data = await response.json();
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        setLocalSettings(prev => ({
          ...prev,
          lat: parseFloat(parseFloat(lat).toFixed(4)),
          lng: parseFloat(parseFloat(lon).toFixed(4)),
          address: display_name,
        }));
        setAddressSearch('');
        setLocationSuccessMsg(`✓ ${display_name.slice(0, 35)}...`);
        setTimeout(() => setLocationSuccessMsg(''), 4000);
      } else {
        alert(tr('locationStep.notFound'));
      }
    } catch {
      alert(tr('locationStep.notFound'));
    } finally {
      setIsSearchingLocation(false);
    }
  };

  if (!show) return null;

  const renderHeroIcon = () => {
    const iconProps = { size: 30, strokeWidth: 1.6, style: { color: 'var(--accent)' } };
    switch (currentStepId) {
      case 'script': return <BookOpen {...iconProps} />;
      case 'theme': return <Palette {...iconProps} />;
      case 'location': return <MapPin {...iconProps} />;
      case 'identity': return <Compass {...iconProps} />;
      case 'monastic_details': return <GraduationCap {...iconProps} />;
      case 'calendar': return <Calendar {...iconProps} />;
      case 'ready': return <Sparkles {...iconProps} />;
      case 'analytics': return <ShieldCheck {...iconProps} />;
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[120] h-[100dvh] w-full flex flex-col bg-[var(--bg-main)] font-sans">
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 w-full overflow-y-auto scrollbar-hide"
      >
      <div className="min-h-full w-full flex flex-col">
        {/* ── FLEXIBLE CURVED HERO HEADER (Expands to fill tall/short-content screens, shrinks smoothly when content is tall) ── */}
        <motion.div
          initial={false}
          animate={heroHeight !== null ? { height: heroHeight } : undefined}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "relative w-full min-h-[116px] flex flex-col items-center justify-between overflow-x-clip transition-colors duration-500",
            heroHeight !== null ? "shrink-0" : "flex-[6_1_116px]"
          )}
          style={{
            background: localSettings.darkMode
              ? 'linear-gradient(175deg, color-mix(in srgb, var(--accent) 28%, var(--bg-main)) 0%, color-mix(in srgb, var(--accent) 10%, var(--bg-main)) 100%)'
              : 'linear-gradient(175deg, color-mix(in srgb, var(--accent) 22%, #fffaf0) 0%, color-mix(in srgb, var(--accent) 8%, var(--bg-main)) 100%)',
          }}
        >
          {/* Warm Sunlit / Moonlit Radial Aura */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: localSettings.darkMode
                ? 'radial-gradient(circle at 50% 62%, color-mix(in srgb, var(--accent) 24%, transparent) 0%, transparent 64%)'
                : 'radial-gradient(circle at 50% 62%, color-mix(in srgb, var(--accent) 20%, #fffdf7) 0%, transparent 66%)',
            }}
          />

          {/* Layered Forest Hermitage Horizon Hills */}
          <svg
            viewBox="0 0 400 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-[58%] pointer-events-none"
          >
            <motion.path
              d="M0,44 C66,18 134,18 200,44 C266,70 334,70 400,44 C466,18 534,18 600,44 C666,70 734,70 800,44 L800,130 L0,130 Z"
              fill="var(--accent)"
              opacity={localSettings.darkMode ? 0.14 : 0.1}
              animate={{ x: [0, -400] }}
              transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M0,64 C66,84 134,84 200,64 C266,44 334,44 400,64 C466,84 534,84 600,64 C666,44 734,44 800,64 L800,130 L0,130 Z"
              fill="var(--accent)"
              opacity={localSettings.darkMode ? 0.2 : 0.14}
              animate={{ x: [0, -400] }}
              transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
            />
          </svg>

          {/* Subtle Step Progress Dots */}
          <div
            className="relative z-10 flex items-center justify-center gap-1.5 pb-1 shrink-0"
            style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
          >
            {activeSteps.map((stepId, idx) => (
              <div
                key={stepId}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  idx === currentStepIndex
                    ? "w-6 bg-[var(--accent)]"
                    : idx < currentStepIndex
                    ? "w-2 bg-[var(--accent)] opacity-45"
                    : "w-2 bg-stone-400/40 dark:bg-stone-600/50"
                )}
              />
            ))}
          </div>

          {/* Centered Hero Visual */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-2 min-h-0">
            <AnimatePresence mode="wait">
              {currentStepId === 'language' ? (
                <motion.div
                  key="hero-iit"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col items-center text-center gap-1.5"
                >
                  <img
                    src="/emblem.png"
                    alt="International Institute of Theravāda"
                    className="w-16 h-16 sm:w-20 sm:h-20 max-h-[12vh] object-contain drop-shadow-sm select-none pointer-events-none"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <p
                    className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {tr('welcome.instituteName')}
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={`hero-step-${currentStepId}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24"
                >
                  {/* Soft 8-Petal Lotus Halo */}
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                      <ellipse
                        key={angle}
                        cx="50"
                        cy="22"
                        rx="9"
                        ry="18"
                        fill="var(--accent)"
                        opacity={localSettings.darkMode ? 0.18 : 0.14}
                        transform={`rotate(${angle} 50 50)`}
                      />
                    ))}
                  </svg>

                  {/* Warm Medallion */}
                  <div
                    className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-sm border backdrop-blur-xs"
                    style={{
                      backgroundColor: localSettings.darkMode ? 'rgba(28, 25, 23, 0.88)' : 'rgba(255, 255, 253, 0.92)',
                      borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)',
                    }}
                  >
                    {renderHeroIcon()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Gentle Full-Width Arch Transition (No Card-Like Rounded Corners) */}
          <svg
            viewBox="0 0 100 25"
            preserveAspectRatio="none"
            className="relative z-10 w-full h-12 sm:h-14 shrink-0 block -mb-[2px]"
          >
            <path d="M0,24 Q50,-4 100,24 L100,26 L0,26 Z" fill="var(--bg-main)" />
          </svg>
        </motion.div>

        {/* ── STEP CONTENT ── */}
        <main ref={mainRef} className="relative z-10 w-full max-w-xl mx-auto px-5 sm:px-10 pt-2 pb-4 flex-[1_0_auto] flex flex-col">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={currentStepId}
              data-step={currentStepId}
              initial={{ opacity: 0, y: direction * 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ opacity: 0, y: -direction * 8, transition: { duration: 0.16, ease: 'easeOut' } }}
              className="space-y-4 w-full"
            >
                {/* STEP: WELCOME & UI LANGUAGE ONLY (CARDS INSTEAD OF DROPDOWN) */}
                {currentStepId === 'language' && (
                  <div className="space-y-4">
                    <div className="text-center sm:text-left space-y-1">
                      <h1
                        className="font-serif text-xl sm:text-3xl font-bold tracking-tight transition-all duration-300"
                        style={{ color: 'var(--accent)' }}
                      >
                        {tr('welcome.title')}
                      </h1>
                      <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {tr('welcome.intro')}
                      </p>
                    </div>

                  {/* UI Language Selection as Compact Cards */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                      {tr('welcome.selectLanguageLabel')}
                    </label>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {UI_LANG_CARDS.map((lang) => {
                        const isSelected = localSettings.language === lang.value;
                        return (
                          <button
                            key={lang.value}
                            type="button"
                            onClick={() => {
                              setLocalSettings(prev => ({ ...prev, language: lang.value }));
                            }}
                            className={cn(
                              "px-3 py-2.5 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between gap-0.5 active:scale-[0.97] cursor-pointer",
                              isSelected
                                ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
                                : "bg-[var(--bg-card)] hover:bg-[var(--bg-card-alt)] shadow-2xs"
                            )}
                            style={{
                              borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                            }}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className="text-sm sm:text-base font-bold leading-tight"
                                style={{
                                  color: isSelected ? 'var(--accent)' : 'var(--text-primary)',
                                  fontFamily: lang.fontFamily,
                                }}
                              >
                                {lang.label}
                              </span>
                              <div
                                className={cn(
                                  "w-4 h-4 rounded-full flex items-center justify-center border transition-all shrink-0",
                                  isSelected
                                    ? "bg-[var(--accent)] border-[var(--accent)] text-white shadow-xs"
                                    : "border-stone-300 dark:border-stone-600 bg-transparent"
                                )}
                              >
                                {isSelected && <Check size={10} strokeWidth={3} />}
                              </div>
                            </div>
                            <span className="text-[10px] font-sans" style={{ color: 'var(--text-muted)' }}>
                              {lang.subLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP: DHAMMA TEXT SCRIPT (PĀLI) & BUDDHIST VERSE PREVIEW */}
              {currentStepId === 'script' && (
                <div className="space-y-4">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('scriptStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('scriptStep.intro')}
                    </p>
                  </div>

                  {/* All 18 Pāli Scripts Dropdown */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                      {tr('scriptStep.allScriptsLabel')}
                    </label>
                    <LabeledSelect
                      value={localSettings.paliScript}
                      onChange={(val) => {
                        setLocalSettings(prev => ({ ...prev, paliScript: val as PaliScript }));
                      }}
                      options={PALI_SCRIPTS.map(s => ({
                        value: s.value,
                        label: `${s.label} (${s.value})`,
                        lang: s.lang,
                        fontClass: s.fontClass,
                        fontFamily: s.fontFamily,
                      }))}
                      selectClassName="text-sm px-3.5 py-2.5"
                      showChevron
                    />
                  </div>

                  {/* DHAMMA TEXT VERSE (DHAMMAPADA 183) */}
                  <div className="p-4 rounded-2xl bg-[var(--bg-card)] border shadow-xs space-y-2.5 text-center" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="text-sm sm:text-base font-serif font-bold leading-relaxed" style={{ color: 'var(--accent)' }}>
                      <PaliText
                        text="Sabbapāpassa akaraṇaṃ, kusalassa upasampadā; Sacittapariyodapanaṃ, etaṃ buddhāna sāsanaṃ."
                        script={localSettings.paliScript}
                        className="block"
                      />
                    </div>

                    <div className="text-[10px] font-serif uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                      {tr('scriptStep.verseSource')}
                    </div>

                    <p className="text-xs italic leading-snug pt-2 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                      "{tr('scriptStep.verseTranslation')}"
                    </p>
                  </div>
                </div>
              )}

              {/* STEP: COLOR THEMES & APPEARANCE */}
              {currentStepId === 'theme' && (
                <div className="space-y-3.5">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('themeStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('themeStep.intro')}
                    </p>
                  </div>

                  {/* Dark / Light Mode Switch */}
                  <div className="p-3 rounded-2xl border bg-[var(--bg-card-alt)] flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {tr('themeStep.appearanceLabel')}
                      </div>
                      <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {localSettings.darkMode ? tr('themeStep.darkModeDesc') : tr('themeStep.lightModeDesc')}
                      </p>
                    </div>

                    <div className="flex p-1 rounded-xl bg-[var(--bg-card)] border shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalSettings(prev => ({ ...prev, darkMode: false }));
                          applyThemeLive(localSettings.themeColor, false);
                        }}
                        className={cn(
                          "flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                          !localSettings.darkMode
                            ? "bg-[var(--accent)] text-white shadow-sm"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <Sun size={13} />
                        <span>{tr('themeStep.lightBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalSettings(prev => ({ ...prev, darkMode: true }));
                          applyThemeLive(localSettings.themeColor, true);
                        }}
                        className={cn(
                          "flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                          localSettings.darkMode
                            ? "bg-[var(--accent)] text-white shadow-sm"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <Moon size={13} />
                        <span>{tr('themeStep.darkBtn')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Theme Colors Palette */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                      {tr('themeStep.selectThemeLabel')}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {THEME_OPTIONS.map((theme) => {
                        const isSelected = localSettings.themeColor === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              setLocalSettings(prev => ({ ...prev, themeColor: theme.id }));
                              applyThemeLive(theme.id, localSettings.darkMode);
                            }}
                            className={cn(
                              "p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer",
                              isSelected
                                ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]"
                                : "bg-[var(--bg-card-alt)] hover:bg-[var(--bg-card)]"
                            )}
                            style={{ borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)' }}
                          >
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 shadow-sm"
                              style={{ backgroundColor: localSettings.darkMode ? theme.darkHex : theme.lightHex }}
                            >
                              {isSelected && <Check size={14} className="text-white" />}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                                {tr(`themeStep.themes.${theme.id}.name`) || theme.name}
                              </div>
                              <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                                {theme.pali}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP: LOCATION FOR CALENDAR */}
              {currentStepId === 'location' && (
                <div className="space-y-3">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('locationStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('locationStep.intro')}
                    </p>
                  </div>

                  {/* GPS Detection Button */}
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={isDetectingGps}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 text-white shadow-md active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {isDetectingGps ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>{tr('locationStep.detectingGps')}</span>
                      </>
                    ) : (
                      <>
                        <Compass size={15} />
                        <span>{tr('locationStep.detectGpsBtn')}</span>
                      </>
                    )}
                  </button>

                  {locationSuccessMsg && (
                    <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium text-center animate-fadeIn">
                      {locationSuccessMsg}
                    </div>
                  )}

                  {/* Search City / Monastery */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                      {tr('locationStep.searchLabel')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={addressSearch}
                          onChange={(e) => setAddressSearch(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSearchLocation()}
                          placeholder={tr('locationStep.searchPlaceholder')}
                          className="w-full pl-8 pr-3 py-2 rounded-xl border text-xs outline-none focus:ring-2 focus:ring-[var(--accent)]"
                          style={{
                            backgroundColor: 'var(--bg-card-alt)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />
                        <Search size={13} className="absolute left-2.5 top-2.5 text-stone-400" />
                      </div>
                      <button
                        type="button"
                        onClick={handleSearchLocation}
                        disabled={isSearchingLocation}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                        style={{
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }}
                      >
                        {isSearchingLocation ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            <span>{tr('locationStep.searchingBtn')}</span>
                          </>
                        ) : (
                          <span>{tr('locationStep.searchBtn')}</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Selected Location */}
                  {localSettings.address && (
                    <div className="p-3 rounded-2xl border bg-[var(--bg-card-alt)] flex items-center gap-2 text-xs font-medium min-w-0" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}>
                      <MapPin size={14} className="text-[var(--accent)] shrink-0" />
                      <span className="truncate">{localSettings.address}</span>
                    </div>
                  )}
                </div>
              )}

              {/* STEP: PRACTICE IDENTITY (MONASTIC FIRST, THEN LAY PRACTITIONER) */}
              {currentStepId === 'identity' && (
                <div className="space-y-3">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('practiceStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('practiceStep.intro')}
                    </p>
                  </div>

                  {/* Main Role Selection: Monastic (Bhikkhu) First, Lay Second */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Monastic (Bhikkhu) Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setLocalSettings(prev => ({
                          ...prev,
                          userRole: 'monk',
                          isIITStudent: prev.userRole === 'monk' ? (prev.isIITStudent ?? true) : true,
                          solarNoonBell: true,
                          dawnBell: true,
                        }));
                      }}
                      className={cn(
                        "p-3 rounded-2xl border text-left transition-all relative space-y-1.5 cursor-pointer",
                        localSettings.userRole === 'monk'
                          ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]"
                          : "bg-[var(--bg-card-alt)] hover:bg-[var(--bg-card)]"
                      )}
                      style={{ borderColor: localSettings.userRole === 'monk' ? 'var(--accent)' : 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-card)] shadow-sm text-base shrink-0">
                            🪷
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                              {tr('practiceStep.monk.title')}
                            </div>
                            <div className="text-[10px] font-serif italic" style={{ color: 'var(--accent)' }}>
                              {tr('practiceStep.monk.pali')}
                            </div>
                          </div>
                        </div>
                        <div
                          className={cn(
                            "w-4 h-4 rounded-full flex items-center justify-center border shrink-0",
                            localSettings.userRole === 'monk'
                              ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                              : "border-stone-300 dark:border-stone-600"
                          )}
                        >
                          {localSettings.userRole === 'monk' && <Check size={10} strokeWidth={3} />}
                        </div>
                      </div>
                      <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                        {tr('practiceStep.monk.desc')}
                      </p>
                    </button>

                    {/* Lay Person Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setLocalSettings(prev => ({
                          ...prev,
                          userRole: 'lay',
                          isIITStudent: false,
                        }));
                      }}
                      className={cn(
                        "p-3 rounded-2xl border text-left transition-all relative space-y-1.5 cursor-pointer",
                        localSettings.userRole !== 'monk'
                          ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]"
                          : "bg-[var(--bg-card-alt)] hover:bg-[var(--bg-card)]"
                      )}
                      style={{ borderColor: localSettings.userRole !== 'monk' ? 'var(--accent)' : 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-card)] shadow-sm text-base shrink-0">
                            👤
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                              {tr('practiceStep.lay.title')}
                            </div>
                            <div className="text-[10px] font-serif italic" style={{ color: 'var(--accent)' }}>
                              {tr('practiceStep.lay.pali')}
                            </div>
                          </div>
                        </div>
                        <div
                          className={cn(
                            "w-4 h-4 rounded-full flex items-center justify-center border shrink-0",
                            localSettings.userRole !== 'monk'
                              ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                              : "border-stone-300 dark:border-stone-600"
                          )}
                        >
                          {localSettings.userRole !== 'monk' && <Check size={10} strokeWidth={3} />}
                        </div>
                      </div>
                      <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                        {tr('practiceStep.lay.desc')}
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* CONDITIONAL STEP: MONASTIC / IIT STUDENT DETAILS (ONLY IF BHIKKHU SELECTED) */}
              {currentStepId === 'monastic_details' && (
                <div className="space-y-3.5">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('practiceStep.iitStudentQuestion.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('practiceStep.iitStudentQuestion.desc')}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLocalSettings(prev => ({ ...prev, isIITStudent: true }))}
                      className={cn(
                        "p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer",
                        localSettings.isIITStudent !== false
                          ? "bg-[var(--accent)] text-white shadow-sm border-[var(--accent)]"
                          : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-card-alt)]"
                      )}
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-bold">{tr('practiceStep.iitStudentQuestion.yesTitle')}</div>
                        <div className={cn("text-[11px] mt-0.5", localSettings.isIITStudent !== false ? "text-white/85" : "text-[var(--text-muted)]")}>
                          {tr('practiceStep.iitStudentQuestion.yesDesc')}
                        </div>
                      </div>
                      {localSettings.isIITStudent !== false && <Check size={16} className="shrink-0" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLocalSettings(prev => ({ ...prev, isIITStudent: false }))}
                      className={cn(
                        "p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer",
                        localSettings.isIITStudent === false
                          ? "bg-[var(--accent)] text-white shadow-sm border-[var(--accent)]"
                          : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-card-alt)]"
                      )}
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-bold">{tr('practiceStep.iitStudentQuestion.noTitle')}</div>
                        <div className={cn("text-[11px] mt-0.5", localSettings.isIITStudent === false ? "text-white/85" : "text-[var(--text-muted)]")}>
                          {tr('practiceStep.iitStudentQuestion.noDesc')}
                        </div>
                      </div>
                      {localSettings.isIITStudent === false && <Check size={16} className="shrink-0" />}
                    </button>
                  </div>

                  {/* Monastic Audio Bell Helper */}
                  <div className="p-3 rounded-2xl border bg-[var(--bg-card-alt)] flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                        <Bell size={14} className="text-[var(--accent)] shrink-0" />
                        <span className="truncate">{tr('practiceStep.audioAlerts.title')}</span>
                      </div>
                      <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                        {tr('practiceStep.audioAlerts.desc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const toggled = !localSettings.solarNoonBell;
                        setLocalSettings(prev => ({
                          ...prev,
                          solarNoonBell: toggled,
                          dawnBell: toggled,
                        }));
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0",
                        localSettings.solarNoonBell
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--bg-card)] border text-[var(--text-muted)]"
                      )}
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      {localSettings.solarNoonBell ? tr('practiceStep.audioAlerts.enabled') : tr('practiceStep.audioAlerts.disabled')}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP: CALENDAR STYLE */}
              {currentStepId === 'calendar' && (
                <div className="space-y-3">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('calendarStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('calendarStep.intro')}
                    </p>
                  </div>

                  {/* Calendar Styles Grid (4 Compact Buttons) */}
                  <div className="grid grid-cols-2 gap-2">
                    {CALENDAR_STYLES.map((style) => {
                      const isSelected = localSettings.calendarType === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setLocalSettings(prev => ({ ...prev, calendarType: style.id }))}
                          className={cn(
                            "p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1 cursor-pointer active:scale-[0.98]",
                            isSelected
                              ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
                              : "bg-[var(--bg-card)] hover:bg-[var(--bg-card-alt)] shadow-2xs"
                          )}
                          style={{ borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)' }}
                        >
                          <div className="flex items-start justify-between gap-1.5 w-full">
                            <span className="text-xs font-bold leading-snug" style={{ color: isSelected ? 'var(--accent)' : 'var(--text-primary)' }}>
                              {tr(`calendarStep.styles.${style.id}.name`) || style.name}
                            </span>
                            <div
                              className={cn(
                                "w-4 h-4 rounded-full flex items-center justify-center border shrink-0 mt-0.5",
                                isSelected
                                  ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                                  : "border-stone-300 dark:border-stone-600"
                              )}
                            >
                              {isSelected && <Check size={10} strokeWidth={3} />}
                            </div>
                          </div>
                          <span className="text-[10px] truncate w-full" style={{ color: 'var(--text-muted)' }}>
                            {tr(`calendarStep.styles.${style.id}.origin`) || style.origin}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Tradition Sample Card (No "Preview" label) */}
                  <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border shadow-xs flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {tr(`calendarStep.styles.${localSettings.calendarType}.sample`) || CALENDAR_STYLES.find(s => s.id === localSettings.calendarType)?.sampleName}
                      </div>
                      <div className="text-[11px] font-serif italic truncate" style={{ color: 'var(--accent)' }}>
                        {tr(`calendarStep.styles.${localSettings.calendarType}.samplePali`) || CALENDAR_STYLES.find(s => s.id === localSettings.calendarType)?.samplePali}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                        2569 B.E.
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {tr('calendarStep.eraLabel')}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP: SETUP SUMMARY & CELEBRATION */}
              {currentStepId === 'ready' && (
                <div className="space-y-4 text-center">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('readyStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('readyStep.intro')}
                    </p>
                  </div>

                  {/* Summary Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-left">
                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.language')}
                      </div>
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {UI_LANG_CARDS.find(l => l.value === localSettings.language)?.label || 'English'}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.paliScript')}
                      </div>
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {PALI_SCRIPTS.find(s => s.value === localSettings.paliScript)?.label || 'Roman'}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.theme')}
                      </div>
                      <div className="text-xs font-bold capitalize truncate" style={{ color: 'var(--text-primary)' }}>
                        {tr(`themeStep.themes.${localSettings.themeColor}.name`) || localSettings.themeColor} ({localSettings.darkMode ? tr('readyStep.modes.dark') : tr('readyStep.modes.light')})
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.location')}
                      </div>
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {localSettings.address || `${localSettings.lat}°, ${localSettings.lng}°`}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.practicePath')}
                      </div>
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {localSettings.userRole === 'monk'
                          ? localSettings.isIITStudent !== false
                            ? tr('readyStep.roles.monkIIT')
                            : tr('readyStep.roles.monkGeneral')
                          : tr('readyStep.roles.lay')}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl border bg-[var(--bg-card-alt)] space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {tr('readyStep.labels.calendar')}
                      </div>
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {tr(`calendarStep.styles.${localSettings.calendarType}.name`) || CALENDAR_STYLES.find(c => c.id === localSettings.calendarType)?.name || 'Sri Lankan'}
                      </div>
                    </div>
                  </div>

                  {/* Dhamma Encouragement Blessing */}
                  <div className="p-3 rounded-xl bg-[var(--bg-card-alt)] border space-y-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="font-serif text-sm font-bold italic" style={{ color: 'var(--accent)' }}>
                      <PaliText
                        text="Buddhasāsanaṃ ciraṃ tiṭṭhatu"
                        script={localSettings.paliScript}
                      />
                    </div>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('readyStep.blessingMeaning')}
                    </p>
                  </div>
                </div>
              )}

              {/* STEP: ANONYMOUS ANALYTICS CONSENT */}
              {currentStepId === 'analytics' && (
                <div className="space-y-4">
                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {tr('analyticsStep.title')}
                    </h2>
                    <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {tr('analyticsStep.intro')}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl border bg-[var(--bg-card-alt)] space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    {[
                      tr('analyticsStep.point1'),
                      tr('analyticsStep.point2'),
                      tr('analyticsStep.point3'),
                    ].map((point, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                        >
                          <Check size={12} strokeWidth={3} />
                        </div>
                        <span className="text-xs leading-snug" style={{ color: 'var(--text-primary)' }}>
                          {point}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      </div>

      {/* ── FIXED BOTTOM ACTION BUTTONS (No animation, higher z-index) ── */}
      <div className="relative z-20 shrink-0 w-full bg-[var(--bg-main)]">
        <div
          className="w-full max-w-xl mx-auto px-5 sm:px-10 pt-2 flex flex-col items-center gap-1.5"
          style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {currentStepId === 'analytics' ? (
            <>
              <button
                type="button"
                onClick={() => handleAnalyticsChoice(true)}
                className="w-full py-3.5 rounded-full text-sm sm:text-base font-bold flex items-center justify-center gap-2 text-white shadow-xl active:scale-[0.98] transition-all cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  boxShadow: '0 10px 30px var(--accent-ring)'
                }}
              >
                <span>{tr('analyticsStep.allowBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleAnalyticsChoice(false)}
                className="w-full py-3.5 rounded-full text-sm sm:text-base font-bold border flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {tr('analyticsStep.declineBtn')}
              </button>
            </>
          ) : currentStepIndex < activeSteps.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-3.5 rounded-full text-sm sm:text-base font-bold flex items-center justify-center gap-2 text-white shadow-lg active:scale-[0.98] transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 8px 24px var(--accent-ring)'
              }}
            >
              <span>{tr('continueBtn')}</span>
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish()}
              className="w-full py-3.5 rounded-full text-sm sm:text-base font-bold flex items-center justify-center gap-2 text-white shadow-xl active:scale-[0.98] transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 10px 30px var(--accent-ring)'
              }}
            >
              <span>{tr('enterSatiBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleBack}
            disabled={currentStepIndex === 0}
            aria-hidden={currentStepIndex === 0}
            tabIndex={currentStepIndex === 0 ? -1 : 0}
            className={cn(
              "text-xs font-bold py-1 px-4 rounded-full transition-colors",
              currentStepIndex === 0
                ? "invisible pointer-events-none"
                : "hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            )}
            style={{ color: 'var(--text-muted)' }}
          >
            {tr('backBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
