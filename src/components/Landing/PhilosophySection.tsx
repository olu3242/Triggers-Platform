import { TriggerProgressBar } from './TriggerProgressBar';

export function PhilosophySection() {
  return (
    <section className="py-[120px] px-6 lg:px-12 bg-ink relative overflow-hidden">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center mb-[100px]">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-6 flex items-center gap-3">
              <span className="block w-8 h-px bg-fire"></span>
              Platform Philosophy
            </p>
            <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8 text-bone" style={{ fontSize: 'clamp(48px, 6vw, 72px)' }}>
              A Place Where<br />Ideas Gain<br />Momentum
            </h2>
            <div className="space-y-6">
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Great ideas often disappear because there is no structured environment where they can be seen, evaluated, and supported.
              </p>
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Triggers creates a space where ideas can gain traction through community engagement and transparent participation.
              </p>
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                When ideas reach meaningful levels of support, the platform activates recognition through a <span className="text-fire font-medium">Trigger</span>.
              </p>
            </div>
          </div>

          <div className="p-8 border border-[rgba(245,240,232,0.08)] bg-[rgba(10,10,10,0.5)]">
            <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist mb-6">
              Example: Idea Progress
            </p>
            <TriggerProgressBar votes={75} showLabels={true} />
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          <div className="p-8 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all group">
            <div className="mb-6">
              <div className="w-12 h-12 flex items-center justify-center bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <span className="text-2xl">💡</span>
              </div>
            </div>
            <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 tracking-wide">
              Ideas Should<br />Move
            </h3>
            <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.55)' }}>
              Ideas should not remain buried in conversations or scattered across platforms.
            </p>
          </div>

          <div className="p-8 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all group">
            <div className="mb-6">
              <div className="w-12 h-12 flex items-center justify-center bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <span className="text-2xl">📊</span>
              </div>
            </div>
            <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 tracking-wide">
              Momentum for<br />Ideas
            </h3>
            <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.55)' }}>
              Triggers provides a structured environment where ideas can gain visibility through community engagement.
            </p>
          </div>

          <div className="p-8 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all group">
            <div className="mb-6">
              <div className="w-12 h-12 flex items-center justify-center bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <span className="text-2xl">⚡</span>
              </div>
            </div>
            <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 tracking-wide">
              When Ideas<br />Trigger
            </h3>
            <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.55)' }}>
              Ideas that reach meaningful traction activate a Trigger, signaling community recognition.
            </p>
          </div>

          <div className="p-8 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all group">
            <div className="mb-6">
              <div className="w-12 h-12 flex items-center justify-center bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <span className="text-2xl">🚀</span>
              </div>
            </div>
            <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 tracking-wide">
              Where Ideas<br />Activate
            </h3>
            <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.55)' }}>
              Triggers is where ideas move from simple thoughts into moments of recognition and momentum.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
