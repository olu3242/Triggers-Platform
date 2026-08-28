import { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface LegalPageLayoutProps {
  title: string;
  effectiveDate?: string;
  children: ReactNode;
  onBack?: () => void;
}

export function LegalPageLayout({
  title,
  effectiveDate,
  children,
  onBack,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Legal Hub
          </button>
        )}

        <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900/30 to-slate-900 p-8 border-b border-slate-800">
            <h1 className="text-3xl font-bold text-white mb-2">{title}</h1>
            {effectiveDate && (
              <p className="text-sm text-slate-400">Effective Date: {effectiveDate}</p>
            )}
          </div>

          <div className="p-8 prose prose-invert prose-slate max-w-none">
            {children}
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500">
            TRIGGERS uses the word "Trigger" to mean a lawful, constructive initiative or
            coordinated workflow — never violence, terrorism, extremism, or unlawful action.
          </p>
        </div>
      </div>
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
      <div className="space-y-4 text-slate-300">{children}</div>
    </section>
  );
}

export function LegalSubsection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-6">
      <h3 className="text-xl font-semibold text-white mb-3">{title}</h3>
      <div className="space-y-3 text-slate-300">{children}</div>
    </div>
  );
}

export function LegalList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc list-inside space-y-2 text-slate-300 ml-4">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}