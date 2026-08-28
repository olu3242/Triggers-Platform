import { useState } from 'react';
import { Mail, Bell, CheckCircle, Loader } from 'lucide-react';
import { useNotificationPreferences } from '../../hooks/useNotificationPreferences';

export function NotificationPreferences() {
  const { preferences, loading, updatePreferences } = useNotificationPreferences();
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleToggle = async (key: string, value: boolean) => {
    setSaving(true);
    setSuccessMessage('');

    try {
      await updatePreferences({ [key]: value });
      setSuccessMessage('Preferences updated successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('Failed to update preferences:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 animate-spin text-fire" />
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="text-center py-12 text-mist">
        <p>Unable to load notification preferences</p>
      </div>
    );
  }

  const notificationOptions = [
    {
      key: 'email_signup_welcome',
      label: 'Welcome Email',
      description: 'Receive a welcome email when you sign up',
      icon: Mail
    },
    {
      key: 'email_signin_alert',
      label: 'Sign-In Alerts',
      description: 'Get notified when someone signs into your account',
      icon: Bell
    },
    {
      key: 'email_waitlist_update',
      label: 'Waitlist Updates',
      description: 'Updates about your waitlist status',
      icon: Mail
    },
    {
      key: 'email_idea_updates',
      label: 'Idea Updates',
      description: 'Notifications about your ideas and feedback',
      icon: Bell
    },
    {
      key: 'email_trigger_alerts',
      label: 'Trigger Alerts',
      description: 'Important alerts about your triggers',
      icon: Bell
    },
    {
      key: 'email_squad_invites',
      label: 'Squad Invitations',
      description: 'Invitations to join squads',
      icon: Mail
    },
    {
      key: 'email_funding_updates',
      label: 'Funding Updates',
      description: 'Updates about funding opportunities',
      icon: Mail
    },
    {
      key: 'email_governance_votes',
      label: 'Governance Votes',
      description: 'Reminders about governance votes',
      icon: Bell
    },
    {
      key: 'email_weekly_digest',
      label: 'Weekly Digest',
      description: 'Weekly summary of platform activity',
      icon: Mail
    }
  ];

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h2 className="text-2xl font-barlow-condensed font-bold text-bone mb-2 uppercase tracking-wide">
          Email Notifications
        </h2>
        <p className="text-mist font-barlow">
          Manage your email notification preferences
        </p>
      </div>

      {successMessage && (
        <div className="bg-spark bg-opacity-10 border border-spark text-spark px-4 py-3 mb-6 flex items-center gap-2">
          <CheckCircle className="w-5 h-5" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-4">
        {notificationOptions.map((option) => {
          const Icon = option.icon;
          const isEnabled = preferences[option.key as keyof typeof preferences];

          return (
            <div
              key={option.key}
              className="bg-charcoal border border-steel p-6 hover:border-graphite transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="p-3 bg-steel bg-opacity-30 rounded">
                    <Icon className="w-5 h-5 text-fire" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-barlow-condensed font-bold text-bone mb-1 uppercase tracking-wide">
                      {option.label}
                    </h3>
                    <p className="text-sm text-mist font-barlow">
                      {option.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleToggle(option.key, !isEnabled)}
                  disabled={saving}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-fire focus:ring-offset-2 focus:ring-offset-charcoal ${
                    isEnabled ? 'bg-fire' : 'bg-steel'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      isEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 p-6 bg-steel bg-opacity-20 border border-graphite">
        <h3 className="font-barlow-condensed font-bold text-bone mb-2 uppercase tracking-wide flex items-center gap-2">
          <Bell className="w-5 h-5 text-spark" />
          About Email Notifications
        </h3>
        <ul className="text-sm text-mist space-y-2 list-disc list-inside font-barlow">
          <li>You can unsubscribe from any email type at any time</li>
          <li>Some critical security notifications cannot be disabled</li>
          <li>Changes take effect immediately</li>
          <li>All emails include an unsubscribe link</li>
        </ul>
      </div>
    </div>
  );
}
