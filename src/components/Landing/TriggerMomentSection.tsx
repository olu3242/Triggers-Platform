import { TriggerProgressBar } from './TriggerProgressBar';

export function TriggerMomentSection() {
  return (
    <section className="py-[120px] px-6 lg:px-12 bg-ink">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-16">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4">
            The Trigger Moment
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-bone mb-8" style={{ fontSize: 'clamp(48px, 6vw, 72px)' }}>
            When Momentum<br />Becomes Recognition
          </h2>
          <p className="text-lg leading-[1.75] max-w-[700px] mx-auto" style={{ color: 'rgba(245,240,232,0.6)' }}>
            Some ideas go further than others. When an idea receives exceptional support, the platform activates recognition.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          <div className="p-10 border-2 border-[rgba(245,240,232,0.08)] bg-[rgba(10,10,10,0.5)]">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-fire flex items-center justify-center">
                  <span className="text-white font-barlow-condensed font-black text-lg">1</span>
                </div>
                <h3 className="font-barlow-condensed font-bold text-2xl uppercase tracking-wide">
                  Single Trigger
                </h3>
              </div>
              <p className="text-sm leading-[1.7] mb-6" style={{ color: 'rgba(245,240,232,0.6)' }}>
                First threshold of recognition. When an idea crosses 100 votes with strong engagement, it activates a Single Trigger.
              </p>
            </div>

            <TriggerProgressBar votes={120} singleTriggerThreshold={100} doubleTriggerThreshold={500} />

            <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
              <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-3">
                What Happens
              </p>
              <ul className="space-y-2">
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.6)' }}>Idea gains platform visibility</span>
                </li>
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.6)' }}>Community recognizes momentum</span>
                </li>
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.6)' }}>Activation signal issued</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="p-10 border-2 border-fire bg-[rgba(255,59,31,0.04)]">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-fire flex items-center justify-center">
                  <span className="text-white font-barlow-condensed font-black text-lg">2</span>
                </div>
                <h3 className="font-barlow-condensed font-bold text-2xl uppercase tracking-wide text-fire">
                  Double Trigger
                </h3>
              </div>
              <p className="text-sm leading-[1.7] mb-6" style={{ color: 'rgba(245,240,232,0.7)' }}>
                Highest recognition level. When an idea reaches 500 votes with sustained engagement, it achieves Double Trigger status.
              </p>
            </div>

            <TriggerProgressBar votes={550} singleTriggerThreshold={100} doubleTriggerThreshold={500} />

            <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(255,59,31,0.15)' }}>
              <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-3">
                What Happens
              </p>
              <ul className="space-y-2">
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.75)' }}>Elevated platform visibility</span>
                </li>
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.75)' }}>System-wide notification issued</span>
                </li>
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.75)' }}>Double indicator color change</span>
                </li>
                <li className="text-sm flex items-start gap-2">
                  <span className="text-fire mt-1">•</span>
                  <span style={{ color: 'rgba(245,240,232,0.75)' }}>Maximum community recognition</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="p-10 border border-[rgba(245,240,232,0.08)] bg-[rgba(10,10,10,0.5)]">
          <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">
            Understanding Triggers
          </p>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-barlow-condensed font-bold text-lg uppercase mb-3">
                What Triggers Measure
              </h4>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                Triggers are not arbitrary milestones. They represent genuine community support measured through structured participation. Votes, engagement time, and sustained interest all contribute to trigger activation.
              </p>
            </div>
            <div>
              <h4 className="font-barlow-condensed font-bold text-lg uppercase mb-3">
                Why Thresholds Matter
              </h4>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                Clear thresholds create transparency. Everyone knows what it takes for an idea to gain recognition. No hidden algorithms, no gatekeepers. Just community support at meaningful scale.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
