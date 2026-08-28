import { FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

interface TermSheetSection {
  id: string;
  section_key: string;
  section_title: string;
  section_content: string | null;
  sort_order: number;
}

interface Props {
  sections: TermSheetSection[];
}

export function TermSheetSectionsPanel({ sections }: Props) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const sortedSections = [...sections].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700">
      <div className="px-6 py-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Term Sheet Sections</h3>
        </div>
      </div>

      <div className="divide-y divide-slate-700">
        {sortedSections.map((section) => {
          const isExpanded = expandedSections.has(section.id);
          return (
            <div key={section.id} className="bg-slate-800">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-750 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-blue-400">{section.sort_order}</span>
                  <h4 className="font-semibold text-white">{section.section_title}</h4>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                )}
              </button>

              {isExpanded && section.section_content && (
                <div className="px-6 pb-4">
                  <div className="p-4 bg-slate-900 rounded-lg border border-slate-700">
                    <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {section.section_content}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sortedSections.length === 0 && (
        <div className="px-6 py-8 text-center">
          <p className="text-slate-500">No sections defined</p>
        </div>
      )}
    </div>
  );
}
