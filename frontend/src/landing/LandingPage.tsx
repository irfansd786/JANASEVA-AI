import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { switchAppLanguage } from '@/i18n';
import type { SupportedLanguageCode } from '@/types';
import { LANDING_COPY } from './landingTranslations';
import { LandingNavbar } from './LandingNavbar';
import { HeroSection } from './HeroSection';
import { DistrictShowcaseSection } from './DistrictShowcaseSection';
import { IntroSection, ProblemSection } from './ProblemAndIntroSections';
import { FeaturesSection, LifecycleSection } from './FeaturesAndLifecycleSections';
import { CommunityIntelligenceSection } from './CommunityIntelligenceSection';
import { AccessibilitySection, PortalsSection } from './PortalsAndAccessibilitySections';
import { FinalCtaSection, ImpactSection, LandingFooter } from './ImpactCtaFooter';

const SECTION_IDS = ['home', 'about', 'features', 'how-it-works', 'portals'];

export function LandingPage() {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const activeRole = useAppStore((s) => s.activeSessionRole);
  const currentUser = useAppStore((s) => s.getCurrentUser());

  const [activeSection, setActiveSection] = useState('home');
  const copy = LANDING_COPY[language] ?? LANDING_COPY.en;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleSelectLanguage = useCallback(
    async (code: SupportedLanguageCode) => {
      await switchAppLanguage(code);
      setLanguage(code, true);
    },
    [setLanguage],
  );

  const handleNavigateSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveSection(id);
  }, []);

  const handleReportClick = useCallback(() => {
    if (currentUser && activeRole === 'citizen') {
      navigate('/citizen/report/text');
    } else {
      navigate('/login');
    }
  }, [currentUser, activeRole, navigate]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip bg-white text-[#111827]">
        <LandingNavbar
          copy={copy.nav}
          activeSection={activeSection}
          language={language}
          onSelectLanguage={(code) => void handleSelectLanguage(code)}
          onNavigateSection={handleNavigateSection}
        />

        <main>
          <HeroSection
            copy={copy.hero}
            onReportClick={handleReportClick}
            onHowItWorksClick={() => handleNavigateSection('how-it-works')}
          />

          <DistrictShowcaseSection language={language} />

          <ProblemSection copy={copy.problem} />

          <IntroSection copy={copy.intro} />

          <FeaturesSection copy={copy.features} />

          <LifecycleSection copy={copy.lifecycle} />

          <CommunityIntelligenceSection copy={copy.community} />

          <PortalsSection copy={copy.portals} />

          <AccessibilitySection
            copy={copy.accessibility}
            language={language}
            onSelectLanguage={(code) => void handleSelectLanguage(code)}
          />

          <ImpactSection copy={copy.impact} />

          <FinalCtaSection
            copy={copy.cta}
            onReportClick={handleReportClick}
            onExploreClick={() => handleNavigateSection('portals')}
          />
        </main>

        <LandingFooter
          copy={copy.footer}
          language={language}
          onSelectLanguage={(code) => void handleSelectLanguage(code)}
          onNavigateSection={handleNavigateSection}
        />
      </div>
    </MotionConfig>
  );
}
