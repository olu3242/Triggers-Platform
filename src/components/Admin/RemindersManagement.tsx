import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Bell, Clock, CheckCircle, X } from 'lucide-react';

interface Reminder {
  id: string;
  reminder_type: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  created_at: string;
  user_id: string;
}

export function RemindersManagement() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminders();
  }, [filter]);

  const fetchReminders = async () => {
    let query = supabase
      .from('reminders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    setReminders(data || []);
    setLoading(false);
  };

  const handleResolve = async (id: string) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/resolve-reminder`;
    await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reminder_id: id, status: 'resolved' }),
    });
    fetchReminders();
  };

  if (loading) {
    return <div className="text-slate-400">Loading reminders...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bell className="w-6 h-6 text-yellow-400" />
          Reminders Management
        </h2>
        <div className="flex gap-2">
          {['all', 'pending', 'sent', 'resolved'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === status
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-700/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Title</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Type</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Priority</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Status</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Due</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {reminders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  No reminders found
                </td>
              </tr>
            ) : (
              reminders.map((reminder) => (
                <tr key={reminder.id} className="hover:bg-slate-700/30">
                  <td className="px-6 py-4 text-sm text-white">{reminder.title}</td>
                  <td className="px-6 py-4 text-sm text-slate-300">
                    {reminder.reminder_type.replace(/_/g, ' ')}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      reminder.priority === 'high' ? 'bg-red-500/20 text-red-300' :
                      reminder.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                      'bg-slate-600 text-slate-300'
                    }`}>
                      {reminder.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      reminder.status === 'sent' ? 'bg-blue-500/20 text-blue-300' :
                      reminder.status === 'resolved' ? 'bg-green-500/20 text-green-300' :
                      'bg-slate-600 text-slate-300'
                    }`}>
                      {reminder.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {reminder.due_at ? new Date(reminder.due_at).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4">
                    {reminder.status !== 'resolved' && (
                      <button
                        onClick={() => handleResolve(reminder.id)}
                        className="text-green-400 hover:text-green-300 transition-colors"
                        title="Resolve"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
