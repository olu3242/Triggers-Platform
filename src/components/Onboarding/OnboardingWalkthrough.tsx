import { useState } from 'react';
import { Lightbulb, Users, Wrench, TrendingUp, BookOpen, X, ChevronRight, ChevronLeft } from 'lucide-react';

interface OnboardingWalkthroughProps {
  onComplete: () => void;
  onSkip: () => void;
}

export function OnboardingWalkthrough({ onComplete, onSkip }: OnboardingWalkthroughProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: 'Welcome to TRIGGERS',
      description: 'Build solutions to real-world problems by collaborating with builders around the world.',
      icon: Lightbulb,
      content: (
        <div className="space-y-4">
          <div className="bg-steel p-4 border border-graphite">
            <h4 className="font-barlow-condensed font-bold text-bone mb-2">What You Can Do</h4>
            <ul className="space-y-2 text-sm text-mist font-barlow">
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Submit innovative ideas</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Join collaborative squads</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Secure funding for projects</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Build real solutions</span>
              </li>
            </ul>
          </div>
          <p className="text-sm text-dim font-barlow italic">
            The world does not lack ideas. It lacks the infrastructure to turn ideas into reality.
          </p>
        </div>
      ),
    },
    {
      title: 'How TRIGGERS Works',
      description: 'A simple but powerful process transforms ideas into impact.',
      icon: TrendingUp,
      content: (
        <div className="space-y-3">
          {[
            { num: 1, text: 'Submit your idea to the platform' },
            { num: 2, text: 'AI evaluates potential impact' },
            { num: 3, text: 'Community votes on the best ideas' },
            { num: 4, text: 'Top ideas become active Triggers' },
            { num: 5, text: 'Builders form squads to execute' },
            { num: 6, text: 'Secure funding and resources' },
            { num: 7, text: 'Execute project and create impact' },
            { num: 8, text: 'Share knowledge with the community' },
          ].map((step) => (
            <div key={step.num} className="flex items-start space-x-3 bg-steel p-3 border border-graphite">
              <div className="flex-shrink-0 w-6 h-6 bg-fire text-ink flex items-center justify-center font-barlow-condensed font-bold text-sm">
                {step.num}
              </div>
              <span className="text-sm text-bone font-barlow">{step.text}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Join a Squad',
      description: 'Collaboration is at the heart of TRIGGERS. Find your team and build together.',
      icon: Users,
      content: (
        <div className="space-y-4">
          <div className="bg-steel p-4 border border-graphite">
            <h4 className="font-barlow-condensed font-bold text-bone mb-3">Squad Benefits</h4>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">Diverse Skills</p>
                <p className="text-sm text-mist font-barlow">
                  Work with engineers, designers, researchers, and domain experts
                </p>
              </div>
              <div>
                <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">Shared Resources</p>
                <p className="text-sm text-mist font-barlow">
                  Access funding, tools, and knowledge collectively
                </p>
              </div>
              <div>
                <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">Greater Impact</p>
                <p className="text-sm text-mist font-barlow">
                  Accomplish more together than you ever could alone
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Secure Funding',
      description: 'Access multiple funding pathways to bring your trigger to life.',
      icon: Wrench,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Community Funding', desc: 'Support from platform members' },
              { label: 'Innovation Grants', desc: 'Institutional funding programs' },
              { label: 'Sponsorships', desc: 'Corporate partnerships' },
              { label: 'Investments', desc: 'Strategic investors' },
            ].map((source) => (
              <div key={source.label} className="bg-steel p-3 border border-graphite">
                <p className="text-xs font-barlow-condensed font-bold text-bone mb-1 uppercase tracking-wider">
                  {source.label}
                </p>
                <p className="text-xs text-dim font-barlow">{source.desc}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-mist font-barlow">
            TRIGGERS provides the marketplace and tools to connect projects with capital, making funding accessible to validated ideas.
          </p>
        </div>
      ),
    },
    {
      title: 'Build Knowledge',
      description: 'Every project contributes to a shared knowledge base for future innovators.',
      icon: BookOpen,
      content: (
        <div className="space-y-4">
          <div className="bg-steel p-4 border border-graphite">
            <h4 className="font-barlow-condensed font-bold text-bone mb-3">Knowledge Engine</h4>
            <p className="text-sm text-mist font-barlow mb-3">
              As you build, you contribute insights, lessons, and solutions that help others succeed.
            </p>
            <ul className="space-y-2 text-sm text-mist font-barlow">
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Document your process</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Share technical solutions</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Learn from other builders</span>
              </li>
              <li className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-fire"></div>
                <span>Build on existing work</span>
              </li>
            </ul>
          </div>
          <p className="text-sm text-dim font-barlow italic">
            Innovation infrastructure means everyone builds on a stronger foundation.
          </p>
        </div>
      ),
    },
  ];

  const currentStepData = steps[currentStep];
  const Icon = currentStepData.icon;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50">
      <div className="bg-charcoal border border-steel max-w-3xl w-full">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-steel border border-graphite">
                <Icon className="h-8 w-8 text-fire" />
              </div>
              <div>
                <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                  {currentStepData.title}
                </h2>
                <p className="text-sm text-dim font-barlow">{currentStepData.description}</p>
              </div>
            </div>
            <button
              onClick={onSkip}
              className="text-mist hover:text-bone transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="mb-8">
            {currentStepData.content}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex space-x-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`h-1.5 transition-all ${
                    index === currentStep
                      ? 'w-12 bg-fire'
                      : index < currentStep
                      ? 'w-8 bg-fire opacity-50'
                      : 'w-8 bg-steel'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center space-x-3">
              {currentStep > 0 && (
                <button
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="flex items-center space-x-2 px-4 py-2 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
              )}

              {currentStep < steps.length - 1 ? (
                <button
                  onClick={() => setCurrentStep(currentStep + 1)}
                  className="flex items-center space-x-2 px-6 py-3 bg-fire text-ink hover:bg-ember transition-colors font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={onComplete}
                  className="px-6 py-3 bg-fire text-ink hover:bg-ember transition-colors font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  Get Started
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
