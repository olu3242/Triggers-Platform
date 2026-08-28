import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface NotificationPreferences {
  email_signup_welcome: boolean;
  email_signin_alert: boolean;
  email_waitlist_update: boolean;
  email_idea_updates: boolean;
  email_trigger_alerts: boolean;
  email_squad_invites: boolean;
  email_funding_updates: boolean;
  email_governance_votes: boolean;
  email_weekly_digest: boolean;
}

export function useNotificationPreferences() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchPreferences();
    }
  }, [user]);

  const fetchPreferences = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;

      if (data) {
        setPreferences({
          email_signup_welcome: data.email_signup_welcome,
          email_signin_alert: data.email_signin_alert,
          email_waitlist_update: data.email_waitlist_update,
          email_idea_updates: data.email_idea_updates,
          email_trigger_alerts: data.email_trigger_alerts,
          email_squad_invites: data.email_squad_invites,
          email_funding_updates: data.email_funding_updates,
          email_governance_votes: data.email_governance_votes,
          email_weekly_digest: data.email_weekly_digest
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updatePreferences = async (updates: Partial<NotificationPreferences>) => {
    if (!user) return;

    try {
      setError(null);
      const { error } = await supabase
        .from('notification_preferences')
        .update(updates)
        .eq('user_id', user.id);

      if (error) throw error;

      setPreferences(prev => prev ? { ...prev, ...updates } : null);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  return {
    preferences,
    loading,
    error,
    updatePreferences,
    refetch: fetchPreferences
  };
}
