import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface SquadTask {
  id: string;
  trigger_id: string;
  milestone_id?: string;
  assigned_user_id?: string;
  role_name?: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  task_type: string;
  source: string;
  onboarding_linked: boolean;
  due_date?: string;
  created_at: string;
}

export function useSquadTasks(triggerId: string | null, userId: string | null) {
  const [tasks, setTasks] = useState<SquadTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = async () => {
    if (!triggerId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('squad_tasks')
        .select('*')
        .eq('trigger_id', triggerId)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setTasks(data || []);
    } catch (err) {
      console.error('Error loading squad tasks:', err);
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, status: string) => {
    try {
      const { error: updateError } = await supabase
        .from('squad_tasks')
        .update({ status })
        .eq('id', taskId);

      if (updateError) throw updateError;

      await loadTasks();
    } catch (err) {
      console.error('Error updating task status:', err);
      throw err;
    }
  };

  useEffect(() => {
    loadTasks();

    if (!triggerId) return;

    const channel = supabase
      .channel('squad-tasks-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'squad_tasks',
          filter: `trigger_id=eq.${triggerId}`,
        },
        () => {
          loadTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [triggerId]);

  const myTasks = tasks.filter((task) => task.assigned_user_id === userId);
  const teamTasks = tasks.filter((task) => task.assigned_user_id !== userId);
  const openTasks = tasks.filter((task) => task.status === 'open');
  const inProgressTasks = tasks.filter((task) => task.status === 'in_progress');
  const completedTasks = tasks.filter((task) => task.status === 'done');

  return {
    tasks,
    myTasks,
    teamTasks,
    openTasks,
    inProgressTasks,
    completedTasks,
    loading,
    error,
    updateTaskStatus,
    refresh: loadTasks,
  };
}
