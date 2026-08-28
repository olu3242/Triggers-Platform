import { useState } from 'react';
import { useKnowledge, type SearchResults } from '../../hooks/useKnowledge';
import { Search, BookOpen, Lightbulb } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';

export function KnowledgeLibrary() {
  const { knowledgeEntries, playbooks, loading, searchKnowledge } = useKnowledge();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  async function handleSearch() {
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const results = await searchKnowledge(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  }

  const categories = Array.from(
    new Set(playbooks.map((p) => p.category).filter(Boolean))
  );

  const displayEntries = searchResults
    ? searchResults.knowledge
    : selectedCategory
    ? knowledgeEntries.filter((e) => e.category === selectedCategory)
    : knowledgeEntries;

  const displayPlaybooks = searchResults
    ? searchResults.playbooks
    : selectedCategory
    ? playbooks.filter((p) => p.category === selectedCategory)
    : playbooks;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Knowledge Library
          </h1>
          <p className="text-dim mt-2 font-barlow">
            Learn from past innovations and discover proven playbooks
          </p>
        </div>
      </div>

      <div className="bg-steel p-6 rounded-lg">
        <div className="flex space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-dim" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search knowledge... (e.g., 'How to build solar infrastructure')"
              className="w-full pl-10 pr-4 py-3 bg-charcoal border border-steel text-bone placeholder-dim focus:outline-none focus:border-fire font-mono"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-6 py-3 bg-fire text-ink font-barlow-condensed font-bold uppercase tracking-wider hover:bg-fire/90 transition-colors disabled:opacity-50 flex items-center space-x-2"
          >
            {searching ? (
              <>
                <div className="h-4 w-4 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                <span>Searching</span>
              </>
            ) : (
              <span>Search</span>
            )}
          </button>
        </div>

        {searchResults?.ai_suggestion && (
          <div className="mt-4 p-4 bg-charcoal border-l-4 border-fire">
            <p className="text-sm text-mist font-barlow">
              <strong className="text-fire">AI Insight:</strong>{' '}
              {searchResults.ai_suggestion}
            </p>
          </div>
        )}
      </div>

      <div className="flex space-x-2 overflow-x-auto pb-2">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded font-barlow whitespace-nowrap ${
            selectedCategory === null
              ? 'bg-fire text-ink'
              : 'bg-steel text-dim hover:bg-steel/80'
          }`}
        >
          All Categories
        </button>
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded font-barlow whitespace-nowrap ${
              selectedCategory === category
                ? 'bg-fire text-ink'
                : 'bg-steel text-dim hover:bg-steel/80'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center space-x-2 mb-4">
            <BookOpen className="h-5 w-5 text-fire" />
            <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
              Knowledge Entries
            </h2>
            <span className="text-sm text-dim">({displayEntries.length})</span>
          </div>

          <div className="space-y-4">
            {displayEntries.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="bg-steel p-4 rounded-lg hover:bg-steel/80 transition-colors"
              >
                <h3 className="text-lg font-barlow-condensed font-bold text-bone">
                  {entry.title}
                </h3>

                {entry.problem && (
                  <div className="mt-2">
                    <p className="text-xs text-dim uppercase font-barlow-condensed tracking-wider">
                      Problem
                    </p>
                    <p className="text-sm text-mist font-barlow">{entry.problem}</p>
                  </div>
                )}

                {entry.solution && (
                  <div className="mt-2">
                    <p className="text-xs text-dim uppercase font-barlow-condensed tracking-wider">
                      Solution
                    </p>
                    <p className="text-sm text-mist font-barlow">{entry.solution}</p>
                  </div>
                )}

                {entry.lessons_learned && (
                  <div className="mt-2">
                    <p className="text-xs text-fire uppercase font-barlow-condensed tracking-wider">
                      Key Lessons
                    </p>
                    <p className="text-sm text-mist font-barlow">
                      {entry.lessons_learned}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {displayEntries.length === 0 && (
              <div className="text-center py-12 text-dim">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-barlow">No knowledge entries found</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center space-x-2 mb-4">
            <Lightbulb className="h-5 w-5 text-fire" />
            <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
              Innovation Playbooks
            </h2>
            <span className="text-sm text-dim">({displayPlaybooks.length})</span>
          </div>

          <div className="space-y-4">
            {displayPlaybooks.slice(0, 10).map((playbook) => (
              <div
                key={playbook.id}
                className="bg-steel p-4 rounded-lg hover:bg-steel/80 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <h3 className="text-lg font-barlow-condensed font-bold text-bone">
                    {playbook.title}
                  </h3>
                  {playbook.category && (
                    <span className="text-xs px-2 py-1 bg-fire text-ink rounded font-barlow-condensed uppercase">
                      {playbook.category}
                    </span>
                  )}
                </div>

                {playbook.description && (
                  <p className="text-sm text-mist mt-2 font-barlow">
                    {playbook.description}
                  </p>
                )}

                {playbook.steps && typeof playbook.steps === 'object' && (
                  <div className="mt-3 space-y-1">
                    {Array.isArray(playbook.steps)
                      ? playbook.steps.slice(0, 3).map((step: any, idx: number) => (
                          <div key={idx} className="text-xs text-dim font-mono">
                            Step {idx + 1}: {step.title || step.description || step}
                          </div>
                        ))
                      : null}
                  </div>
                )}
              </div>
            ))}

            {displayPlaybooks.length === 0 && (
              <div className="text-center py-12 text-dim">
                <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-barlow">No playbooks found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
