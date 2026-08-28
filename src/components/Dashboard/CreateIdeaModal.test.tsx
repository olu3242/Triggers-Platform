import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreateIdeaModal } from './CreateIdeaModal';
import { IdeaSubmissionError, type Idea } from '../../services/ideaSubmission';

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('../../hooks/useLegalConsent', () => ({
  useLegalConsent: () => ({ hasAccepted: true, loading: false, refreshConsent: vi.fn() }),
}));

const persistedIdea = {
  id: 'idea-1',
  title: 'Safer neighborhood crossings',
  description: 'Create safer pedestrian crossings near schools.',
  category: 'civic',
} as Idea;

describe('CreateIdeaModal', () => {
  it('preserves form contents after failure and succeeds on retry without duplication', async () => {
    const submit = vi.fn()
      .mockRejectedValueOnce(new IdeaSubmissionError(
        'NETWORK_ERROR',
        "We couldn't reach the platform. Check your connection and try again.",
        true,
      ))
      .mockResolvedValueOnce(persistedIdea);
    const onCreated = vi.fn();

    render(<CreateIdeaModal onClose={vi.fn()} onCreated={onCreated} submitIdeaAction={submit} />);
    fireEvent.change(screen.getByLabelText('Trigger Title'), { target: { value: persistedIdea.title } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: persistedIdea.description } });
    fireEvent.change(screen.getByLabelText('Trigger Type'), { target: { value: 'civic' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Trigger' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the platform");
    expect(screen.getByLabelText('Trigger Title')).toHaveValue(persistedIdea.title);
    expect(screen.getByLabelText('Description')).toHaveValue(persistedIdea.description);
    expect(screen.getByLabelText('Trigger Type')).toHaveValue('civic');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Trigger submitted successfully.');
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('idea-1'));
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('does not show Retry for non-retryable validation failures', async () => {
    const submit = vi.fn().mockRejectedValue(new IdeaSubmissionError(
      'VALIDATION_FAILED',
      'Some Trigger information is invalid. Review the highlighted fields and try again.',
      false,
    ));
    render(<CreateIdeaModal onClose={vi.fn()} onCreated={vi.fn()} submitIdeaAction={submit} />);
    fireEvent.change(screen.getByLabelText('Trigger Title'), { target: { value: persistedIdea.title } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: persistedIdea.description } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Trigger' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Review the highlighted fields');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });
});
