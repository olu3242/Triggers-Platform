/* Align repository schema with fields already used by the idea refinement and knowledge UI. */
ALTER TABLE public.ideas
  ADD COLUMN IF NOT EXISTS problem_statement text,
  ADD COLUMN IF NOT EXISTS solution_approach text,
  ADD COLUMN IF NOT EXISTS expected_outcomes text;

ALTER TABLE public.knowledge_entries
  ADD COLUMN IF NOT EXISTS category text;

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_category
  ON public.knowledge_entries(category)
  WHERE category IS NOT NULL;
