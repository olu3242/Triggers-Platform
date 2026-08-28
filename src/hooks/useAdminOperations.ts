import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface HealthCheckResult {
  status: string;
  score: number;
  passedChecks: number;
  warningCount: number;
  criticalCount: number;
  issues: any[];
}

interface FixResult {
  success: boolean;
  recordsAffected: number;
  message: string;
}

export function useAdminOperations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runHealthCheck = async (): Promise<HealthCheckResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/run-health-check`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Health check failed');
      }

      return result.healthCheck;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to run health check';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const runFixMomentum = async (): Promise<FixResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/run-fix-momentum`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Momentum fix failed');
      }

      return {
        success: true,
        recordsAffected: result.recordsAffected,
        message: result.message
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to run momentum fix';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const runFixReputation = async (): Promise<FixResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/run-fix-reputation`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Reputation fix failed');
      }

      return {
        success: true,
        recordsAffected: result.recordsAffected,
        message: result.message
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to run reputation fix';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    runHealthCheck,
    runFixMomentum,
    runFixReputation,
  };
}
