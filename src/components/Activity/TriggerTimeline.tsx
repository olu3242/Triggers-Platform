import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, Lightbulb, Zap, Users, TrendingUp, Target, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface TimelineEvent {
  id: string;
  trigger_id: string;
  event_type: string;
  message: string;
  user_id: string | null;
  metadata: any;
  created_at: string;
}

interface TriggerTimelineProps {
  triggerId: string;
}

export function TriggerTimeline({ triggerId }: TriggerTimelineProps) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();

    const channel = supabase
      .channel(`timeline-${triggerId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'trigger_timeline',
          filter: `trigger_id=eq.${triggerId}`,
        },
        (payload) => {
          setEvents((prev) => [payload.new as TimelineEvent, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [triggerId]);

  async function loadEvents() {
    try {
      const { data, error } = await supabase
        .from('trigger_timeline')
        .select('*')
        .eq('trigger_id', triggerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error loading timeline:', error);
    } finally {
      setLoading(false);
    }
  }

  function getEventIcon(type: string) {
    switch (type) {
      case 'idea_submitted':
        return <Lightbulb className="h-5 w-5 text-fire" />;
      case 'impact_scored':
        return <Target className="h-5 w-5 text-fire" />;
      case 'trigger_activated':
        return <Zap className="h-5 w-5 text-fire" />;
      case 'squad_joined':
        return <Users className="h-5 w-5 text-fire" />;
      case 'funding_received':
        return <TrendingUp className="h-5 w-5 text-fire" />;
      case 'milestone_completed':
        return <CheckCircle className="h-5 w-5 text-fire" />;
      default:
        return <Clock className="h-5 w-5 text-dim" />;
    }
  }

  if (loading) {
    return (
      <div className="bg-steel p-6 rounded-lg">
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="sm" showBrand={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-steel p-6 rounded-lg">
      <div className="flex items-center space-x-2 mb-6">
        <Clock className="h-5 w-5 text-fire" />
        <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
          Trigger Timeline
        </h2>
      </div>

      {events.length > 0 ? (
        <div className="space-y-4">
          {events.map((event, index) => (
            <div key={event.id} className="relative pl-8">
              <div className="absolute left-0 top-0 flex items-center justify-center w-6 h-6 bg-charcoal border-2 border-fire rounded-full">
                {getEventIcon(event.event_type)}
              </div>

              {index !== events.length - 1 && (
                <div className="absolute left-3 top-6 bottom-0 w-0.5 bg-steel" />
              )}

              <div className="bg-charcoal p-4 rounded-lg ml-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-sm text-bone font-barlow">{event.message}</p>
                  <span className="text-xs px-2 py-1 bg-steel text-dim rounded font-barlow-condensed uppercase ml-2 whitespace-nowrap">
                    {event.event_type.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-dim font-mono">
                  {format(new Date(event.created_at), 'MMM d, yyyy • h:mm a')}
                </p>

                {event.metadata && Object.keys(event.metadata).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-steel">
                    {Object.entries(event.metadata).map(([key, value]) => (
                      <p key={key} className="text-xs text-mist font-mono">
                        {key}: {JSON.stringify(value)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-dim">
          <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="font-barlow">No timeline events yet</p>
          <p className="text-sm mt-2">
            Timeline will populate as this trigger progresses
          </p>
        </div>
      )}
    </div>
  );
}
