import { Building2, Mail, Globe, MapPin } from 'lucide-react';
import StatusBadge from './StatusBadge';

interface PartnerProfileCardProps {
  partner: any;
  onSelect?: (partner: any) => void;
}

export default function PartnerProfileCard({ partner, onSelect }: PartnerProfileCardProps) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-5 hover:bg-slate-800/30 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">{partner.name}</h3>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            <span className="rounded-full bg-slate-800/50 px-3 py-1 text-xs text-slate-300 border border-slate-700/30">
              {partner.partner_type}
            </span>
            {partner.active && (
              <StatusBadge status="approved" />
            )}
            {partner.onboarding_status && (
              <span className="rounded-full bg-slate-800/50 px-3 py-1 text-xs text-slate-300 border border-slate-700/30">
                {partner.onboarding_status}
              </span>
            )}
          </div>

          {partner.focus_areas && partner.focus_areas.length > 0 && (
            <div className="mb-2">
              <p className="text-xs text-slate-500 mb-1">Focus Areas</p>
              <div className="flex flex-wrap gap-1">
                {partner.focus_areas.map((area: string, idx: number) => (
                  <span
                    key={idx}
                    className="rounded bg-blue-500/10 px-2 py-0.5 text-xs text-blue-300"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(partner.regions?.length > 0 || partner.countries?.length > 0) && (
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
              <MapPin className="w-4 h-4" />
              <span>
                {[...(partner.regions || []), ...(partner.countries || [])].join(', ')}
              </span>
            </div>
          )}

          {partner.contact_email && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Mail className="w-4 h-4" />
              <span>{partner.contact_email}</span>
            </div>
          )}

          {partner.website && (
            <div className="flex items-center gap-2 text-sm text-slate-400 mt-1">
              <Globe className="w-4 h-4" />
              <a
                href={partner.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                {partner.website}
              </a>
            </div>
          )}
        </div>

        {onSelect && (
          <button
            onClick={() => onSelect(partner)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            View Details
          </button>
        )}
      </div>
    </div>
  );
}
