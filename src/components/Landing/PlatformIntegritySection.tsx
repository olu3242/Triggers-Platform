import { Shield, Check } from 'lucide-react';

export function PlatformIntegritySection() {
  const safeguards = [
    'CAPTCHA verification to prevent spam',
    'Transparent voting systems',
    'Structured participation controls',
    'Clear threshold requirements',
    'Public activity tracking',
    'Community reporting mechanisms',
  ];

  return (
    <section className="py-[120px] px-6 lg:px-12 bg-[#1A1A1A]">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-6 flex items-center gap-3">
              <span className="block w-8 h-px bg-fire"></span>
              Platform Integrity
            </p>
            <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8 text-bone" style={{ fontSize: 'clamp(48px, 6vw, 72px)' }}>
              Built for Fair<br />Participation
            </h2>
            <p className="text-lg leading-[1.8] mb-8" style={{ color: 'rgba(245,240,232,0.65)' }}>
              To maintain credibility and trust, Triggers includes safeguards that protect the integrity of community engagement.
            </p>
            <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.55)' }}>
              These safeguards ensure ideas gain recognition through genuine community support, not manipulation or gaming.
            </p>
          </div>

          <div className="p-10 border-2 border-fire bg-[rgba(255,59,31,0.04)]">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 flex items-center justify-center bg-fire">
                <Shield className="w-7 h-7 text-white" strokeWidth={2} />
              </div>
              <h3 className="font-barlow-condensed font-bold text-2xl uppercase tracking-wide text-fire">
                Our Safeguards
              </h3>
            </div>

            <div className="space-y-4">
              {safeguards.map((safeguard, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                  <span className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.75)' }}>
                    {safeguard}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-8" style={{ borderTop: '1px solid rgba(255,59,31,0.15)' }}>
              <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-3">
                Commitment to Trust
              </p>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.7)' }}>
                Every trigger activation must represent real community support. We continuously monitor and improve our systems to maintain platform integrity.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
