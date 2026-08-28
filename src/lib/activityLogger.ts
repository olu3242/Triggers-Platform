import { supabase } from './supabase';

export async function logActivity(params: {
  type: string;
  message: string;
  entity_id?: string;
  user_id?: string;
  metadata?: Record<string, any>;
}) {
  try {
    const { type, message, entity_id, user_id, metadata } = params;

    const { error } = await supabase.from('activity_feed').insert([
      {
        type,
        message,
        entity_id: entity_id || null,
        user_id: user_id || null,
        metadata: metadata || {},
      },
    ]);

    if (error) {
      console.error('Error logging activity:', error);
    }
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}

export async function logTimelineEvent(params: {
  trigger_id: string;
  event_type: string;
  message: string;
  user_id?: string;
  metadata?: Record<string, any>;
}) {
  try {
    const { trigger_id, event_type, message, user_id, metadata } = params;

    const { error } = await supabase.from('trigger_timeline').insert([
      {
        trigger_id,
        event_type,
        message,
        user_id: user_id || null,
        metadata: metadata || {},
      },
    ]);

    if (error) {
      console.error('Error logging timeline event:', error);
    }
  } catch (error) {
    console.error('Failed to log timeline event:', error);
  }
}
