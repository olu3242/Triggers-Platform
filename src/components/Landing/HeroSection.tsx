import { Zap } from 'lucide-react';

interface HeroSectionProps {
  onGetStarted: () => void;
}

export function HeroSection({ onGetStarted }: HeroSectionProps) {
  return (
    <section className="min-h-screen flex flex-col justify-center px-6 lg:px-12 pt-[100px] pb-20 relative overflow-hidden">
      <div className="absolute top-1/2 left-[-0.02em] transform -translate-y-1/2 font-barlow-condensed font-black text-transparent pointer-events-none select-none leading-[0.85] tracking-[-0.01em] whitespace-nowrap z-0" style={{ fontSize: 'clamp(200px, 30vw, 420px)', WebkitTextStroke: '1px rgba(255,59,31,0.06)' }}>
        IDEAS
      </div>

      <div className="relative z-[2] max-w-[1200px]">
        <div className="mb-8">
          <img src="/image.png" alt="TRIGGERS" className="h-14" />
        </div>

        <h1 className="font-barlow-condensed font-black uppercase leading-[0.88] tracking-[-0.01em] mb-10" style={{ fontSize: 'clamp(72px, 12vw, 160px)' }}>
          <span className="text-fire">Ideas</span><br />
          <span className="text-bone">Should</span><br />
          <span className="text-transparent" style={{ WebkitTextStroke: '2px #F5F0E8' }}>Move.</span>
        </h1>

        <p className="text-[clamp(18px,2.5vw,24px)] font-light leading-[1.55] max-w-[640px] mb-12" style={{ color: 'rgba(245,240,232,0.7)' }}>
          Triggers is a platform where ideas gain momentum through community support.
          When ideas reach meaningful traction, the system activates recognition.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={onGetStarted}
            className="font-mono text-[11px] tracking-[0.1em] uppercase bg-fire text-white px-10 py-5 hover:bg-ember transition-all transform hover:-translate-y-1"
          >
            Start Building
          </button>
          <a
            href="/about"
            className="font-mono text-[11px] tracking-[0.1em] uppercase border-2 border-bone text-bone px-10 py-5 hover:bg-bone hover:text-ink transition-all text-center"
          >
            Explore Ideas
          </a>
        </div>
      </div>

      <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-px h-12 bg-gradient-to-b from-fire to-transparent"></div>
      </div>
    </section>
  );
}
