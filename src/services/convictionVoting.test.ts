import { describe, expect, it, vi } from 'vitest';
import { persistConvictionVote } from './convictionVoting';

describe('persistConvictionVote', () => {
  it('uses the single trusted database RPC and returns its persisted result', async () => {
    const result = {
      quadraticCost: 9,
      reputationMultiplier: 1.2,
      delegatedPower: 1,
      finalInfluence: 4.6,
      convictionScore: 14.6,
    };
    const client = { rpc: vi.fn().mockResolvedValue({ data: result, error: null }) };

    await expect(persistConvictionVote('idea-1', 3, client)).resolves.toEqual(result);
    expect(client.rpc).toHaveBeenCalledOnce();
    expect(client.rpc).toHaveBeenCalledWith('cast_conviction_vote', {
      p_idea_id: 'idea-1',
      p_vote_count: 3,
    });
  });

  it('rejects invalid vote counts before any mutation', async () => {
    const client = { rpc: vi.fn() };
    await expect(persistConvictionVote('idea-1', 11, client)).rejects.toThrow('between 1 and 10');
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('does not report success when the RPC returns an error or no confirmation', async () => {
    const denied = { rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'Insufficient vote credits' } }) };
    await expect(persistConvictionVote('idea-1', 2, denied)).rejects.toThrow('Insufficient vote credits');

    const missing = { rpc: vi.fn().mockResolvedValue({ data: null, error: null }) };
    await expect(persistConvictionVote('idea-1', 2, missing)).rejects.toThrow('not confirmed');
  });
});

