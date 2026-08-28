import { Lightbulb, Users, Zap } from 'lucide-react';

export function HowItWorksSection() {
  return (
    <section className="py-[120px] px-6 lg:px-12 bg-[#1A1A1A]">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-16">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4">
            How It Works
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-bone" style={{ fontSize: 'clamp(48px, 6vw, 72px)' }}>
            Three Steps to<br />Recognition
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="relative group">
            <div className="absolute -top-4 -left-4 font-barlow-condensed font-black text-[120px] leading-none opacity-[0.03] pointer-events-none select-none">
              01
            </div>

            <div className="relative p-10 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all bg-ink">
              <div className="w-16 h-16 flex items-center justify-center mb-8 bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <Lightbulb className="w-8 h-8 text-fire" strokeWidth={1.5} />
              </div>

              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-4 tracking-wide">
                Submit Ideas
              </h3>

              <p className="text-base leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                Share ideas that address problems or introduce new possibilities. Each idea becomes visible for community engagement.
              </p>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -top-4 -left-4 font-barlow-condensed font-black text-[120px] leading-none opacity-[0.03] pointer-events-none select-none">
              02
            </div>

            <div className="relative p-10 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all bg-ink">
              <div className="w-16 h-16 flex items-center justify-center mb-8 bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <Users className="w-8 h-8 text-fire" strokeWidth={1.5} />
              </div>

              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-4 tracking-wide">
                Gain Community<br />Support
              </h3>

              <p className="text-base leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                Users participate by supporting ideas they believe in, helping identify which ideas gain traction.
              </p>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -top-4 -left-4 font-barlow-condensed font-black text-[120px] leading-none opacity-[0.03] pointer-events-none select-none">
              03
            </div>

            <div className="relative p-10 border border-[rgba(245,240,232,0.06)] hover:border-fire transition-all bg-ink">
              <div className="w-16 h-16 flex items-center justify-center mb-8 bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                <Zap className="w-8 h-8 text-fire fill-fire" strokeWidth={1.5} />
              </div>

              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-4 tracking-wide">
                Trigger<br />Recognition
              </h3>

              <p className="text-base leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                When an idea reaches the required level of engagement, the platform activates a Trigger, highlighting the idea's momentum.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
