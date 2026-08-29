const workflowStages = [
  'Idea submitted',
  'Community discovers',
  'Momentum grows',
  'Collaborators assemble',
  'Milestones move',
  'Results become knowledge',
];

export function LandingVisualStory() {
  return (
    <>
      <section className="bg-[#111111] px-6 py-[100px] lg:px-12" aria-labelledby="workflow-os-title">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="mb-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-fire">
              <span className="block h-px w-6 bg-fire" aria-hidden="true" />
              The Workflow OS
            </p>
            <h2
              id="workflow-os-title"
              className="mb-7 font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-bone"
              style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}
            >
              From Idea<br />To Action
            </h2>
            <p className="max-w-[520px] text-base leading-[1.8] text-[rgba(245,240,232,0.65)]">
              Every meaningful action can trigger the next one. Triggers gives collective energy a visible path from first signal to accountable execution.
            </p>

            <ol className="mt-10 grid gap-px bg-[rgba(245,240,232,0.08)] sm:grid-cols-2">
              {workflowStages.map((stage, index) => (
                <li key={stage} className="flex min-h-[72px] items-center gap-4 bg-[#111111] px-5 py-4">
                  <span className="font-mono text-[10px] tracking-[0.12em] text-fire">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-barlow-condensed text-lg font-semibold uppercase tracking-[0.04em] text-bone">
                    {stage}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <figure className="relative overflow-hidden border border-[rgba(255,59,31,0.28)] bg-ink shadow-[0_0_60px_rgba(255,59,31,0.08)]">
            <div className="aspect-[7/6] overflow-hidden">
              <img
                src="/images/landing/workflow-runtime.jpg"
                alt="A hand activating a red trigger button, representing the moment an idea moves into action"
                width="1400"
                height="1200"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02] motion-reduce:transition-none motion-reduce:hover:scale-100"
              />
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 bg-gradient-to-t from-black via-black/90 to-transparent px-6 pb-6 pt-16 font-mono text-[10px] uppercase tracking-[0.14em] text-bone">
              <span>Signal becomes sequence</span>
              <span className="text-fire">Activate →</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="bg-ink px-6 py-[100px] lg:px-12" aria-labelledby="coalition-title">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-12 grid gap-8 md:grid-cols-[1fr_0.75fr] md:items-end">
            <div>
              <p className="mb-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-fire">
                <span className="block h-px w-6 bg-fire" aria-hidden="true" />
                Collective Intelligence
              </p>
              <h2
                id="coalition-title"
                className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-bone"
                style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}
              >
                Momentum Finds<br />Its Builders
              </h2>
            </div>
            <p className="max-w-[480px] text-base leading-[1.8] text-[rgba(245,240,232,0.58)] md:justify-self-end">
              Community support is only the beginning. Triggers helps experts, citizens, and builders form squads, divide the work, and move milestones in public.
            </p>
          </div>

          <figure className="group relative overflow-hidden border border-[rgba(245,240,232,0.1)] bg-[#111111]">
            <div className="aspect-[7/6] sm:aspect-[16/9] lg:aspect-[12/5]">
              <img
                src="/images/landing/builder-collaboration.jpg"
                alt="A diverse team collaborating around a table with plans and laptops"
                width="1400"
                height="1200"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-transparent to-black/20" aria-hidden="true" />
            <figcaption className="absolute bottom-0 left-0 max-w-[540px] p-6 sm:p-10">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em] text-fire">Community → Squad → Execution</p>
              <p className="font-barlow-condensed text-2xl font-bold uppercase leading-tight tracking-[0.03em] text-bone sm:text-4xl">
                The right people, aligned around work that matters.
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="relative isolate overflow-hidden px-6 py-[120px] lg:px-12" aria-labelledby="impact-title">
        <img
          src="/images/landing/global-impact.jpg"
          alt="A connected city network glowing red, representing coordinated real-world impact"
          width="1400"
          height="1200"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,10,0.97)_0%,rgba(10,10,10,0.84)_48%,rgba(10,10,10,0.48)_100%)]" aria-hidden="true" />

        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-[660px] border-l-2 border-fire pl-6 sm:pl-10">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.18em] text-fire">Real-World Impact</p>
            <h2
              id="impact-title"
              className="mb-7 font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-bone"
              style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}
            >
              Local Action.<br />Network Effect.
            </h2>
            <p className="text-lg leading-[1.8] text-[rgba(245,240,232,0.72)]">
              Completed work becomes reusable knowledge. Proven outcomes attract more builders, and one community's progress becomes the next community's starting point.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
