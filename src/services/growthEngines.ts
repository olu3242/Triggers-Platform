import { supabase } from '../lib/supabase';

export type CommunitySignal = 'upward' | 'try_again';

export interface CommunitySignalResult {
  voteId?: string;
  ideaId: string;
  signal?: CommunitySignal;
  action: 'cast' | 'changed' | 'retracted' | 'unchanged' | 'blocked';
  duplicate: boolean;
}

function commandKey(prefix: string): string {
  return `${prefix}:${crypto.randomUUID()}`;
}

export async function castCommunitySignal(ideaId: string, signal: CommunitySignal) {
  const { data, error } = await supabase.rpc('cast_community_signal', {
    p_idea_id: ideaId,
    p_signal: signal,
    p_idempotency_key: commandKey('signal'),
  });
  if (error) throw error;
  const result = data as CommunitySignalResult;
  if (result.action === 'blocked') throw new Error('Community signal rate limit reached.');
  return result;
}

export async function retractCommunitySignal(ideaId: string) {
  const { data, error } = await supabase.rpc('retract_community_signal', {
    p_idea_id: ideaId,
    p_idempotency_key: commandKey('signal-retract'),
  });
  if (error) throw error;
  return data as CommunitySignalResult;
}

export async function getReferralCode(): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_referral_code');
  if (error) throw error;
  return data as string;
}

export async function attributeReferral(code: string) {
  const { data, error } = await supabase.rpc('attribute_referral', {
    p_code: code,
    p_idempotency_key: commandKey('referral'),
  });
  if (error) throw error;
  return data as { attributed: boolean; referralId?: string; duplicate?: boolean; reason?: string };
}

export interface CreatedInvitation {
  invitationId: string;
  token: string;
  expiresAt: string;
  duplicate: boolean;
}

export async function createGrowthInvitation(input: {
  triggerId: string;
  recipientEmail: string;
  role: 'member' | 'contributor';
  expiresInHours?: number;
}) {
  const { data, error } = await supabase.rpc('create_growth_invitation', {
    p_trigger_id: input.triggerId,
    p_recipient_email: input.recipientEmail,
    p_role_name: input.role,
    p_expires_in_hours: input.expiresInHours ?? 168,
    p_idempotency_key: commandKey('invitation-create'),
  });
  if (error) throw error;
  return data as unknown as CreatedInvitation;
}

export async function redeemGrowthInvitation(token: string) {
  const { data, error } = await supabase.rpc('redeem_growth_invitation', {
    p_token: token,
    p_purpose: 'squad_membership',
    p_idempotency_key: commandKey('invitation-redeem'),
  });
  if (error) throw error;
  const result = data as { accepted: boolean; invitationId: string; triggerId: string; role: string; duplicate: boolean };
  if (!result.accepted) throw new Error('Invitation is invalid or unavailable.');
  return result;
}
