/*
  # Add Voting Automation System

  1. New Functions
    - `calculate_idea_momentum()` - Calculates momentum score from votes
    - `calculate_trigger_momentum()` - Calculates momentum score for triggers
    - `handle_vote_automation()` - Main automation handler for vote events
    - `auto_create_trigger_from_momentum()` - Creates trigger when thresholds met
    
  2. New Triggers
    - `on_vote_inserted` - Fires automation when new vote is cast
    
  3. Changes
    - Updates existing `momentum_score` field on ideas table
    - Creates notifications based on vote milestones
    - Creates timeline events for momentum changes
    - Auto-creates triggers when idea meets criteria
    
  4. Security
    - All functions run with security definer for proper access
    - Respects existing RLS policies
*/

-- Function to calculate momentum for an idea
CREATE OR REPLACE FUNCTION calculate_idea_momentum(p_idea_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_upward_count integer;
  v_try_again_count integer;
  v_momentum integer;
BEGIN
  SELECT 
    COUNT(*) FILTER (WHERE vote_type = 'upward') as upward,
    COUNT(*) FILTER (WHERE vote_type = 'try_again') as try_again
  INTO v_upward_count, v_try_again_count
  FROM trigger_votes
  WHERE idea_id = p_idea_id;
  
  v_momentum := COALESCE(v_upward_count, 0) - COALESCE(v_try_again_count, 0);
  
  RETURN v_momentum;
END;
$$;

-- Function to calculate momentum for a trigger
CREATE OR REPLACE FUNCTION calculate_trigger_momentum(p_trigger_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_upward_count integer;
  v_try_again_count integer;
  v_momentum integer;
BEGIN
  SELECT 
    COUNT(*) FILTER (WHERE vote_type = 'upward') as upward,
    COUNT(*) FILTER (WHERE vote_type = 'try_again') as try_again
  INTO v_upward_count, v_try_again_count
  FROM trigger_votes
  WHERE trigger_id = p_trigger_id;
  
  v_momentum := COALESCE(v_upward_count, 0) - COALESCE(v_try_again_count, 0);
  
  RETURN v_momentum;
END;
$$;

-- Function to auto-create trigger from high-momentum idea
CREATE OR REPLACE FUNCTION auto_create_trigger_from_momentum(p_idea_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_idea_record record;
  v_trigger_exists boolean;
  v_new_trigger_id uuid;
BEGIN
  SELECT * INTO v_idea_record
  FROM ideas
  WHERE id = p_idea_id;
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  SELECT EXISTS(
    SELECT 1 FROM triggers WHERE idea_id = p_idea_id
  ) INTO v_trigger_exists;
  
  IF v_trigger_exists THEN
    RETURN;
  END IF;
  
  IF v_idea_record.momentum_score >= 50 AND COALESCE(v_idea_record.impact_score, 0) >= 70 THEN
    INSERT INTO triggers (
      idea_id,
      creator_id,
      title,
      description,
      category,
      status
    ) VALUES (
      p_idea_id,
      v_idea_record.creator_id,
      v_idea_record.title,
      v_idea_record.description,
      v_idea_record.category,
      'active'
    )
    RETURNING id INTO v_new_trigger_id;
    
    INSERT INTO activity_feed (
      user_id,
      activity_type,
      entity_type,
      entity_id,
      title,
      description
    ) VALUES (
      v_idea_record.creator_id,
      'trigger_created',
      'trigger',
      v_new_trigger_id,
      'Trigger Activated!',
      'Your idea "' || v_idea_record.title || '" has been automatically activated as a trigger due to community momentum!'
    );
    
    INSERT INTO trigger_timeline (
      trigger_id,
      event_type,
      title,
      description
    ) VALUES (
      v_new_trigger_id,
      'activated',
      'Trigger Auto-Activated',
      'Community momentum reached threshold (50+ momentum, 70+ impact score)'
    );
    
    INSERT INTO notifications (
      user_id,
      type,
      title,
      message,
      link
    ) VALUES (
      v_idea_record.creator_id,
      'trigger_activated',
      'Your Trigger is Live!',
      'Congratulations! Your idea "' || v_idea_record.title || '" has been activated as a trigger.',
      '/triggers/' || v_new_trigger_id
    );
  END IF;
END;
$$;

-- Main automation handler for votes
CREATE OR REPLACE FUNCTION handle_vote_automation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_momentum_score integer;
  v_upward_count integer;
  v_try_again_count integer;
  v_entity_creator_id uuid;
  v_entity_title text;
BEGIN
  IF NEW.idea_id IS NOT NULL THEN
    v_momentum_score := calculate_idea_momentum(NEW.idea_id);
    
    UPDATE ideas 
    SET momentum_score = v_momentum_score
    WHERE id = NEW.idea_id
    RETURNING creator_id, title INTO v_entity_creator_id, v_entity_title;
    
    SELECT 
      COUNT(*) FILTER (WHERE vote_type = 'upward'),
      COUNT(*) FILTER (WHERE vote_type = 'try_again')
    INTO v_upward_count, v_try_again_count
    FROM trigger_votes
    WHERE idea_id = NEW.idea_id;
    
    IF v_upward_count = 5 THEN
      INSERT INTO notifications (user_id, type, title, message, link)
      VALUES (
        v_entity_creator_id,
        'momentum_milestone',
        'Your idea is gaining momentum!',
        '"' || v_entity_title || '" has received 5 Upward Triggers from the community.',
        '/ideas/' || NEW.idea_id
      );
    END IF;
    
    IF v_upward_count = 10 THEN
      INSERT INTO trigger_timeline (trigger_id, event_type, title, description)
      SELECT id, 'momentum_increase', 'Community Momentum Increased', '10 Upward Triggers received'
      FROM triggers WHERE idea_id = NEW.idea_id;
      
      INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, title, description)
      VALUES (
        v_entity_creator_id,
        'momentum_milestone',
        'idea',
        NEW.idea_id,
        'Momentum Milestone',
        '"' || v_entity_title || '" reached 10 Upward Triggers'
      );
    END IF;
    
    IF v_upward_count = 25 THEN
      INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, title, description, metadata)
      VALUES (
        v_entity_creator_id,
        'trending',
        'idea',
        NEW.idea_id,
        'Trending Idea',
        '"' || v_entity_title || '" is trending with 25 Upward Triggers',
        jsonb_build_object('is_trending', true)
      );
    END IF;
    
    IF v_try_again_count = 5 THEN
      INSERT INTO notifications (user_id, type, title, message, link)
      VALUES (
        v_entity_creator_id,
        'refinement_suggested',
        'This idea has promise but may need refinement',
        'The community has provided 5 Try Again votes. Consider using AI Co-Founder to improve your idea.',
        '/ideas/' || NEW.idea_id
      );
      
      INSERT INTO trigger_timeline (trigger_id, event_type, title, description)
      SELECT id, 'refinement_requested', 'Community Requested Refinement', '5 Try Again triggers received'
      FROM triggers WHERE idea_id = NEW.idea_id;
    END IF;
    
    PERFORM auto_create_trigger_from_momentum(NEW.idea_id);
    
  ELSIF NEW.trigger_id IS NOT NULL THEN
    v_momentum_score := calculate_trigger_momentum(NEW.trigger_id);
    
    SELECT creator_id, title INTO v_entity_creator_id, v_entity_title
    FROM triggers
    WHERE id = NEW.trigger_id;
    
    SELECT 
      COUNT(*) FILTER (WHERE vote_type = 'upward'),
      COUNT(*) FILTER (WHERE vote_type = 'try_again')
    INTO v_upward_count, v_try_again_count
    FROM trigger_votes
    WHERE trigger_id = NEW.trigger_id;
    
    IF v_upward_count = 5 THEN
      INSERT INTO notifications (user_id, type, title, message, link)
      VALUES (
        v_entity_creator_id,
        'momentum_milestone',
        'Your trigger is gaining momentum!',
        '"' || v_entity_title || '" has received 5 Upward Triggers from the community.',
        '/triggers/' || NEW.trigger_id
      );
    END IF;
    
    IF v_upward_count = 10 THEN
      INSERT INTO trigger_timeline (trigger_id, event_type, title, description)
      VALUES (
        NEW.trigger_id,
        'momentum_increase',
        'Community Momentum Increased',
        '10 Upward Triggers received'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for vote automation
DROP TRIGGER IF EXISTS on_vote_inserted ON trigger_votes;
CREATE TRIGGER on_vote_inserted
  AFTER INSERT ON trigger_votes
  FOR EACH ROW
  EXECUTE FUNCTION handle_vote_automation();
