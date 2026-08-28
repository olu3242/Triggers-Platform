import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { usePartners } from '../../hooks/usePartners';
import { useRouting } from '../../hooks/useRouting';
import PartnerProfileCard from './PartnerProfileCard';
import RoutingMatchesTable from './RoutingMatchesTable';
import { LoadingSpinner } from '../shared/LoadingSpinner';

export default function PartnersManagement() {
  const { partners, loading: partnersLoading } = usePartners();
  const { routingMatches, loading: routingLoading } = useRouting();
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);

  const partnerMatches = selectedPartner
    ? routingMatches.filter((m) => m.partner_id === selectedPartner.id)
    : [];

  if (partnersLoading || routingLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-blue-400" />
            <div>
              <h1 className="text-2xl font-bold text-white">Partners Management</h1>
              <p className="text-sm text-slate-400 mt-1">
                Manage partner profiles, onboarding, and routing opportunities
              </p>
            </div>
          </div>
          <button className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
            <Plus className="w-4 h-4" />
            Add Partner
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Partner Profiles</h2>
          {partners.length === 0 ? (
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-8 text-center">
              <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">No partners yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {partners.map((partner) => (
                <PartnerProfileCard
                  key={partner.id}
                  partner={partner}
                  onSelect={setSelectedPartner}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            {selectedPartner ? `${selectedPartner.name} - Routing Matches` : 'Select a Partner'}
          </h2>
          {selectedPartner && (
            <RoutingMatchesTable matches={partnerMatches} partners={partners} />
          )}
        </div>
      </div>
    </div>
  );
}
