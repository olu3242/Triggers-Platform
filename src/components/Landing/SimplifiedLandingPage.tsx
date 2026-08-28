import { useState } from 'react';
import { Zap, Menu, X } from 'lucide-react';
import { HeroSection } from './HeroSection';
import { PhilosophySection } from './PhilosophySection';
import { HowItWorksSection } from './HowItWorksSection';
import { TriggerMomentSection } from './TriggerMomentSection';
import { PlatformIntegritySection } from './PlatformIntegritySection';
import { ClosingCTASection } from './ClosingCTASection';

interface SimplifiedLandingPageProps {
  onGetStarted: () => void;
}

export function SimplifiedLandingPage({ onGetStarted }: SimplifiedLandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      setMobileMenuOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink relative">
      <div className="fixed inset-0 pointer-events-none z-[1000] opacity-[0.035]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        backgroundSize: '200px 200px'
      }}></div>

      <nav className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-6 md:px-12 py-5 border-b" style={{ borderColor: 'rgba(255,59,31,0.15)', background: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <img src="/image.png" alt="TRIGGERS" className="h-12 md:h-14" />
        </div>
        <ul className="hidden md:flex gap-9 items-center list-none">
          <li><button onClick={() => scrollToSection('philosophy')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">Philosophy</button></li>
          <li><button onClick={() => scrollToSection('how-it-works')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">How It Works</button></li>
          <li><button onClick={() => scrollToSection('trigger-moment')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">Recognition</button></li>
          <li><a href="/about" className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors">About</a></li>
        </ul>
        <div className="flex items-center gap-4">
          <button onClick={onGetStarted} className="hidden md:block font-mono text-[11px] tracking-[0.1em] uppercase bg-fire text-white px-[22px] py-[10px] hover:bg-ember transition-all transform hover:-translate-y-px">
            Get Started
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white p-2">
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[99] bg-ink pt-[80px]">
          <div className="flex flex-col px-6 py-8">
            <button onClick={() => scrollToSection('philosophy')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>Philosophy</button>
            <button onClick={() => scrollToSection('how-it-works')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>How It Works</button>
            <button onClick={() => scrollToSection('trigger-moment')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>Recognition</button>
            <a href="/about" className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>About</a>
            <button onClick={() => { onGetStarted(); setMobileMenuOpen(false); }} className="font-mono text-sm tracking-[0.1em] uppercase bg-fire text-white px-8 py-4 hover:bg-ember transition-all mt-6">
              Get Started
            </button>
          </div>
        </div>
      )}

      <HeroSection onGetStarted={onGetStarted} />

      <div className="bg-fire py-3.5 overflow-hidden whitespace-nowrap">
        <div className="inline-flex animate-marquee">
          {[...Array(10)].map((_, i) => (
            <span key={i} className="font-barlow-condensed font-bold text-sm tracking-[0.14em] uppercase text-white px-8">
              {i % 5 === 0 && 'Where Ideas Gain Momentum'}
              {i % 5 === 1 && 'Community Recognition'}
              {i % 5 === 2 && 'Transparent Participation'}
              {i % 5 === 3 && 'Ideas Should Move'}
              {i % 5 === 4 && 'Built for Fair Engagement'}
              <span className="px-2" style={{ color: 'rgba(255,255,255,0.4)' }}>◆</span>
            </span>
          ))}
        </div>
      </div>

      <div id="philosophy">
        <PhilosophySection />
      </div>

      <div id="how-it-works">
        <HowItWorksSection />
      </div>

      <div id="trigger-moment">
        <TriggerMomentSection />
      </div>

      <PlatformIntegritySection />

      <ClosingCTASection onGetStarted={onGetStarted} />

      <footer className="bg-ink px-6 lg:px-12 py-16" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
        <div className="max-w-[1200px] mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <div className="mb-6">
                <img src="/image.png" alt="TRIGGERS" className="h-10" />
              </div>
              <p className="text-xs leading-[1.7]" style={{ color: 'rgba(245,240,232,0.45)' }}>
                Where ideas gain momentum through community support and structured recognition.
              </p>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Platform</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><button onClick={() => scrollToSection('philosophy')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Philosophy</button></li>
                <li><button onClick={() => scrollToSection('how-it-works')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">How It Works</button></li>
                <li><button onClick={() => scrollToSection('trigger-moment')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Recognition</button></li>
                <li><a href="/about" className="text-[13px] text-mist hover:text-bone transition-colors">About</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Resources</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><a href="/faq" className="text-[13px] text-mist hover:text-bone transition-colors">FAQ</a></li>
                <li><a href="/api" className="text-[13px] text-mist hover:text-bone transition-colors">Documentation</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Legal</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><a href="/terms" className="text-[13px] text-mist hover:text-bone transition-colors">Terms of Service</a></li>
                <li><a href="/community-guidelines" className="text-[13px] text-mist hover:text-bone transition-colors">Community Guidelines</a></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
              © 2025 Triggers Platform. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
                Where ideas gain momentum
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
