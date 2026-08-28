import { X, Lightbulb, Sparkles } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface RefinementModalProps {
  title: string;
  refinement: {
    keyPoints: string[];
    fullAnalysis: string;
  } | null;
  loading: boolean;
  onClose: () => void;
}

export function RefinementModal({ title, refinement, loading, onClose }: RefinementModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-charcoal border border-steel max-w-4xl w-full my-8">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 border border-amber-500/50 rounded-lg">
                <Lightbulb className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h2 className="text-2xl font-barlow-condensed font-black text-bone uppercase tracking-wide">
                  AI Co-Founder Suggestions
                </h2>
                <p className="text-sm text-mist font-barlow mt-1">
                  for "{title}"
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-mist hover:text-bone transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <LoadingSpinner size="lg" />
              <p className="text-mist font-barlow mt-4">Analyzing your idea...</p>
            </div>
          ) : refinement ? (
            <div className="space-y-6">
              {refinement.keyPoints.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase">
                      Key Recommendations
                    </h3>
                  </div>
                  <ul className="space-y-2">
                    {refinement.keyPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="flex-shrink-0 w-6 h-6 bg-amber-500/20 border border-amber-500/40 rounded-full flex items-center justify-center text-amber-300 text-xs font-bold">
                          {index + 1}
                        </span>
                        <span className="text-bone font-barlow flex-1">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="prose prose-invert max-w-none">
                <div className="text-mist font-barlow leading-relaxed whitespace-pre-wrap">
                  {refinement.fullAnalysis.split('\n').map((line, index) => {
                    if (line.startsWith('# ')) {
                      return (
                        <h1 key={index} className="text-2xl font-barlow-condensed font-black text-bone uppercase tracking-wide mt-6 mb-4">
                          {line.substring(2)}
                        </h1>
                      );
                    } else if (line.startsWith('## ')) {
                      return (
                        <h2 key={index} className="text-xl font-barlow-condensed font-bold text-bone uppercase tracking-wide mt-5 mb-3">
                          {line.substring(3)}
                        </h2>
                      );
                    } else if (line.startsWith('**') && line.endsWith('**')) {
                      return (
                        <p key={index} className="text-fire font-barlow-condensed font-bold uppercase tracking-wider my-2">
                          {line.substring(2, line.length - 2)}
                        </p>
                      );
                    } else if (line.startsWith('- ')) {
                      return (
                        <li key={index} className="text-mist font-barlow ml-4 my-1">
                          {line.substring(2)}
                        </li>
                      );
                    } else if (line.trim() === '') {
                      return <div key={index} className="h-2" />;
                    } else {
                      return (
                        <p key={index} className="text-mist font-barlow my-2">
                          {line}
                        </p>
                      );
                    }
                  })}
                </div>
              </div>

              <div className="border-t border-steel pt-6">
                <button
                  onClick={onClose}
                  className="w-full px-6 py-3 bg-fire text-ink hover:bg-ember transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  Got It, Let's Refine!
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-mist font-barlow">
                Unable to generate refinement suggestions. Please try again later.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
