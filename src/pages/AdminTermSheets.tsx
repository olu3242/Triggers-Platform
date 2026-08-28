import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TermSheetSummaryCard } from '../components/sponsorship/TermSheetSummaryCard';
import { TermTemplateCard } from '../components/sponsorship/TermTemplateCard';
import { FileText, Plus, X } from 'lucide-react';

export function AdminTermSheets() {
  const [termSheets, setTermSheets] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [commitments, setCommitments] = useState<any[]>([]);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedCommitment, setSelectedCommitment] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [activationFee, setActivationFee] = useState('0');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [sheetsRes, templatesRes, commitmentsRes] = await Promise.all([
      supabase
        .from('sponsorship_term_sheets')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('sponsorship_term_templates')
        .select('*')
        .eq('active', true)
        .order('template_name'),
      supabase
        .from('sponsorship_commitments')
        .select('*, sponsorship_programs(program_name)')
        .in('status', ['pending', 'active'])
        .order('created_at', { ascending: false }),
    ]);

    setTermSheets(sheetsRes.data || []);
    setTemplates(templatesRes.data || []);
    setCommitments(commitmentsRes.data || []);
    setLoading(false);
  };

  const handleGenerate = async () => {
    if (!selectedCommitment || !selectedTemplate) return;

    setGenerating(true);

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sponsorship-term-sheet`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment_id: selectedCommitment,
        template_key: selectedTemplate,
        activation_fee: parseFloat(activationFee) || 0,
      }),
    });

    const result = await response.json();
    if (result.ok) {
      setShowGenerateModal(false);
      setSelectedCommitment('');
      setSelectedTemplate('');
      setActivationFee('0');
      fetchData();
    }

    setGenerating(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Loading term sheets...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-400" />
              Term Sheet Management
            </h1>
            <p className="text-slate-400 mt-2">
              Generate and manage sponsorship term sheets
            </p>
          </div>
          <button
            onClick={() => setShowGenerateModal(true)}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Generate Term Sheet
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Total Term Sheets</h3>
            <p className="text-3xl font-bold text-white">{termSheets.length}</p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Pending Approval</h3>
            <p className="text-3xl font-bold text-yellow-400">
              {termSheets.filter(s => s.status === 'pending_approval' || s.status === 'draft').length}
            </p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Issued</h3>
            <p className="text-3xl font-bold text-green-400">
              {termSheets.filter(s => s.status === 'issued').length}
            </p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Term Sheets</h2>
          {termSheets.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No term sheets generated yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {termSheets.map((sheet) => (
                <TermSheetSummaryCard
                  key={sheet.id}
                  termSheet={sheet}
                  onClick={() => window.location.href = `/admin/term-sheets/${sheet.id}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showGenerateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Generate Term Sheet</h3>
              <button
                onClick={() => setShowGenerateModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Select Commitment
                </label>
                <select
                  value={selectedCommitment}
                  onChange={(e) => setSelectedCommitment(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a commitment...</option>
                  {commitments.map((commitment) => (
                    <option key={commitment.id} value={commitment.id}>
                      {commitment.title} ({commitment.sponsorship_programs?.program_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-3">
                  Select Template
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templates.map((template) => (
                    <TermTemplateCard
                      key={template.id}
                      template={template}
                      selected={selectedTemplate === template.template_key}
                      onClick={() => setSelectedTemplate(template.template_key)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Activation Fee (USD)
                </label>
                <input
                  type="number"
                  value={activationFee}
                  onChange={(e) => setActivationFee(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-700 flex gap-3">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerate}
                disabled={!selectedCommitment || !selectedTemplate || generating}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
