import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'playwright-report', 'test-results', 'supabase/.temp'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // React Hooks 7 adds compiler-oriented rules that require a repository-wide
      // refactor. Preserve the branch's established lint contract while retaining
      // the Rules of Hooks and exhaustive-deps checks.
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/set-state-in-effect': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: [
      'src/lib/env.ts',
      'src/lib/edgeFunctions.ts',
      'src/services/ideaSubmission.ts',
      'src/contexts/AuthContext.tsx',
      'src/components/legal/LegalAcceptanceModal.tsx',
      'src/components/Dashboard/CreateIdeaModal.tsx',
      'src/components/intelligence/GlobalInnovationFeed.tsx',
      'src/components/shared/VoteButtons.tsx',
      'src/hooks/useIdeas.ts',
      'supabase/functions/record-legal-acceptance/index.ts',
      'supabase/functions/score-idea/index.ts',
      'supabase/functions/_shared/auth.ts',
      'supabase/functions/approve-sponsorship-commitment/index.ts',
      'supabase/functions/approve-stage-transition/index.ts',
      'supabase/functions/handle-milestone-completion/index.ts',
      'supabase/functions/handle-stage-transition/index.ts',
      'supabase/functions/respond-squad-invite/index.ts',
      'supabase/functions/send-squad-invites/index.ts',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
);
