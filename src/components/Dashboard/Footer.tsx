import { Zap } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-charcoal border-t border-steel mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="mb-4">
              <img src="/image.png" alt="TRIGGERS" className="h-10" />
            </div>
            <p className="text-sm text-dim font-barlow">
              Accelerating global innovation through collaborative trigger networks
            </p>
          </div>

          <div>
            <h4 className="text-sm font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-4">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-dim font-barlow">
              <li>
                <a href="/faq" className="hover:text-fire transition-colors">
                  FAQ
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Trigger Types
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  API
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-4">
              Community
            </h4>
            <ul className="space-y-2 text-sm text-dim font-barlow">
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Movement
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Success Stories
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Leaderboard
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Community Guidelines
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-4">
              Legal
            </h4>
            <ul className="space-y-2 text-sm text-dim font-barlow">
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  Responsible Innovation
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-fire transition-colors">
                  AI Safety Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-steel">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-xs text-dim font-mono">
              {currentYear} TRIGGERS. Building the future of innovation infrastructure.
            </p>
            <div className="flex space-x-6 text-xs text-dim font-barlow">
              <a href="#" className="hover:text-fire transition-colors">
                About
              </a>
              <a href="#" className="hover:text-fire transition-colors">
                Careers
              </a>
              <a href="#" className="hover:text-fire transition-colors">
                Press
              </a>
              <a href="#" className="hover:text-fire transition-colors">
                Contact
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
