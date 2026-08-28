import { Building2, Globe, MapPin } from 'lucide-react';

interface Sponsor {
  id: string;
  sponsor_name: string;
  sponsor_type: string;
  contact_name: string | null;
  contact_email: string | null;
  website: string | null;
  country: string | null;
  region: string | null;
  description: string | null;
  status: string;
}

interface Props {
  sponsor: Sponsor;
}

const sponsorTypeLabels: Record<string, string> = {
  funding_sponsor: 'Funding Sponsor',
  strategic_sponsor: 'Strategic Sponsor',
  enablement_sponsor: 'Enablement Sponsor',
  venture_build_sponsor: 'Venture Build Sponsor',
};

const sponsorTypeColors: Record<string, string> = {
  funding_sponsor: 'bg-green-500/20 text-green-300',
  strategic_sponsor: 'bg-blue-500/20 text-blue-300',
  enablement_sponsor: 'bg-purple-500/20 text-purple-300',
  venture_build_sponsor: 'bg-orange-500/20 text-orange-300',
};

export function SponsorProfileCard({ sponsor }: Props) {
  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center">
            <Building2 className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white">{sponsor.sponsor_name}</h3>
            <span className={`inline-block px-2 py-1 rounded text-xs font-medium mt-2 ${sponsorTypeColors[sponsor.sponsor_type] || 'bg-slate-600 text-slate-300'}`}>
              {sponsorTypeLabels[sponsor.sponsor_type] || sponsor.sponsor_type}
            </span>
          </div>
        </div>
      </div>

      {sponsor.description && (
        <p className="text-slate-300 mb-4">{sponsor.description}</p>
      )}

      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
        {sponsor.country && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <MapPin className="w-4 h-4" />
            <span>{sponsor.country}</span>
          </div>
        )}
        {sponsor.website && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Globe className="w-4 h-4" />
            <a href={sponsor.website} target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors">
              Website
            </a>
          </div>
        )}
      </div>

      {sponsor.contact_name && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <p className="text-sm text-slate-400">Contact: <span className="text-white">{sponsor.contact_name}</span></p>
          {sponsor.contact_email && (
            <p className="text-sm text-slate-400 mt-1">
              <a href={`mailto:${sponsor.contact_email}`} className="text-blue-400 hover:underline">{sponsor.contact_email}</a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
