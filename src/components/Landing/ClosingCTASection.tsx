interface ClosingCTASectionProps {
  onGetStarted: () => void;
}

export function ClosingCTASection({ onGetStarted }: ClosingCTASectionProps) {
  return (
    <section className="py-[120px] px-6 lg:px-12 bg-fire relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-barlow-condensed font-black text-white opacity-[0.06] pointer-events-none select-none leading-none tracking-[-0.02em]" style={{ fontSize: 'clamp(100px, 18vw, 260px)' }}>
        MOVE
      </div>

      <div className="relative z-[2] max-w-5xl mx-auto text-center">
        <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-white mb-8" style={{ fontSize: 'clamp(56px, 8vw, 96px)' }}>
          Where Ideas<br />Gain Momentum
        </h2>
        <p className="text-xl leading-[1.65] max-w-[680px] mx-auto mb-12" style={{ color: 'rgba(255,255,255,0.85)' }}>
          Triggers exists to provide a structured environment where ideas can be shared, supported, and recognized when they resonate with people.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onGetStarted}
            className="inline-block bg-white text-ink font-mono text-[11px] tracking-[0.1em] uppercase px-10 py-5 hover:bg-bone transition-all transform hover:-translate-y-1"
          >
            Start Building Ideas
          </button>
          <a
            href="/about"
            className="inline-block border-2 border-white text-white font-mono text-[11px] tracking-[0.1em] uppercase px-10 py-5 hover:bg-white hover:text-ink transition-all"
          >
            Learn More
          </a>
        </div>
      </div>
    </section>
  );
}
