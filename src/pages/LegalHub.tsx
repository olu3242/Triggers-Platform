import { FileText, Shield, Brain, Globe, AlertTriangle, Users, Handshake, Code, Database } from 'lucide-react';

interface LegalDocument {
  key: string;
  title: string;
  description: string;
  icon: typeof FileText;
  category: 'Core' | 'Policy' | 'Partner';
  path: string;
}

const legalDocuments: LegalDocument[] = [
  {
    key: 'terms',
    title: 'Terms of Service',
    description: 'Platform usage terms, user rights, and responsibilities',
    icon: FileText,
    category: 'Core',
    path: '/legal/terms',
  },
  {
    key: 'community',
    title: 'Community Guidelines',
    description: 'Standards for respectful, lawful, and constructive participation',
    icon: Users,
    category: 'Core',
    path: '/legal/community-guidelines',
  },
  {
    key: 'warranty',
    title: 'Warranty & Disclaimers',
    description: 'Platform disclaimers and limitation of warranties',
    icon: AlertTriangle,
    category: 'Core',
    path: '/legal/warranty-disclaimer',
  },
  {
    key: 'responsible_innovation',
    title: 'Responsible Innovation Policy',
    description: 'Guidelines for ethical, lawful, and accountable innovation',
    icon: Shield,
    category: 'Policy',
    path: '/legal/responsible-innovation',
  },
  {
    key: 'ai_safety',
    title: 'AI Safety Policy',
    description: 'AI usage standards, oversight, and safety requirements',
    icon: Brain,
    category: 'Policy',
    path: '/legal/ai-safety-policy',
  },
  {
    key: 'global_compliance',
    title: 'Global Compliance Policy',
    description: 'Legal compliance, sanctions, and anti-corruption standards',
    icon: Globe,
    category: 'Policy',
    path: '/legal/global-compliance',
  },
  {
    key: 'sponsor_terms',
    title: 'Sponsor Terms',
    description: 'Terms for sponsors and funding organizations',
    icon: Handshake,
    category: 'Partner',
    path: '/legal/sponsor-terms',
  },
  {
    key: 'partner_terms',
    title: 'Partner Terms',
    description: 'Terms for partners and collaborators',
    icon: Users,
    category: 'Partner',
    path: '/legal/partner-terms',
  },
  {
    key: 'ide_access',
    title: 'IDE Access Terms',
    description: 'Terms for connecting code repositories and IDE access',
    icon: Code,
    category: 'Partner',
    path: '/legal/ide-access-terms',
  },
  {
    key: 'api_safe_use',
    title: 'API Safe Use Terms',
    description: 'Terms for API access and integration usage',
    icon: Database,
    category: 'Partner',
    path: '/legal/api-safe-use',
  },
];

export function LegalHub() {
  const categories: Array<'Core' | 'Policy' | 'Partner'> = ['Core', 'Policy', 'Partner'];

  const handleDocumentClick = (path: string) => {
    console.log('Navigate to:', path);
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">Legal & Policy Hub</h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Trust requires clear standards. Access all TRIGGERS legal documents, policies, and
            guidelines.
          </p>
        </div>

        <div className="mb-12 bg-blue-900/20 border border-blue-700/30 rounded-lg p-6">
          <div className="flex gap-4">
            <Shield className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Platform Commitment</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                TRIGGERS uses the word "Trigger" to mean a lawful, constructive initiative or
                coordinated workflow — never violence, terrorism, extremism, or unlawful action.
                All platform activities must comply with our legal and ethical standards.
              </p>
            </div>
          </div>
        </div>

        {categories.map((category) => (
          <div key={category} className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6">{category} Legal Documents</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {legalDocuments
                .filter((doc) => doc.category === category)
                .map((doc) => {
                  const Icon = doc.icon;
                  return (
                    <button
                      key={doc.key}
                      onClick={() => handleDocumentClick(doc.path)}
                      className="bg-slate-900 border border-slate-800 rounded-lg p-6 text-left hover:border-slate-700 hover:bg-slate-800/50 transition-all group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="bg-slate-800 rounded-lg p-3 group-hover:bg-slate-700 transition-colors">
                          <Icon className="w-6 h-6 text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-blue-400 transition-colors">
                            {doc.title}
                          </h3>
                          <p className="text-sm text-slate-400">{doc.description}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}

        <div className="mt-12 text-center">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-8">
            <h3 className="text-xl font-semibold text-white mb-3">Questions or Concerns?</h3>
            <p className="text-slate-400 mb-6">
              For legal inquiries, policy clarifications, or compliance questions, contact our
              team.
            </p>
            <a
              href="mailto:legal@triggers.example"
              className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Contact Legal Team
            </a>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500">
            All legal documents are effective as of March 15, 2026 unless otherwise noted.
          </p>
        </div>
      </div>
    </div>
  );
}