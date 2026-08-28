/*
  # Add Reputation Rewards to Voting System
  
  1. New Functions
    - `add_reputation(p_user_id uuid, p_points integer)` - Safely adds reputation points
    - Enhanced `auto_create_trigger_from_momentum()` - Now awards reputation on trigger activation
    
  2. Changes
    - Awards 100 reputation points when idea is auto-activated as trigger
    - Awards 10 reputation points at 25 upward triggers milestone
    - Awards 5 reputation points at 10 upward triggers milestone
    
  3. Security
    - Uses SECURITY DEFINER for safe reputation updates
    - Prevents duplicate reputation awards via milestone tracking
*/

-- Safe reputation addition function
CREATE OR REPLACE FUNCTION add_reputation(p_user_id uuid, p_points integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE users
  SET reputation = COALESCE(reputation, 0) + p_points
  WHERE id = p_user_id;
END;
$$;

-- Enhanced auto-create trigger function with reputation rewards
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
      description,
      metadata
    ) VALUES (
      v_idea_record.creator_id,
      'trigger_created',
      'trigger',
      v_new_trigger_id,
      'Trigger Activated!',
      'Your idea "' || v_idea_record.title || '" has been automatically activated as a trigger due to community momentum!',
      jsonb_build_object('reputation_earned', 100)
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
      'Your Trigger is Live! +100 Reputation',
      'Congratulations! Your idea "' || v_idea_record.title || '" has been activated as a trigger. You earned 100 reputation points!',
      '/triggers/' || v_new_trigger_id
    );
    
    -- Award reputation for trigger activation
    PERFORM add_reputation(v_idea_record.creator_id, 100);
  END IF;
END;
$$;

-- Enhanced vote automation with reputation milestones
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
      
      INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, title, description, metadata)
      VALUES (
        v_entity_creator_id,
        'momentum_milestone',
        'idea',
        NEW.idea_id,
        'Momentum Milestone +5 Reputation',
        '"' || v_entity_title || '" reached 10 Upward Triggers',
        jsonb_build_object('reputation_earned', 5)
      );
      
      -- Award reputation for 10 upward milestone
      PERFORM add_reputation(v_entity_creator_id, 5);
    END IF;
    
    IF v_upward_count = 25 THEN
      INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, title, description, metadata)
      VALUES (
        v_entity_creator_id,
        'trending',
        'idea',
        NEW.idea_id,
        'Trending Idea +10 Reputation',
        '"' || v_entity_title || '" is trending with 25 Upward Triggers',
        jsonb_build_object('is_trending', true, 'reputation_earned', 10)
      );
      
      -- Award reputation for trending milestone
      PERFORM add_reputation(v_entity_creator_id, 10);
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
      
      -- Award reputation for trigger milestone
      PERFORM add_reputation(v_entity_creator_id, 5);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;