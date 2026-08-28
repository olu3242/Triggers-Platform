import { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, Zap, Users, Target, TrendingUp, Shield, Globe } from 'lucide-react';
import { Navbar } from '../Dashboard/Navbar';
import { Footer } from '../Dashboard/Footer';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

const faqs: FAQItem[] = [
  {
    category: 'General Questions',
    question: 'What is TRIGGERS?',
    answer: 'TRIGGERS is an innovation infrastructure platform designed to turn ideas into real-world impact. It connects ideas, people, and execution by enabling builders to propose solutions, collaborate in squads, and launch projects that address real-world challenges.',
  },
  {
    category: 'General Questions',
    question: 'What does "Trigger" mean?',
    answer: 'A Trigger is an idea that has gained enough community support and impact validation to become an active project on the platform. When an idea receives strong community votes, a high impact score, and builder interest, it becomes a Trigger, meaning the project is ready to move into execution.',
  },
  {
    category: 'General Questions',
    question: 'Who is TRIGGERS for?',
    answer: 'TRIGGERS is built for innovators, developers, researchers, entrepreneurs, universities, governments, and organizations solving global problems. Anyone who wants to build solutions to real-world challenges can participate.',
  },
  {
    category: 'Platform Questions',
    question: 'How does TRIGGERS work?',
    answer: 'The platform follows a simple process: Submit Idea → AI evaluates impact → Community votes → Idea becomes a Trigger → Builders form squads → Projects are executed. This workflow ensures that the best ideas gain momentum and real-world execution.',
  },
  {
    category: 'Platform Questions',
    question: 'What is the Idea Marketplace?',
    answer: 'The Idea Marketplace is where users explore and vote on ideas submitted by the community. Builders can submit new ideas, discover innovation opportunities, and support ideas they believe in. Ideas that gain traction can become Triggers.',
  },
  {
    category: 'Platform Questions',
    question: 'What is AI Impact Scoring?',
    answer: 'TRIGGERS uses artificial intelligence to evaluate ideas based on potential social impact, feasibility, and scalability. This scoring system helps identify ideas that have the highest potential for real-world success.',
  },
  {
    category: 'Platform Questions',
    question: 'What are Squads?',
    answer: 'A Squad is a team of builders collaborating on a Trigger. Squads may include engineers, designers, researchers, policy experts, and entrepreneurs. Squads work together to turn the Trigger into a real project or solution.',
  },
  {
    category: 'Builder Questions',
    question: 'How do I join TRIGGERS?',
    answer: 'You can join by creating an account on the platform and completing your builder profile. Once registered, you can submit ideas, vote on projects, join squads, and collaborate with other builders.',
  },
  {
    category: 'Builder Questions',
    question: 'Do I need to be a developer to participate?',
    answer: 'No. TRIGGERS welcomes people from many backgrounds, including engineers, designers, educators, policy experts, entrepreneurs, and students. Innovation requires diverse perspectives.',
  },
  {
    category: 'Builder Questions',
    question: 'What is the Builder Reputation Score?',
    answer: 'The reputation score reflects a builder\'s contributions to the platform. You earn reputation by submitting ideas, contributing to triggers, completing milestones, and helping projects succeed. Higher reputation increases your influence within the ecosystem.',
  },
  {
    category: 'Funding Questions',
    question: 'Can projects receive funding on TRIGGERS?',
    answer: 'Yes. TRIGGERS supports multiple funding pathways: innovation grants, sponsorships, community funding, and organizational partnerships. This helps promising triggers move from concept to deployment.',
  },
  {
    category: 'Funding Questions',
    question: 'Can organizations sponsor challenges?',
    answer: 'Yes. Organizations can publish innovation challenges that invite the community to propose solutions to specific problems. Builders can then submit ideas and form squads to solve these challenges.',
  },
  {
    category: 'Collaboration Questions',
    question: 'How do I find collaborators?',
    answer: 'You can discover collaborators through builder profiles, the squad system, community activity feeds, and the platform\'s discovery tools. TRIGGERS is designed to help builders connect and collaborate globally.',
  },
  {
    category: 'Collaboration Questions',
    question: 'What is the Activity Feed?',
    answer: 'The activity feed shows real-time updates from across the platform, including new ideas submitted, triggers activated, squads formed, and funding milestones reached. This helps the community stay connected to ongoing innovation.',
  },
  {
    category: 'Knowledge & Learning',
    question: 'What is the TRIGGERS Knowledge Engine?',
    answer: 'The Knowledge Engine captures insights from successful triggers and converts them into lessons learned, innovation playbooks, and best practices. This ensures knowledge from past projects benefits future builders.',
  },
  {
    category: 'Safety & Governance',
    question: 'How does TRIGGERS ensure responsible innovation?',
    answer: 'TRIGGERS follows strict policies to ensure that projects are developed responsibly. The platform prohibits violence or harmful activities, attempts to destabilize governments or public institutions, and misuse of AI or emerging technologies. Builders must adhere to our Community Guidelines and Responsible Innovation policy.',
  },
  {
    category: 'Safety & Governance',
    question: 'How are disputes or violations handled?',
    answer: 'The platform includes moderation tools that allow the community and administrators to report harmful content, review violations, and suspend accounts if necessary. These measures help maintain a safe and productive environment.',
  },
  {
    category: 'Technical Questions',
    question: 'Is there an API for developers?',
    answer: 'Yes. TRIGGERS provides an API that allows developers to integrate platform data and functionality into their applications. The API enables access to triggers, ideas, builder profiles, and innovation metrics.',
  },
  {
    category: 'Technical Questions',
    question: 'Is the platform open for integrations?',
    answer: 'Yes. TRIGGERS is designed as an extensible platform that can integrate with research institutions, innovation programs, funding organizations, and public sector initiatives.',
  },
  {
    category: 'Community Questions',
    question: 'Is TRIGGERS a global platform?',
    answer: 'Yes. TRIGGERS is designed to support builders and innovation communities around the world. Our goal is to create a global ecosystem where ideas and collaboration drive meaningful change.',
  },
  {
    category: 'Community Questions',
    question: 'How can I contribute to the TRIGGERS movement?',
    answer: 'You can contribute by submitting ideas, collaborating on triggers, sharing knowledge, mentoring builders, and sponsoring innovation challenges. Together, we can build solutions that shape the future.',
  },
];

const categories = [
  { name: 'General Questions', icon: HelpCircle },
  { name: 'Platform Questions', icon: Zap },
  { name: 'Builder Questions', icon: Users },
  { name: 'Funding Questions', icon: TrendingUp },
  { name: 'Collaboration Questions', icon: Target },
  { name: 'Knowledge & Learning', icon: Globe },
  { name: 'Safety & Governance', icon: Shield },
  { name: 'Technical Questions', icon: Target },
  { name: 'Community Questions', icon: Users },
];

export function FAQ() {
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const toggleItem = (index: number) => {
    const newOpenItems = new Set(openItems);
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index);
    } else {
      newOpenItems.add(index);
    }
    setOpenItems(newOpenItems);
  };

  const filteredFAQs = selectedCategory
    ? faqs.filter((faq) => faq.category === selectedCategory)
    : faqs;

  const groupedFAQs = filteredFAQs.reduce((acc, faq) => {
    if (!acc[faq.category]) {
      acc[faq.category] = [];
    }
    acc[faq.category].push(faq);
    return acc;
  }, {} as Record<string, FAQItem[]>);

  return (
    <div className="min-h-screen bg-ink">
      <Navbar
        currentView="faq"
        onNavigate={(view) => {
          window.location.href = view === 'dashboard' ? '/' : `/${view}`;
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-fire/10 rounded-full mb-6">
            <HelpCircle className="h-8 w-8 text-fire" />
          </div>
          <h1 className="text-5xl font-barlow-condensed font-bold text-bone uppercase tracking-wide mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-xl text-mist max-w-3xl mx-auto font-barlow">
            Everything you need to know about TRIGGERS and how we're building the infrastructure for global innovation
          </p>
        </div>

        <div className="mb-12 flex flex-wrap gap-3 justify-center">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-lg font-barlow-condensed font-bold uppercase tracking-wide transition-all ${
              selectedCategory === null
                ? 'bg-fire text-ink'
                : 'bg-charcoal text-mist hover:bg-steel'
            }`}
          >
            All Questions
          </button>
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-barlow-condensed font-bold uppercase tracking-wide transition-all ${
                  selectedCategory === cat.name
                    ? 'bg-fire text-ink'
                    : 'bg-charcoal text-mist hover:bg-steel'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{cat.name}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-8">
          {Object.entries(groupedFAQs).map(([category, items]) => {
            const categoryInfo = categories.find((c) => c.name === category);
            const Icon = categoryInfo?.icon || HelpCircle;

            return (
              <div key={category} className="bg-charcoal border border-steel rounded-lg overflow-hidden">
                <div className="bg-steel p-4 border-b border-steel">
                  <div className="flex items-center space-x-3">
                    <Icon className="h-6 w-6 text-fire" />
                    <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                      {category}
                    </h2>
                  </div>
                </div>

                <div className="divide-y divide-steel">
                  {items.map((faq) => {
                    const globalIndex = faqs.indexOf(faq);
                    const isOpen = openItems.has(globalIndex);

                    return (
                      <div key={globalIndex} className="p-6">
                        <button
                          onClick={() => toggleItem(globalIndex)}
                          className="w-full flex items-start justify-between text-left group"
                        >
                          <h3 className="text-lg font-barlow font-semibold text-bone group-hover:text-fire transition-colors pr-8">
                            {faq.question}
                          </h3>
                          {isOpen ? (
                            <ChevronUp className="h-6 w-6 text-fire flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-6 w-6 text-dim group-hover:text-fire transition-colors flex-shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="mt-4 pl-4 border-l-2 border-fire">
                            <p className="text-mist font-barlow leading-relaxed">{faq.answer}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-16 bg-gradient-to-r from-fire/10 to-ember/10 border border-fire/20 rounded-lg p-8 text-center">
          <h2 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wide mb-4">
            The Vision Behind TRIGGERS
          </h2>
          <blockquote className="text-xl text-mist font-barlow italic mb-6 max-w-3xl mx-auto">
            "The world does not lack ideas. It lacks the infrastructure to turn ideas into reality."
          </blockquote>
          <p className="text-lg text-bone font-barlow mb-8 max-w-2xl mx-auto">
            TRIGGERS exists to build that infrastructure.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/"
              className="inline-flex items-center justify-center px-8 py-4 bg-fire text-ink hover:bg-ember transition-all font-barlow-condensed font-bold uppercase tracking-wider"
            >
              Get Started
            </a>
            <a
              href="/signup"
              className="inline-flex items-center justify-center px-8 py-4 bg-transparent border-2 border-fire text-fire hover:bg-fire/10 transition-all font-barlow-condensed font-bold uppercase tracking-wider"
            >
              Join the Movement
            </a>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
