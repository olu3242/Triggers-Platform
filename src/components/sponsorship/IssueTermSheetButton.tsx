import { useState } from 'react';
import { Send, CheckCircle } from 'lucide-react';

interface Props {
  termSheetId: string;
  status: string;
  onIssue: () => Promise<void>;
}

export function IssueTermSheetButton({ termSheetId, status, onIssue }: Props) {
  const [processing, setProcessing] = useState(false);
  const [issued, setIssued] = useState(status === 'issued');

  const handleIssue = async () => {
    setProcessing(true);
    try {
      await onIssue();
      setIssued(true);
    } catch (error) {
      console.error('Failed to issue term sheet:', error);
    } finally {
      setProcessing(false);
    }
  };

  if (issued || status === 'issued') {
    return (
      <div className="flex items-center gap-2 px-4 py-3 bg-green-500/20 border border-green-500/30 rounded-lg text-green-300">
        <CheckCircle className="w-5 h-5" />
        <span className="font-medium">Term Sheet Issued</span>
      </div>
    );
  }

  if (status !== 'approved') {
    return (
      <div className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-slate-400 text-center">
        Term sheet must be approved before it can be issued
      </div>
    );
  }

  return (
    <button
      onClick={handleIssue}
      disabled={processing}
      className="w-full px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
    >
      <Send className="w-5 h-5" />
      {processing ? 'Issuing...' : 'Issue Term Sheet'}
    </button>
  );
}
