interface SharePreviewCardProps {
  title: string;
  text: string;
  channel: string;
}

export function SharePreviewCard({ title, text, channel }: SharePreviewCardProps) {
  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">Share Preview</h4>
        <span className="text-xs text-slate-400 capitalize">{channel.replace('_', ' ')}</span>
      </div>
      <div className="bg-slate-900/50 rounded p-3 border border-slate-700/50">
        <p className="text-sm font-semibold text-white mb-2">{title}</p>
        <p className="text-sm text-slate-300 whitespace-pre-wrap">{text}</p>
      </div>
    </div>
  );
}
