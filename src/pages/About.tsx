import { useState } from 'react';
import { Zap, ChevronDown, Target, Shield, Globe, Users, Lightbulb, TrendingUp, Check, ArrowRight } from 'lucide-react';
import { usePlatformMetrics } from '../hooks/usePlatformMetrics';
import { MetricsCard } from '../components/About/MetricsCard';

export function About() {
  const metrics = usePlatformMetrics();
  const [openFaqItems, setOpenFaqItems] = useState<Set<number>>(new Set());

  const toggleFaqItem = (index: number) => {
    const newOpenItems = new Set(openFaqItems);
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index);
    } else {
      newOpenItems.add(index);
    }
    setOpenFaqItems(newOpenItems);
  };

  const aboutFaqs = [
    {
      question: 'How is TRIGGERS funded?',
      answer: 'TRIGGERS operates through a sustainable hybrid model: sponsorship partnerships with organizations supporting specific triggers, innovation grants for high-impact projects, and platform fees for premium enterprise features. Our goal is to remain independent while ensuring the platform is free for individual citizens and builders.',
    },
    {
      question: 'Who owns the ideas and projects created on TRIGGERS?',
      answer: 'Creators retain ownership of their ideas and projects. TRIGGERS is infrastructure, not an ownership layer. All open-source projects follow their chosen licenses. The platform facilitates collaboration and execution while respecting intellectual property rights.',
    },
    {
      question: 'How does TRIGGERS prevent manipulation or gaming of the voting system?',
      answer: 'We use conviction voting, reputation systems, and AI-powered fraud detection to ensure authentic community signal. Users build reputation over time, and votes from established, diverse participants carry more weight. Suspicious patterns are flagged for review.',
    },
    {
      question: 'What happens to failed triggers?',
      answer: 'Not every idea becomes a movement, and that\'s by design. Failed triggers contribute to the knowledge base, helping future builders learn from what didn\'t work. We celebrate attempts and iteration, not just success. Momentum systems allow triggers to recover with renewed energy.',
    },
    {
      question: 'How is TRIGGERS different from other crowdfunding or idea platforms?',
      answer: 'TRIGGERS is end-to-end infrastructure for societal change. We don\'t just fund ideas or host discussions. We match ideas with builders, automate squad formation, track execution milestones, connect projects to partners, and measure real-world impact. Execution is built into the platform.',
    },
    {
      question: 'Can organizations or governments use TRIGGERS?',
      answer: 'Yes. Universities, NGOs, governments, and enterprises can sponsor triggers, propose civic initiatives, and recruit talent. The platform is designed for both grassroots movements and institutional innovation, with transparency and accountability for all participants.',
    },
  ];

  const capabilities = [
    {
      icon: Lightbulb,
      title: 'Idea Submission & Validation',
      description: 'AI-powered impact analysis and community voting to surface the best ideas',
    },
    {
      icon: Users,
      title: 'Automated Squad Formation',
      description: 'Match with builders, experts, and contributors based on skills and interests',
    },
    {
      icon: TrendingUp,
      title: 'Funding Pathways',
      description: 'Connect to grants, sponsorships, community funding, and partner programs',
    },
    {
      icon: Target,
      title: 'Milestone Tracking',
      description: 'Public execution trails with tasks, timelines, and accountability systems',
    },
    {
      icon: Globe,
      title: 'Global Collaboration',
      description: 'Multi-language support, timezone-agnostic tools, and worldwide reach',
    },
    {
      icon: Shield,
      title: 'AI Coach & Guidance',
      description: 'Personalized recommendations, refinement suggestions, and strategic advice',
    },
  ];

  const triggerStages = [
    {
      stage: 'Idea',
      description: 'Someone submits a bold concept with problem definition and vision',
      icon: '💡',
    },
    {
      stage: 'Validation',
      description: 'AI evaluates impact, community votes, and builders express interest',
      icon: '📊',
    },
    {
      stage: 'Single Trigger',
      description: 'Meets threshold: 100+ votes, high impact score, 5+ builder commitments',
      icon: '⚡',
    },
    {
      stage: 'Squad Formation',
      description: 'Automated matching creates execution team with roles and responsibilities',
      icon: '👥',
    },
    {
      stage: 'Execution',
      description: 'Public roadmap, milestones, tasks, and transparent progress tracking',
      icon: '🚀',
    },
    {
      stage: 'Double Trigger',
      description: 'Sustained momentum: funding secured, major milestones hit, partners engaged',
      icon: '🔥',
    },
    {
      stage: 'Impact',
      description: 'Real-world change measured, documented, and shared for future builders',
      icon: '✨',
    },
  ];

  const safeguards = [
    'Content moderation for violence, hate speech, and illegal activities',
    'Democratic process validation and institutional respect requirements',
    'AI safety protocols and transparency in algorithmic recommendations',
    'Global compliance with international laws and local regulations',
    'Privacy protection and data security standards',
    'Community reporting and escalation mechanisms',
  ];

  return (
    <div className="min-h-screen bg-ink relative">
      <div className="fixed inset-0 pointer-events-none z-[1000] opacity-[0.035]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        backgroundSize: '200px 200px'
      }}></div>

      <nav className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-6 md:px-12 py-5 border-b" style={{ borderColor: 'rgba(255,59,31,0.15)', background: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(12px)' }}>
        <a href="/" className="flex items-center cursor-pointer">
          <img src="/image.png" alt="TRIGGERS" className="h-12 md:h-14" />
        </a>
        <div className="flex items-center gap-4">
          <a href="/" className="font-mono text-[11px] tracking-[0.1em] uppercase text-mist hover:text-fire transition-colors">
            Home
          </a>
          <a href="/login" className="hidden md:block font-mono text-[11px] tracking-[0.1em] uppercase bg-fire text-white px-[22px] py-[10px] hover:bg-ember transition-all transform hover:-translate-y-px">
            Get Started
          </a>
        </div>
      </nav>

      <section className="min-h-screen flex flex-col justify-center px-6 lg:px-12 pt-[120px] pb-20 relative overflow-hidden">
        <div className="absolute top-1/2 left-[-0.02em] transform -translate-y-1/2 font-barlow-condensed font-black text-transparent pointer-events-none select-none leading-[0.85] tracking-[-0.01em] whitespace-nowrap z-0" style={{ fontSize: 'clamp(200px, 30vw, 420px)', WebkitTextStroke: '1px rgba(255,59,31,0.06)' }}>
          ABOUT
        </div>

        <div className="relative z-[2] max-w-[1200px]">
          <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-fire mb-7 flex items-center gap-3">
            <span className="block w-8 h-px bg-fire"></span>
            Who We Are
          </p>

          <h1 className="font-barlow-condensed font-black uppercase leading-[0.9] tracking-[-0.01em] mb-9" style={{ fontSize: 'clamp(72px, 12vw, 160px)' }}>
            <span className="text-fire">Infrastructure</span><br />
            <span className="text-transparent" style={{ WebkitTextStroke: '2px #F5F0E8' }}>for the</span><br />
            <span className="text-fire">Future.</span>
          </h1>

          <p className="text-[clamp(16px,2vw,20px)] font-light leading-[1.65] max-w-[540px]" style={{ color: 'rgba(245,240,232,0.65)' }}>
            TRIGGERS is where ideas become movements, movements become execution, and execution becomes societal change.
          </p>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-[#1A1A1A]">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Platform Metrics
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-16" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            By the<br />Numbers
          </h2>

          <div className="grid md:grid-cols-4 gap-6">
            <MetricsCard
              value={metrics.totalIdeas}
              label="Ideas Submitted"
              loading={metrics.loading}
              aspirationalText="Ready"
            />
            <MetricsCard
              value={metrics.totalVotes}
              label="Votes Cast"
              loading={metrics.loading}
              aspirationalText="Ready"
            />
            <MetricsCard
              value={metrics.totalTriggers}
              label="Triggers Activated"
              loading={metrics.loading}
              aspirationalText="Ready"
            />
            <MetricsCard
              value={metrics.totalCreators}
              label="Unique Creators"
              loading={metrics.loading}
              aspirationalText="Ready"
            />
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Our Mission
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            Why TRIGGERS<br />Exists
          </h2>

          <div className="grid md:grid-cols-2 gap-16">
            <div>
              <h3 className="font-barlow-condensed font-bold text-3xl uppercase mb-4 text-fire">
                The Problem
              </h3>
              <p className="text-base leading-[1.8] mb-6" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Great ideas die in isolation. Talented builders never find the right problems. Movements fizzle without structure. Society waits for change that never comes because the infrastructure doesn't exist.
              </p>
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                The gap between vision and reality has never been ideas. It has always been the missing connection between people, resources, and execution.
              </p>
            </div>

            <div>
              <h3 className="font-barlow-condensed font-bold text-3xl uppercase mb-4 text-fire">
                Our Solution
              </h3>
              <p className="text-base leading-[1.8] mb-6" style={{ color: 'rgba(245,240,232,0.65)' }}>
                TRIGGERS is end-to-end infrastructure for societal change. We connect visionaries to builders, ideas to validation, movements to funding, and execution to accountability.
              </p>
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Every feature, every algorithm, every workflow exists to accelerate the path from spark to fire. We measure success by real-world impact, not platform metrics.
              </p>
            </div>
          </div>

          <div className="mt-16 p-12 border-2 border-fire bg-[rgba(255,59,31,0.04)]">
            <p className="font-barlow-condensed font-bold text-2xl uppercase mb-4 tracking-wide">
              Our Vision for the Future
            </p>
            <p className="text-lg leading-[1.8]" style={{ color: 'rgba(245,240,232,0.75)' }}>
              We envision a world where anyone with a bold idea and the will to execute can find their people, access resources, and create change. Where innovation isn't gatekept by geography, credentials, or capital. Where society moves faster because the infrastructure for change exists and works.
            </p>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-[#1A1A1A]">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            The Trigger Moment
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            How Ideas<br />Transform
          </h2>
          <p className="max-w-[600px] text-base leading-[1.8] mb-16" style={{ color: 'rgba(245,240,232,0.5)' }}>
            The journey from idea to movement follows a validated path. Here's how transformation happens on TRIGGERS.
          </p>

          <div className="relative">
            <div className="absolute left-[20px] md:left-[60px] top-0 bottom-0 w-[2px] bg-fire opacity-20"></div>

            {triggerStages.map((item, i) => (
              <div key={i} className="relative pl-[60px] md:pl-[140px] pb-12 last:pb-0">
                <div className="absolute left-0 md:left-[20px] top-0 w-[40px] h-[40px] md:w-[80px] md:h-[80px] flex items-center justify-center text-2xl md:text-4xl bg-ink border-2 border-fire">
                  {item.icon}
                </div>
                <div className="pt-1">
                  <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-2 text-fire">
                    {item.stage}
                  </h3>
                  <p className="text-base leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 p-8 border border-[rgba(245,240,232,0.1)]">
            <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-3">
              Understanding Trigger Thresholds
            </p>
            <div className="space-y-4">
              <div>
                <p className="font-barlow-condensed font-bold text-xl uppercase mb-2">Single Trigger</p>
                <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                  An idea becomes a Single Trigger when it crosses validation thresholds: 100+ community votes, high AI impact score, and 5+ builders committing to execute. This unlocks squad formation and execution tools.
                </p>
              </div>
              <div>
                <p className="font-barlow-condensed font-bold text-xl uppercase mb-2">Double Trigger</p>
                <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                  A movement reaches Double Trigger status when execution demonstrates sustained momentum: funding secured, major milestones achieved, partner engagement confirmed, and measurable real-world impact. This unlocks premium resources and platform amplification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Impact Framework
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            How We<br />Measure Success
          </h2>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="p-8 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-colors">
              <div className="w-12 h-12 flex items-center justify-center mb-6 bg-[rgba(255,59,31,0.1)]">
                <Target className="w-6 h-6 text-fire" />
              </div>
              <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3">
                Impact Validation
              </h3>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                AI analyzes idea submissions for potential reach, feasibility, alignment with global challenges, and measurable outcomes. Community voting validates human intuition.
              </p>
            </div>

            <div className="p-8 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-colors">
              <div className="w-12 h-12 flex items-center justify-center mb-6 bg-[rgba(255,59,31,0.1)]">
                <TrendingUp className="w-6 h-6 text-fire" />
              </div>
              <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3">
                Transparency
              </h3>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                Every trigger has a public execution trail. Milestones, contributors, funding, and outcomes are visible. No black boxes. Accountability is non-negotiable.
              </p>
            </div>

            <div className="p-8 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-colors">
              <div className="w-12 h-12 flex items-center justify-center mb-6 bg-[rgba(255,59,31,0.1)]">
                <Users className="w-6 h-6 text-fire" />
              </div>
              <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3">
                Community Validation
              </h3>
              <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.6)' }}>
                The community measures real-world outcomes. Did policy change? Did lives improve? Did the project ship? Impact is verified by the people, not just algorithms.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-[#1A1A1A]">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Platform Capabilities
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-16" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            What You<br />Can Do
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            {capabilities.map((capability, i) => (
              <div key={i} className="p-8 border border-[rgba(245,240,232,0.06)] hover:border-fire hover:bg-[rgba(255,59,31,0.02)] transition-all group">
                <div className="w-14 h-14 flex items-center justify-center mb-6 bg-[rgba(255,59,31,0.08)] group-hover:bg-[rgba(255,59,31,0.15)] transition-colors">
                  <capability.icon className="w-7 h-7 text-fire" strokeWidth={1.5} />
                </div>
                <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 tracking-wide">
                  {capability.title}
                </h3>
                <p className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.55)' }}>
                  {capability.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Global Reach
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            Built for<br />Everyone
          </h2>

          <div className="grid md:grid-cols-2 gap-16 mb-12">
            <div>
              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-4 text-fire">
                Truly Global
              </h3>
              <p className="text-base leading-[1.8] mb-6" style={{ color: 'rgba(245,240,232,0.65)' }}>
                TRIGGERS is designed for worldwide participation. Multi-language support, timezone-agnostic collaboration tools, and global compliance frameworks ensure anyone, anywhere can contribute.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" />
                  <span className="text-sm" style={{ color: 'rgba(245,240,232,0.65)' }}>
                    Multi-language interface and translation support
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" />
                  <span className="text-sm" style={{ color: 'rgba(245,240,232,0.65)' }}>
                    Regional compliance with local laws and regulations
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" />
                  <span className="text-sm" style={{ color: 'rgba(245,240,232,0.65)' }}>
                    Accessible design for users with disabilities
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" />
                  <span className="text-sm" style={{ color: 'rgba(245,240,232,0.65)' }}>
                    Cross-timezone collaboration and scheduling tools
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-4 text-fire">
                Diversity & Inclusion
              </h3>
              <p className="text-base leading-[1.8] mb-6" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Innovation thrives on diverse perspectives. We actively support underrepresented voices, emerging markets, and communities often excluded from traditional innovation ecosystems.
              </p>
              <p className="text-base leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                Geography, background, and credentials do not determine who can create change on TRIGGERS. Impact does.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-[#1A1A1A]">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Responsible Innovation
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            Our<br />Commitment
          </h2>

          <div className="mb-12">
            <p className="text-lg leading-[1.8] mb-8" style={{ color: 'rgba(245,240,232,0.65)' }}>
              TRIGGERS is infrastructure for peaceful, lawful, and constructive change. We believe in the power of ideas to transform society through legitimate democratic processes, community collaboration, and responsible execution.
            </p>
            <div className="p-10 border-2 border-fire bg-[rgba(255,59,31,0.04)]">
              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-6 text-fire">
                Our Safeguards
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {safeguards.map((safeguard, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-fire flex-shrink-0 mt-0.5" />
                    <span className="text-sm leading-[1.7]" style={{ color: 'rgba(245,240,232,0.75)' }}>
                      {safeguard}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <a href="/community-guidelines" className="p-6 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-all group">
              <h4 className="font-barlow-condensed font-bold text-lg uppercase mb-2 group-hover:text-fire transition-colors">
                Community Guidelines
              </h4>
              <p className="text-sm mb-4" style={{ color: 'rgba(245,240,232,0.5)' }}>
                How we maintain a respectful, constructive community
              </p>
              <span className="text-fire text-sm flex items-center gap-2">
                Read More <ArrowRight className="w-4 h-4" />
              </span>
            </a>

            <a href="/terms" className="p-6 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-all group">
              <h4 className="font-barlow-condensed font-bold text-lg uppercase mb-2 group-hover:text-fire transition-colors">
                Terms of Service
              </h4>
              <p className="text-sm mb-4" style={{ color: 'rgba(245,240,232,0.5)' }}>
                Legal framework and user responsibilities
              </p>
              <span className="text-fire text-sm flex items-center gap-2">
                Read More <ArrowRight className="w-4 h-4" />
              </span>
            </a>

            <a href="/api" className="p-6 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-all group">
              <h4 className="font-barlow-condensed font-bold text-lg uppercase mb-2 group-hover:text-fire transition-colors">
                AI Safety Policy
              </h4>
              <p className="text-sm mb-4" style={{ color: 'rgba(245,240,232,0.5)' }}>
                How we use AI responsibly and transparently
              </p>
              <span className="text-fire text-sm flex items-center gap-2">
                Read More <ArrowRight className="w-4 h-4" />
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            The Team
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-8" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            Who's<br />Building This
          </h2>

          <div className="grid md:grid-cols-2 gap-16">
            <div>
              <p className="text-lg leading-[1.8] mb-6" style={{ color: 'rgba(245,240,232,0.65)' }}>
                TRIGGERS is built by a distributed team of engineers, designers, product strategists, and domain experts who believe infrastructure for societal change should exist and work.
              </p>
              <p className="text-lg leading-[1.8]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                We come from backgrounds in civic tech, open source, AI research, governance systems, and community organizing. What unites us is the conviction that good ideas deserve execution.
              </p>
            </div>

            <div>
              <h3 className="font-barlow-condensed font-bold text-2xl uppercase mb-6 text-fire">
                Our Expertise
              </h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-fire mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-mono text-xs tracking-wider uppercase text-mist mb-1">Engineering & AI</p>
                    <p className="text-sm" style={{ color: 'rgba(245,240,232,0.6)' }}>Platform architecture, machine learning, automation systems</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-fire mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-mono text-xs tracking-wider uppercase text-mist mb-1">Governance & Policy</p>
                    <p className="text-sm" style={{ color: 'rgba(245,240,232,0.6)' }}>Democratic systems, institutional design, civic engagement</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-fire mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-mono text-xs tracking-wider uppercase text-mist mb-1">Community & Operations</p>
                    <p className="text-sm" style={{ color: 'rgba(245,240,232,0.6)' }}>Movement building, partnerships, growth strategy</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-fire mt-2 flex-shrink-0"></div>
                  <div>
                    <p className="font-mono text-xs tracking-wider uppercase text-mist mb-1">Design & Experience</p>
                    <p className="text-sm" style={{ color: 'rgba(245,240,232,0.6)' }}>Product design, user research, brand and content</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-[#1A1A1A]">
        <div className="max-w-[900px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Frequently Asked Questions
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-16" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            Questions?
          </h2>

          {aboutFaqs.map((faq, i) => {
            const isOpen = openFaqItems.has(i);
            return (
              <div
                key={i}
                className="border-b py-6 hover:bg-[rgba(255,59,31,0.02)] transition-colors flex"
                style={{ borderColor: 'rgba(245,240,232,0.06)' }}
              >
                <div className="w-1 bg-fire mr-6 flex-shrink-0"></div>
                <div className="flex-1">
                  <button
                    onClick={() => toggleFaqItem(i)}
                    className="w-full flex items-start justify-between text-left group"
                  >
                    <h3 className="font-barlow-condensed font-bold text-[20px] uppercase tracking-[0.02em] text-bone group-hover:text-fire transition-colors pr-8">
                      {faq.question}
                    </h3>
                    <ChevronDown
                      className={`h-6 w-6 flex-shrink-0 transition-all ${
                        isOpen ? 'rotate-180 text-fire' : 'text-mist group-hover:text-fire'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-4 pl-4 border-l-2 border-fire">
                      <p className="text-[15px] leading-[1.75]" style={{ color: 'rgba(245,240,232,0.65)' }}>
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="text-center mt-12">
            <p className="text-sm mb-4" style={{ color: 'rgba(245,240,232,0.5)' }}>
              Have more questions?
            </p>
            <a
              href="/faq"
              className="font-mono text-[11px] tracking-[0.1em] uppercase text-fire hover:text-ember transition-colors underline"
            >
              View Complete FAQ
            </a>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-fire relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-barlow-condensed font-black text-white opacity-[0.06] pointer-events-none select-none leading-none tracking-[-0.02em]" style={{ fontSize: 'clamp(100px, 18vw, 260px)' }}>
          JOIN
        </div>
        <div className="relative z-[2] max-w-4xl mx-auto text-center">
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-white mb-6" style={{ fontSize: 'clamp(52px, 8vw, 96px)' }}>
            Ready to Build<br />the Future?
          </h2>
          <p className="text-lg leading-[1.65] max-w-[560px] mx-auto mb-10" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Join the movement. Submit your first idea. Find your squad. Create change.
          </p>
          <a href="/login" className="inline-block bg-white text-ink font-mono text-[11px] tracking-[0.1em] uppercase px-10 py-5 hover:bg-bone transition-all transform hover:-translate-y-1">
            Get Started Now
          </a>
        </div>
      </section>

      <footer className="bg-ink px-6 lg:px-12 py-10" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
            © 2025 Triggers Platform. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="/" className="font-mono text-[10px] tracking-[0.1em] uppercase text-mist hover:text-fire transition-colors">
              Home
            </a>
            <span style={{ color: 'rgba(140,140,140,0.3)' }}>|</span>
            <a href="/terms" className="font-mono text-[10px] tracking-[0.1em] uppercase text-mist hover:text-fire transition-colors">
              Terms
            </a>
            <span style={{ color: 'rgba(140,140,140,0.3)' }}>|</span>
            <a href="/community-guidelines" className="font-mono text-[10px] tracking-[0.1em] uppercase text-mist hover:text-fire transition-colors">
              Guidelines
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
