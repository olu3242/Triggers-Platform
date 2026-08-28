import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GlobalInnovationFeed, type CommunityIdeaLoader } from './GlobalInnovationFeed';

afterEach(cleanup);

describe('GlobalInnovationFeed states', () => {
  it('shows an explicit error without also claiming the result is empty', async () => {
    const loadIdeas: CommunityIdeaLoader = vi.fn().mockRejectedValue(new Error('momentum_score is unavailable'));

    render(<GlobalInnovationFeed loadIdeas={loadIdeas} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Community ideas could not be loaded');
    expect(screen.queryByText('No ideas match this filter yet.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled();
  });

  it('shows the empty state only after a successful empty query', async () => {
    const loadIdeas: CommunityIdeaLoader = vi.fn().mockResolvedValue([]);

    render(<GlobalInnovationFeed loadIdeas={loadIdeas} />);

    expect(await screen.findByText('No ideas match this filter yet.')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('passes the selected filter to the loader', async () => {
    const loadIdeas: CommunityIdeaLoader = vi.fn().mockResolvedValue([]);
    render(<GlobalInnovationFeed loadIdeas={loadIdeas} />);
    await screen.findByText('No ideas match this filter yet.');

    fireEvent.click(screen.getByRole('button', { name: /trending/i }));

    await waitFor(() => expect(loadIdeas).toHaveBeenLastCalledWith('trending'));
  });
});
