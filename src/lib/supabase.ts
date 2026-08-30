import { createClient } from '@supabase/supabase-js';
import { publicEnv } from './env';

export const supabase = createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage,
    storageKey: 'triggers-auth',
    flowType: 'pkce'
  }
});

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string | null;
          name: string | null;
          skills: string[];
          reputation: number;
          role: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email?: string | null;
          name?: string | null;
          skills?: string[];
          reputation?: number;
          role?: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          name?: string | null;
          skills?: string[];
          reputation?: number;
          role?: string;
          status?: string;
          created_at?: string;
        };
      };
      ideas: {
        Row: {
          id: string;
          title: string;
          description: string;
          category: string;
          submitted_by: string | null;
          votes: number;
          impact_score: number;
          impact_summary: string | null;
          status: string;
          created_at: string;
          upward_triggers: number;
          try_again_triggers: number;
          momentum_score: number;
          refinement_status: string;
          last_refined_at: string | null;
          problem_statement: string | null;
          solution_approach: string | null;
          expected_outcomes: string | null;
          agentic_validation_state: 'pending' | 'validated' | 'needs_evidence' | 'rejected';
          agentic_validation_confidence: number | null;
          agentic_last_evaluated_at: string | null;
          agentic_validation_summary: Record<string, unknown>;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          category: string;
          submitted_by?: string | null;
          votes?: number;
          impact_score?: number;
          impact_summary?: string | null;
          status?: string;
          created_at?: string;
          upward_triggers?: number;
          try_again_triggers?: number;
          momentum_score?: number;
          refinement_status?: string;
          last_refined_at?: string | null;
          problem_statement?: string | null;
          solution_approach?: string | null;
          expected_outcomes?: string | null;
          agentic_validation_state?: 'pending' | 'validated' | 'needs_evidence' | 'rejected';
          agentic_validation_confidence?: number | null;
          agentic_last_evaluated_at?: string | null;
          agentic_validation_summary?: Record<string, unknown>;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          category?: string;
          submitted_by?: string | null;
          votes?: number;
          impact_score?: number;
          impact_summary?: string | null;
          status?: string;
          created_at?: string;
          upward_triggers?: number;
          try_again_triggers?: number;
          momentum_score?: number;
          refinement_status?: string;
          last_refined_at?: string | null;
          problem_statement?: string | null;
          solution_approach?: string | null;
          expected_outcomes?: string | null;
          agentic_validation_state?: 'pending' | 'validated' | 'needs_evidence' | 'rejected';
          agentic_validation_confidence?: number | null;
          agentic_last_evaluated_at?: string | null;
          agentic_validation_summary?: Record<string, unknown>;
        };
      };
      agent_runs: {
        Row: {
          id: string;
          agent_key: string;
          entity_type: string | null;
          entity_id: string | null;
          trigger_event: string | null;
          status: string;
          input_payload: Record<string, unknown>;
          output_payload: Record<string, unknown>;
          result_summary: string | null;
          started_at: string;
          completed_at: string | null;
          triggered_by: string | null;
          workflow_execution_id: string | null;
          correlation_id: string | null;
          causation_id: string | null;
          idempotency_key: string | null;
          requested_capability: string | null;
          prompt_version: number | null;
          provider: string | null;
          model: string | null;
          attempt: number;
          max_attempts: number;
          duration_ms: number | null;
          risk_level: string;
          error_code: string | null;
          error_message: string | null;
        };
        Insert: {
          id?: string;
          agent_key: string;
          entity_type?: string | null;
          entity_id?: string | null;
          status?: string;
          [key: string]: unknown;
        };
        Update: { [key: string]: unknown };
      };
      votes: {
        Row: {
          id: string;
          idea_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          idea_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          idea_id?: string;
          user_id?: string;
          created_at?: string;
        };
      };
      innovation_triggers: {
        Row: {
          id: string;
          idea_id: string | null;
          title: string;
          description: string | null;
          stage: string;
          funding_goal: number;
          funding_raised: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          idea_id?: string | null;
          title: string;
          description?: string | null;
          stage?: string;
          funding_goal?: number;
          funding_raised?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          idea_id?: string | null;
          title?: string;
          description?: string | null;
          stage?: string;
          funding_goal?: number;
          funding_raised?: number;
          created_at?: string;
        };
      };
      squads: {
        Row: {
          id: string;
          trigger_id: string;
          user_id: string;
          role: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          trigger_id: string;
          user_id: string;
          role?: string | null;
          joined_at?: string;
        };
        Update: {
          id?: string;
          trigger_id?: string;
          user_id?: string;
          role?: string | null;
          joined_at?: string;
        };
      };
      discussions: {
        Row: {
          id: string;
          trigger_id: string;
          user_id: string | null;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          trigger_id: string;
          user_id?: string | null;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          trigger_id?: string;
          user_id?: string | null;
          message?: string;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          message: string;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          message: string;
          read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          message?: string;
          read?: boolean;
          created_at?: string;
        };
      };
      leaderboard: {
        Row: {
          id: string;
          user_id: string;
          reputation: number;
          rank: number | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          reputation?: number;
          rank?: number | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          reputation?: number;
          rank?: number | null;
        };
      };
      activity_feed: {
        Row: {
          id: string;
          type: string;
          entity_id: string | null;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          entity_id?: string | null;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          entity_id?: string | null;
          message?: string;
          created_at?: string;
        };
      };
      tokens: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          amount?: number;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount?: number;
          reason?: string | null;
          created_at?: string;
        };
      };
      referrals: {
        Row: {
          id: string;
          referrer_id: string;
          referred_user: string | null;
          rewarded: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          referrer_id: string;
          referred_user?: string | null;
          rewarded?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          referrer_id?: string;
          referred_user?: string | null;
          rewarded?: boolean;
          created_at?: string;
        };
      };
      invites: {
        Row: {
          id: string;
          trigger_id: string;
          sender_id: string;
          recipient_email: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          trigger_id: string;
          sender_id: string;
          recipient_email: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          trigger_id?: string;
          sender_id?: string;
          recipient_email?: string;
          status?: string;
          created_at?: string;
        };
      };
      universities: {
        Row: {
          id: string;
          name: string;
          country: string | null;
          city: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          country?: string | null;
          city?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          country?: string | null;
          city?: string | null;
          created_at?: string;
        };
      };
      university_chapters: {
        Row: {
          id: string;
          university_id: string;
          leader_id: string | null;
          members: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          university_id: string;
          leader_id?: string | null;
          members?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          university_id?: string;
          leader_id?: string | null;
          members?: number;
          created_at?: string;
        };
      };
      knowledge_entries: {
        Row: {
          id: string;
          trigger_id: string | null;
          title: string;
          problem: string | null;
          solution: string | null;
          execution_steps: string | null;
          lessons_learned: string | null;
          impact_summary: string | null;
          category: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          trigger_id?: string | null;
          title: string;
          problem?: string | null;
          solution?: string | null;
          execution_steps?: string | null;
          lessons_learned?: string | null;
          impact_summary?: string | null;
          category?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          trigger_id?: string | null;
          title?: string;
          problem?: string | null;
          solution?: string | null;
          execution_steps?: string | null;
          lessons_learned?: string | null;
          impact_summary?: string | null;
          category?: string | null;
          created_at?: string;
        };
      };
      playbooks: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          steps: any;
          category: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          steps?: any;
          category?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          steps?: any;
          category?: string | null;
          created_at?: string;
        };
      };
      graph_edges: {
        Row: {
          id: string;
          source_id: string;
          target_id: string;
          relation: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          source_id: string;
          target_id: string;
          relation: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          source_id?: string;
          target_id?: string;
          relation?: string;
          created_at?: string;
        };
      };
      workflows: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      triggers: {
        Row: {
          id: string;
          workflow_id: string;
          trigger_type: string;
          config: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workflow_id: string;
          trigger_type: string;
          config?: Record<string, any>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workflow_id?: string;
          trigger_type?: string;
          config?: Record<string, any>;
          created_at?: string;
        };
      };
      actions: {
        Row: {
          id: string;
          workflow_id: string;
          action_type: string;
          config: Record<string, any>;
          order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          workflow_id: string;
          action_type: string;
          config?: Record<string, any>;
          order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          workflow_id?: string;
          action_type?: string;
          config?: Record<string, any>;
          order?: number;
          created_at?: string;
        };
      };
      executions: {
        Row: {
          id: string;
          workflow_id: string;
          trigger_id: string | null;
          status: string;
          started_at: string;
          completed_at: string | null;
          error_message: string | null;
        };
        Insert: {
          id?: string;
          workflow_id: string;
          trigger_id?: string | null;
          status?: string;
          started_at?: string;
          completed_at?: string | null;
          error_message?: string | null;
        };
        Update: {
          id?: string;
          workflow_id?: string;
          trigger_id?: string | null;
          status?: string;
          started_at?: string;
          completed_at?: string | null;
          error_message?: string | null;
        };
      };
      execution_logs: {
        Row: {
          id: string;
          execution_id: string;
          action_id: string | null;
          log_level: string;
          message: string;
          metadata: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          execution_id: string;
          action_id?: string | null;
          log_level?: string;
          message: string;
          metadata?: Record<string, any>;
          created_at?: string;
        };
        Update: {
          id?: string;
          execution_id?: string;
          action_id?: string | null;
          log_level?: string;
          message?: string;
          metadata?: Record<string, any>;
          created_at?: string;
        };
      };
    };
  };
};
