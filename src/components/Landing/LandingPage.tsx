import { useState } from 'react';
import { Lightbulb, Users, Wrench, BookOpen, Globe, Zap, Menu, X, ChevronDown, Twitter, Linkedin, Facebook, Instagram, Youtube, Github } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LandingVisualStory } from './LandingVisualStory';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'citizen' | 'builder' | 'executive' | 'trigger_owner'>('citizen');
  const [organization, setOrganization] = useState('');
  const [reason, setReason] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [openFaqItems, setOpenFaqItems] = useState<Set<number>>(new Set());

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

  const handleTriggerClick = (triggerNum: string) => {
    console.log(`Navigating to trigger ${triggerNum}`);
  };

  const openModal = (modalType: string) => {
    setActiveModal(modalType);
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  const toggleFaqItem = (index: number) => {
    const newOpenItems = new Set(openFaqItems);
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index);
    } else {
      newOpenItems.add(index);
    }
    setOpenFaqItems(newOpenItems);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !name) {
      setSubmitMessage({ type: 'error', text: 'Please provide your name and email.' });
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage(null);

    try {
      const { error } = await supabase
        .from('waitlist')
        .insert({
          email: email.trim().toLowerCase(),
          name: name.trim(),
          role,
          organization: organization.trim() || null,
          reason: reason.trim() || null,
          referral_code: referralCode.trim() || null,
        });

      if (error) {
        if (error.code === '23505') {
          setSubmitMessage({ type: 'error', text: 'This email is already on the waitlist.' });
        } else {
          throw error;
        }
      } else {
        setSubmitMessage({ type: 'success', text: "You're on the list! We'll reach out soon with access." });
        setEmail('');
        setName('');
        setOrganization('');
        setReason('');
        setReferralCode('');
      }
    } catch (error) {
      console.error('Waitlist submission error:', error);
      setSubmitMessage({ type: 'error', text: 'Something went wrong. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const essentialFaqs = [
    {
      question: 'What is TRIGGERS?',
      answer: 'TRIGGERS is an innovation infrastructure platform designed to turn ideas into real-world impact. It connects ideas, people, and execution by enabling builders to propose solutions, collaborate in squads, and launch projects that address real-world challenges.',
    },
    {
      question: 'What does "Trigger" mean?',
      answer: 'A Trigger is an idea that has gained enough community support and impact validation to become an active project on the platform. When an idea receives strong community votes, a high impact score, and builder interest, it becomes a Trigger, meaning the project is ready to move into execution.',
    },
    {
      question: 'How does TRIGGERS work?',
      answer: 'The platform follows a simple process: Submit Idea → AI evaluates impact → Community votes → Idea becomes a Trigger → Builders form squads → Projects are executed. This workflow ensures that the best ideas gain momentum and real-world execution.',
    },
    {
      question: 'Who is TRIGGERS for?',
      answer: 'TRIGGERS is built for innovators, developers, researchers, entrepreneurs, universities, governments, and organizations solving global problems. Anyone who wants to build solutions to real-world challenges can participate.',
    },
    {
      question: 'Do I need to be a developer to participate?',
      answer: 'No. TRIGGERS welcomes people from many backgrounds, including engineers, designers, educators, policy experts, entrepreneurs, and students. Innovation requires diverse perspectives.',
    },
    {
      question: 'Can projects receive funding on TRIGGERS?',
      answer: 'Yes. TRIGGERS supports multiple funding pathways: innovation grants, sponsorships, community funding, and organizational partnerships. This helps promising triggers move from concept to deployment.',
    },
    {
      question: 'How does TRIGGERS ensure responsible innovation?',
      answer: 'TRIGGERS follows strict policies to ensure that projects are developed responsibly. The platform prohibits violence or harmful activities, attempts to destabilize governments or public institutions, and misuse of AI or emerging technologies. Builders must adhere to our Community Guidelines and Responsible Innovation policy.',
    },
    {
      question: 'Is TRIGGERS a global platform?',
      answer: 'Yes. TRIGGERS is designed to support builders and innovation communities around the world. Our goal is to create a global ecosystem where ideas and collaboration drive meaningful change.',
    },
  ];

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
          <li><button onClick={() => scrollToSection('manifesto')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">Manifesto</button></li>
          <li><button onClick={() => scrollToSection('how')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">How It Works</button></li>
          <li><button onClick={() => scrollToSection('types')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">Trigger Types</button></li>
          <li><button onClick={() => scrollToSection('active')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">Active</button></li>
          <li><button onClick={() => scrollToSection('faq')} className="font-mono text-[11px] tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors cursor-pointer">FAQ</button></li>
        </ul>
        <div className="flex items-center gap-4">
          <button onClick={onGetStarted} className="hidden md:block font-mono text-[11px] tracking-[0.1em] uppercase bg-fire text-white px-[22px] py-[10px] hover:bg-ember transition-all transform hover:-translate-y-px">
            Start a Trigger
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white p-2">
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[99] bg-ink pt-[80px]">
          <div className="flex flex-col px-6 py-8">
            <button onClick={() => scrollToSection('manifesto')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>Manifesto</button>
            <button onClick={() => scrollToSection('how')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>How It Works</button>
            <button onClick={() => scrollToSection('types')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>Trigger Types</button>
            <button onClick={() => scrollToSection('active')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>Active</button>
            <button onClick={() => scrollToSection('faq')} className="font-mono text-sm tracking-[0.12em] uppercase text-mist hover:text-fire transition-colors py-4 border-b text-left" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>FAQ</button>
            <button onClick={() => { onGetStarted(); setMobileMenuOpen(false); }} className="font-mono text-sm tracking-[0.1em] uppercase bg-fire text-white px-8 py-4 hover:bg-ember transition-all mt-6">
              Start a Trigger
            </button>
          </div>
        </div>
      )}

      <section className="min-h-screen flex flex-col justify-center px-6 lg:px-12 pt-[120px] pb-20 relative isolate overflow-hidden">
        <img
          src="/images/landing/collective-action-hero.jpg"
          alt="A crowd raising their hands together under red light"
          width="1600"
          height="1200"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_center] opacity-[0.55] sm:object-center lg:left-auto lg:w-[68%] lg:opacity-80"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0A0A0A_0%,rgba(10,10,10,0.98)_38%,rgba(10,10,10,0.65)_72%,rgba(10,10,10,0.3)_100%)] lg:bg-[linear-gradient(90deg,#0A0A0A_0%,#0A0A0A_43%,rgba(10,10,10,0.7)_68%,rgba(10,10,10,0.25)_100%)]" aria-hidden="true"></div>
        <div className="absolute inset-x-0 bottom-0 -z-10 h-44 bg-gradient-to-t from-ink to-transparent" aria-hidden="true"></div>
        <div className="absolute top-1/2 left-[-0.02em] transform -translate-y-1/2 font-barlow-condensed font-black text-transparent pointer-events-none select-none leading-[0.85] tracking-[-0.01em] whitespace-nowrap z-0" style={{ fontSize: 'clamp(200px, 30vw, 420px)', WebkitTextStroke: '1px rgba(255,59,31,0.06)' }}>
          MOVE
        </div>

        <div className="relative z-[2] w-full max-w-[1200px] mx-auto">
          <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-fire mb-7 flex items-center gap-3 animate-fadeUp opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
            <span className="block w-8 h-px bg-fire"></span>
            The Platform for Change
          </p>

          <h1 className="font-barlow-condensed font-black uppercase leading-[0.9] tracking-[-0.01em] mb-9 animate-fadeUp opacity-0" style={{ fontSize: 'clamp(72px, 12vw, 160px)', animationDelay: '0.2s', animationFillMode: 'forwards' }}>
            <span className="text-transparent" style={{ WebkitTextStroke: '2px #F5F0E8' }}>Ideas</span><br />
            <span className="text-fire">Mobilize.</span><br />
            <span className="text-transparent" style={{ WebkitTextStroke: '2px #F5F0E8' }}>Futures</span><br />
            <span className="text-fire">Built.</span>
          </h1>

          <p className="text-[clamp(16px,2vw,20px)] font-light leading-[1.65] max-w-[540px] mb-[52px] animate-fadeUp opacity-0" style={{ color: 'rgba(245,240,232,0.65)', animationDelay: '0.35s', animationFillMode: 'forwards' }}>
            Triggers is where bold ideas find their people, movements find their momentum, and society finds its next chapter. Not tomorrow. Now.
          </p>

          <div className="flex gap-4 items-center flex-wrap animate-fadeUp opacity-0" style={{ animationDelay: '0.5s', animationFillMode: 'forwards' }}>
            <button onClick={onGetStarted} className="font-mono text-xs tracking-[0.1em] uppercase bg-fire text-white px-9 py-4 hover:bg-ember transition-all transform hover:-translate-y-0.5">
              Ignite a Trigger
            </button>
            <button onClick={() => scrollToSection('how')} className="font-mono text-xs tracking-[0.1em] uppercase bg-transparent text-bone px-9 py-4 border hover:border-bone transition-all cursor-pointer" style={{ borderColor: 'rgba(245,240,232,0.25)' }}>
              See How It Works
            </button>
          </div>

          <div className="flex gap-12 mt-20 pt-12 flex-wrap animate-fadeUp opacity-0" style={{ borderTop: '1px solid rgba(245,240,232,0.08)', animationDelay: '0.65s', animationFillMode: 'forwards' }}>
            <div>
              <span className="font-barlow-condensed font-bold text-5xl text-fire leading-none block">14K+</span>
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist mt-1.5 block">Active Triggers</span>
            </div>
            <div>
              <span className="font-barlow-condensed font-bold text-5xl text-fire leading-none block">380K</span>
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist mt-1.5 block">Mobilized</span>
            </div>
            <div>
              <span className="font-barlow-condensed font-bold text-5xl text-fire leading-none block">62</span>
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist mt-1.5 block">Countries</span>
            </div>
            <div>
              <span className="font-barlow-condensed font-bold text-5xl text-fire leading-none block">91%</span>
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist mt-1.5 block">Ideas Executed</span>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-fire py-3.5 overflow-hidden whitespace-nowrap">
        <div className="inline-flex animate-marquee">
          {[...Array(12)].map((_, i) => (
            <span key={i} className="font-barlow-condensed font-bold text-sm tracking-[0.14em] uppercase text-white px-8">
              {i % 6 === 0 && 'Ideas Are Weapons'}
              {i % 6 === 1 && 'Mobilize Now'}
              {i % 6 === 2 && 'Change Is Built, Not Wished'}
              {i % 6 === 3 && 'Every Trigger Counts'}
              {i % 6 === 4 && 'Better Society Tomorrow'}
              {i % 6 === 5 && 'Execution Beats Intention'}
              <span className="px-2" style={{ color: 'rgba(255,255,255,0.4)' }}>◆</span>
            </span>
          ))}
        </div>
      </div>

      <section className="py-[100px] px-6 lg:px-12" style={{ background: '#1A1A1A' }} id="manifesto">
        <div className="max-w-[1200px] mx-auto grid md:grid-cols-2 gap-0">
          <div className="pr-0 md:pr-20 border-b md:border-b-0 md:border-r pb-12 md:pb-0" style={{ borderColor: 'rgba(245,240,232,0.08)' }}>
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
              <span className="block w-6 h-px bg-fire"></span>
              Our Manifesto
            </p>
            <p className="font-barlow-condensed font-bold uppercase leading-[1.05] mb-8" style={{ fontSize: 'clamp(36px, 4vw, 52px)' }}>
              The world doesn't change by <em className="text-fire not-italic">accident.</em> It changes when people <em className="text-fire not-italic">pull the trigger.</em>
            </p>
            <p className="text-base leading-[1.8] max-w-[460px]" style={{ color: 'rgba(245,240,232,0.6)' }}>
              Every breakthrough product — every platform, innovation, solution that changed how we live — started as an idea in someone's mind. The gap between that idea and a launched product has never been tools. It has always been the right people finding each other, building together, and refusing to wait for permission.<br /><br />Triggers closes that gap. We are infrastructure for turning ideas into products — connecting visionaries to builders, concepts to code, prototypes to production.
            </p>
          </div>
          <div className="pl-0 md:pl-20 flex flex-col justify-center pt-12 md:pt-0">
            <div className="flex flex-col">
              {[
                { num: '01', title: 'Ideas Are the Trigger', desc: 'A trigger starts with a single, sharp idea. Anyone can post one. The community amplifies what matters.' },
                { num: '02', title: 'People Are the Force', desc: 'Mobilization tools connect your idea to the builders, advocates, and citizens who will make it real.' },
                { num: '03', title: 'Execution Is the Proof', desc: 'Every Trigger has a public execution trail — milestones, contributors, outcomes. Accountability is built in.' },
                { num: '04', title: 'Society Is the Result', desc: 'We measure success by societal impact — policies changed, lives improved, communities transformed.' }
              ].map((pillar, i) => (
                <div key={i} className="py-7 border-b flex gap-6" style={{ borderColor: 'rgba(245,240,232,0.06)', borderTop: i === 0 ? '1px solid rgba(245,240,232,0.06)' : 'none' }}>
                  <span className="font-barlow-condensed font-bold text-[13px] text-fire tracking-[0.1em] min-w-[28px] pt-0.5">{pillar.num}</span>
                  <div>
                    <p className="font-barlow-condensed font-bold text-xl uppercase tracking-[0.04em] mb-1.5">{pillar.title}</p>
                    <p className="text-[13px] leading-[1.65]" style={{ color: 'rgba(245,240,232,0.5)' }}>{pillar.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink" id="how">
        <div className="max-w-[1200px] mx-auto mb-[72px] flex justify-between items-end gap-10 flex-wrap">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
              <span className="block w-6 h-px bg-fire"></span>
              How It Works
            </p>
            <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em]" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
              From Spark<br />To Fire
            </h2>
          </div>
          <p className="max-w-[320px] text-sm leading-[1.8] self-end" style={{ color: 'rgba(245,240,232,0.45)' }}>
            Four stages turn a thought into a movement that shapes tomorrow's society.
          </p>
        </div>
        <div className="max-w-[1200px] mx-auto grid md:grid-cols-4 gap-0">
          {[
            { num: '01', title: 'Plant the Trigger', desc: 'Submit your idea. Define the problem, the vision, and the change you want to see. Triggers are specific, bold, and actionable.' },
            { num: '02', title: 'Build the Coalition', desc: 'Your Trigger is matched with aligned citizens, experts, organizations, and builders. Rally your force around a shared cause.' },
            { num: '03', title: 'Execute in Public', desc: 'Roadmaps, working groups, timelines, resources. Every action is visible. Progress is tracked. The community holds itself accountable.' },
            { num: '04', title: 'Measure the Change', desc: 'Track real-world impact. Document what changed. Archive what worked so future movements can build on your foundation.' }
          ].map((step, i) => (
            <div key={i} className="p-10 border-l relative hover:bg-[rgba(255,59,31,0.04)] transition-colors" style={{ borderColor: 'rgba(245,240,232,0.06)' }}>
              <span className="font-barlow-condensed font-black text-[80px] leading-none text-transparent mb-6 block" style={{ WebkitTextStroke: '1px rgba(255,59,31,0.2)' }}>
                {step.num}
              </span>
              <p className="font-barlow-condensed font-bold text-[22px] uppercase tracking-[0.04em] mb-3">{step.title}</p>
              <p className="text-[13px] leading-[1.7]" style={{ color: 'rgba(245,240,232,0.5)' }}>{step.desc}</p>
              {i < 3 && <div className="absolute top-10 right-[-1px] w-px h-10 bg-fire"></div>}
            </div>
          ))}
        </div>
      </section>

      <LandingVisualStory />

      <section className="py-[100px] px-6 lg:px-12" style={{ background: '#1A1A1A' }} id="types">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Trigger Types
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-7" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            What Kind<br />of Change?
          </h2>
          <p className="max-w-[480px] text-[15px] leading-[1.8] mt-4 mb-16" style={{ color: 'rgba(245,240,232,0.5)' }}>
            Triggers aren't one-size-fits-all. Choose the format that matches your mission.
          </p>
        </div>
        <div className="max-w-[1200px] mx-auto grid md:grid-cols-3 gap-px" style={{ background: 'rgba(245,240,232,0.06)' }}>
          {[
            { icon: Lightbulb, title: 'Idea Trigger', desc: 'A bold concept that reimagines how things work — civic policy, social systems, urban design, education. Open for community debate and refinement.', tags: ['Policy', 'Innovation', 'Reform'] },
            { icon: Users, title: 'Mobilization Trigger', desc: 'Rally people around a cause. Coordinate action, build coalitions, recruit changemakers, and direct collective energy toward a defined goal.', tags: ['Rally', 'Coalition', 'Action'] },
            { icon: Wrench, title: 'Build Trigger', desc: 'An open-source execution project. Specs, tasks, milestones, and contributors. Build the tool, platform, or product that society needs and does not have yet.', tags: ['Build', 'Open Source', 'Product'] },
            { icon: BookOpen, title: 'Knowledge Trigger', desc: 'Surface-level change without understanding is fragile. Share research, frameworks, playbooks, and data that empower informed action across movements.', tags: ['Research', 'Data', 'Playbook'] },
            { icon: Globe, title: 'Civic Trigger', desc: 'Direct engagement with governance — policy drafts, budget proposals, community advocacy. Bridge the gap between citizens and the institutions that serve them.', tags: ['Governance', 'Policy', 'Civic'] },
            { icon: Zap, title: 'Crisis Trigger', desc: 'When urgency demands speed. Emergency mobilization for disaster response, humanitarian crises, and situations where society needs to act now — not next quarter.', tags: ['Emergency', 'Urgent', 'Response'] }
          ].map((type, i) => (
            <div key={i} className="bg-[#1A1A1A] p-12 relative overflow-hidden hover:bg-[rgba(255,59,31,0.06)] transition-colors group">
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-fire transform scale-x-0 origin-left transition-transform duration-400 group-hover:scale-x-100"></div>
              <div className="w-12 h-12 flex items-center justify-center mb-7" style={{ background: 'rgba(255,59,31,0.1)' }}>
                <type.icon className="w-[22px] h-[22px] text-fire" strokeWidth={1.5} />
              </div>
              <p className="font-barlow-condensed font-bold text-2xl uppercase tracking-[0.04em] mb-3">{type.title}</p>
              <p className="text-[13px] leading-[1.75] mb-6" style={{ color: 'rgba(245,240,232,0.5)' }}>{type.desc}</p>
              <div className="flex flex-wrap gap-1.5">
                {type.tags.map((tag, j) => (
                  <span key={j} className="font-mono text-[9px] tracking-[0.12em] uppercase text-fire px-2.5 py-1 inline-block" style={{ border: '1px solid rgba(255,59,31,0.3)' }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink" id="active">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Active Now
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-16" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            What's<br />Burning
          </h2>
        </div>
        <div className="max-w-[1200px] mx-auto">
          {[
            { num: '001', name: 'Open Transit Data for Major Cities', meta: 'Civic · Lagos, Mumbai, São Paulo · 2,847 mobilized', momentum: 82, badge: 'Rising', badgeClass: 'bg-[rgba(255,59,31,0.15)] text-fire' },
            { num: '002', name: 'Universal Digital ID for Youth Workforce Entry', meta: 'Build · Global · 1,220 contributors', momentum: 67, badge: 'Active', badgeClass: 'bg-[rgba(255,183,3,0.12)] text-spark' },
            { num: '003', name: 'Community-Owned Food Security Index', meta: 'Knowledge · Global · 4,100 mobilized', momentum: 94, badge: 'Rising', badgeClass: 'bg-[rgba(255,59,31,0.15)] text-fire' },
            { num: '004', name: 'Mandate Mental Health in Secondary Schools', meta: 'Mobilization · United Kingdom, Canada · 9,312 mobilized', momentum: 78, badge: 'Active', badgeClass: 'bg-[rgba(255,183,3,0.12)] text-spark' },
            { num: '005', name: 'Decentralized AI Literacy for Public School Teachers', meta: 'Build · Global · 630 contributors', momentum: 41, badge: 'New', badgeClass: 'bg-[rgba(245,240,232,0.08)] text-bone' },
            { num: '006', name: 'Zero-Tolerance Urban Heat Policy Framework', meta: 'Civic · India, Brazil, Indonesia · 3,560 mobilized', momentum: 59, badge: 'Active', badgeClass: 'bg-[rgba(255,183,3,0.12)] text-spark' }
          ].map((trigger, i) => (
            <div
              key={i}
              onClick={() => handleTriggerClick(trigger.num)}
              className="grid gap-6 py-6 border-b cursor-pointer transition-all hover:pl-3 hover:bg-[rgba(255,59,31,0.02)]"
              style={{ gridTemplateColumns: '60px 1fr 140px 120px', borderColor: 'rgba(245,240,232,0.06)' }}
            >
              <span className="font-mono text-[13px] text-mist tracking-[0.06em]">{trigger.num}</span>
              <div>
                <p className="font-barlow-condensed font-bold text-[22px] uppercase tracking-[0.02em] mb-1 hover:text-fire transition-colors">{trigger.name}</p>
                <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-mist">{trigger.meta}</p>
              </div>
              <div className="text-right hidden md:block">
                <div className="h-[3px] mb-1.5" style={{ background: 'rgba(245,240,232,0.1)' }}>
                  <div className="h-full bg-fire transition-all duration-1000" style={{ width: `${trigger.momentum}%` }}></div>
                </div>
                <span className="font-mono text-[10px] text-mist tracking-[0.08em]">{trigger.momentum}% momentum</span>
              </div>
              <span className={`font-mono text-[9px] tracking-[0.12em] uppercase px-3 py-1.5 inline-block self-start hidden md:inline-block ${trigger.badgeClass}`}>
                {trigger.badge}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-ink" id="faq">
        <div className="max-w-[1200px] mx-auto">
          <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-fire mb-4 flex items-center gap-3">
            <span className="block w-6 h-px bg-fire"></span>
            Frequently Asked Questions
          </p>
          <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] mb-16" style={{ fontSize: 'clamp(48px, 6vw, 80px)' }}>
            What You<br />Need to Know
          </h2>
        </div>
        <div className="max-w-[900px] mx-auto">
          {essentialFaqs.map((faq, i) => {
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
        </div>
        <div className="max-w-[900px] mx-auto text-center mt-12">
          <p className="text-sm mb-4" style={{ color: 'rgba(245,240,232,0.5)' }}>
            Have more questions? We've got answers.
          </p>
          <button
            onClick={() => openModal('full-faq')}
            className="font-mono text-[11px] tracking-[0.1em] uppercase text-fire hover:text-ember transition-colors underline cursor-pointer"
          >
            View Complete FAQ
          </button>
        </div>
      </section>

      <section className="py-[100px] px-6 lg:px-12 bg-fire relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-barlow-condensed font-black text-white opacity-[0.06] pointer-events-none select-none leading-none tracking-[-0.02em]" style={{ fontSize: 'clamp(100px, 18vw, 260px)' }}>
          TRIGGERED
        </div>
        <div className="relative z-[2] max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase mb-4 flex items-center gap-3 justify-center" style={{ color: 'rgba(255,255,255,0.7)' }}>
              <span className="block w-6 h-px" style={{ background: 'rgba(255,255,255,0.7)' }}></span>
              Join the Movement
            </p>
            <h2 className="font-barlow-condensed font-black uppercase leading-[0.92] tracking-[-0.01em] text-white mb-5" style={{ fontSize: 'clamp(52px, 8vw, 96px)' }}>
              Ready to<br />Pull the Trigger?
            </h2>
            <p className="text-base md:text-lg leading-[1.65] max-w-[560px] mx-auto" style={{ color: 'rgba(255,255,255,0.75)' }}>
              Join the waitlist to launch your first Trigger and connect with the movements shaping tomorrow.
            </p>
          </div>

          <form onSubmit={handleWaitlistSubmit} className="max-w-2xl mx-auto bg-white p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Smith"
                  required
                  className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors"
                  style={{ background: 'rgba(245,240,232,0.3)' }}
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@example.com"
                  required
                  className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors"
                  style={{ background: 'rgba(245,240,232,0.3)' }}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                I want to join as a *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                required
                className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors"
                style={{ background: 'rgba(245,240,232,0.3)' }}
              >
                <option value="citizen">Citizen - Vote and support ideas</option>
                <option value="builder">Builder - Execute and build projects</option>
                <option value="executive">Executive - Fund and sponsor initiatives</option>
                <option value="trigger_owner">Trigger Owner - Lead movements</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                  Organization (Optional)
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Company or Institution"
                  className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors"
                  style={{ background: 'rgba(245,240,232,0.3)' }}
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                  Referral Code (Optional)
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="TRIGGER2025"
                  className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors"
                  style={{ background: 'rgba(245,240,232,0.3)' }}
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block font-mono text-[10px] tracking-[0.1em] uppercase text-ink mb-2">
                Why do you want to join? (Optional)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Share your vision for change..."
                rows={3}
                className="w-full px-4 py-3 text-sm outline-none border border-[rgba(10,10,10,0.15)] focus:border-fire transition-colors resize-none"
                style={{ background: 'rgba(245,240,232,0.3)' }}
              />
            </div>

            {submitMessage && (
              <div
                className={`mb-4 px-4 py-3 text-sm ${
                  submitMessage.type === 'success'
                    ? 'bg-green-100 text-green-800 border border-green-300'
                    : 'bg-red-100 text-red-800 border border-red-300'
                }`}
              >
                {submitMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-ink text-white font-mono text-[11px] tracking-[0.1em] uppercase px-7 py-4 hover:bg-[#1A1A1A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Get Early Access'}
            </button>

            <p className="text-center mt-4 text-xs" style={{ color: 'rgba(10,10,10,0.6)' }}>
              By submitting, you agree to our Terms of Service and Community Guidelines.
            </p>
          </form>
        </div>
      </section>

      <section className="py-16 px-6 lg:px-12 bg-smoke">
        <div className="max-w-4xl mx-auto">
          <div className="border-l-4 border-fire pl-6">
            <h3 className="font-barlow-condensed font-bold text-2xl uppercase text-bone mb-4 tracking-wide">
              Our Commitment to Peaceful Innovation
            </h3>
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(245,240,232,0.7)' }}>
              Triggers is a platform for lawful, peaceful, and constructive change. We believe in the power of ideas to transform society through legitimate democratic processes, community collaboration, and responsible execution.
            </p>
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(245,240,232,0.7)' }}>
              <strong className="text-bone">We strictly prohibit:</strong> Any content or activities involving violence, terrorism, illegal acts, harassment, hate speech, or attempts to cause harm. All civic innovation on this platform must occur through lawful and peaceful processes that respect human rights and democratic institutions.
            </p>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(245,240,232,0.7)' }}>
              By using this platform, you agree to our commitment to building a better future through ethical, responsible, and constructive means. Read our full <button onClick={() => openModal('community-guidelines')} className="text-fire underline hover:text-ember transition-colors cursor-pointer">Community Guidelines</button> and <button onClick={() => openModal('terms')} className="text-fire underline hover:text-ember transition-colors cursor-pointer">Terms of Service</button>.
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-ink px-6 lg:px-12 py-[60px] pb-10" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
        <div className="flex flex-col lg:flex-row justify-between mb-12 gap-10">
          <div>
            <div className="mb-4">
              <img src="/image.png" alt="TRIGGERS" className="h-12" />
            </div>
            <p className="text-[13px] text-mist leading-[1.6] max-w-[260px] mb-5">
              Infrastructure for the future. Ideas, people, and execution — for a better society.
            </p>
            <div className="flex items-center gap-3">
              <a href="https://twitter.com/triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Twitter className="w-4 h-4" />
              </a>
              <a href="https://linkedin.com/company/triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Linkedin className="w-4 h-4" />
              </a>
              <a href="https://facebook.com/triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Facebook className="w-4 h-4" />
              </a>
              <a href="https://instagram.com/triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Instagram className="w-4 h-4" />
              </a>
              <a href="https://youtube.com/@triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Youtube className="w-4 h-4" />
              </a>
              <a href="https://github.com/triggers" target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center text-mist hover:text-fire hover:bg-[rgba(255,59,31,0.1)] transition-all" style={{ border: '1px solid rgba(245,240,232,0.15)' }}>
                <Github className="w-4 h-4" />
              </a>
            </div>
          </div>
          <div className="flex gap-16 flex-wrap">
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Platform</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><button onClick={() => scrollToSection('how')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">How It Works</button></li>
                <li><button onClick={() => scrollToSection('types')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Trigger Types</button></li>
                <li><button onClick={() => openModal('pricing')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Pricing</button></li>
                <li><a href="/api" className="text-[13px] text-mist hover:text-bone transition-colors">API Documentation</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Movement</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><button onClick={() => scrollToSection('active')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Active Triggers</button></li>
                <li><button onClick={() => openModal('success-stories')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Success Stories</button></li>
                <li><button onClick={() => openModal('leaderboard')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Leaderboard</button></li>
                <li><button onClick={() => openModal('community')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Community</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Company</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><button onClick={() => scrollToSection('manifesto')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Manifesto</button></li>
                <li><a href="/about" className="text-[13px] text-mist hover:text-bone transition-colors">About</a></li>
                <li><button onClick={() => openModal('careers')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Careers</button></li>
                <li><button onClick={() => openModal('press')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Press</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-[0.14em] uppercase text-fire mb-4">Legal</h4>
              <ul className="flex flex-col gap-2.5 list-none">
                <li><button onClick={() => openModal('terms')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Terms of Service</button></li>
                <li><button onClick={() => openModal('community-guidelines')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Community Guidelines</button></li>
                <li><button onClick={() => openModal('responsible-innovation')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Responsible Innovation</button></li>
                <li><button onClick={() => openModal('ai-safety')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">AI Safety Policy</button></li>
                <li><button onClick={() => openModal('global-compliance')} className="text-[13px] text-mist hover:text-bone transition-colors cursor-pointer">Global Compliance</button></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4" style={{ borderTop: '1px solid rgba(245,240,232,0.06)' }}>
          <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
            © 2025 Triggers Platform. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
              Built for a better tomorrow.
            </p>
            <span style={{ color: 'rgba(140,140,140,0.3)' }}>|</span>
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase" style={{ color: 'rgba(140,140,140,0.5)' }}>
              Follow us for updates
            </p>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black opacity-80"></div>
          <div
            className="relative bg-ink max-w-3xl w-full max-h-[80vh] overflow-y-auto p-8 md:p-12"
            onClick={(e) => e.stopPropagation()}
            style={{ border: '1px solid rgba(255,59,31,0.3)' }}
          >
            <button
              onClick={closeModal}
              className="absolute top-6 right-6 text-mist hover:text-fire transition-colors"
            >
              <X size={24} />
            </button>

            <div className="pr-8">
              {activeModal === 'terms' && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">Terms of Service</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    These Terms of Service govern your use of the Triggers platform. By accessing or using our services, you agree to be bound by these terms.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">1. Acceptable Use</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    You agree to use Triggers only for lawful, peaceful, and constructive purposes. Any content or activities involving violence, terrorism, illegal acts, harassment, or hate speech are strictly prohibited.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">2. User Responsibilities</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Users are responsible for the content they post and the movements they create. All civic innovation must occur through legitimate democratic processes that respect human rights and institutions.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">3. Privacy & Data</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    We respect your privacy and handle your data in accordance with applicable laws. Your participation in Triggers is transparent to the community while protecting your personal information.
                  </p>
                </>
              )}

              {activeModal === 'community-guidelines' && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">Community Guidelines</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Our community is built on respect, collaboration, and constructive change. These guidelines ensure a safe and productive environment for all.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">Be Respectful</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Treat all community members with respect. Harassment, hate speech, discrimination, and personal attacks are not tolerated.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">Stay Peaceful</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    All movements must be peaceful and lawful. Content advocating violence, illegal activities, or harm to others will be removed and may result in account suspension.
                  </p>
                  <h3 className="font-barlow-condensed font-bold text-xl uppercase mb-3 mt-6">Build Together</h3>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Collaboration is key. Share knowledge, support others, and work together to create positive change. Constructive criticism is welcome; destructive behavior is not.
                  </p>
                </>
              )}

              {activeModal === 'responsible-innovation' && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">Responsible Innovation</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Innovation must be responsible, ethical, and in service of the greater good. We are committed to ensuring all movements on our platform advance society through legitimate means.
                  </p>
                </>
              )}

              {activeModal === 'ai-safety' && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">AI Safety Policy</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    We integrate AI responsibly, with safeguards to prevent misuse and ensure transparency in how algorithms influence content visibility and recommendations.
                  </p>
                </>
              )}

              {activeModal === 'global-compliance' && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">Global Compliance</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    Triggers operates in compliance with international laws and regulations. We respect local jurisdictions while maintaining our commitment to peaceful, constructive change worldwide.
                  </p>
                </>
              )}

              {!['terms', 'community-guidelines', 'responsible-innovation', 'ai-safety', 'global-compliance'].includes(activeModal) && (
                <>
                  <h2 className="font-barlow-condensed font-black text-4xl uppercase mb-6 text-fire">Coming Soon</h2>
                  <p className="text-sm leading-relaxed mb-4 text-mist">
                    This section is currently under development. Check back soon for updates.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 28s linear infinite;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(32px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeUp {
          animation: fadeUp 0.7s ease both;
        }
      `}</style>
    </div>
  );
}
