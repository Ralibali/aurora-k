import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TransportDocumentButton } from './TransportDocumentButton';

const mock = vi.hoisted(() => ({
  save: vi.fn(),
  render: vi.fn(),
  image: vi.fn(),
  waits: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { warning: mock.warning, error: mock.error, success: vi.fn() } }));
vi.mock('@/hooks/useData', () => ({ useSettings: () => ({ data: { company_name: 'Linköpings Åkeri AB' } }) }));
vi.mock('@/features/waiting-time/use-waiting-times', () => ({ loadWaitingTimes: mock.waits }));
vi.mock('./transport-document', async importOriginal => ({
  ...(await importOriginal<typeof import('./transport-document')>()),
  renderTransportDocuments: mock.render,
  imageDataUrl: mock.image,
}));

const assignment = (id: string, signature: string | null = null) => ({
  id, title: 'Leverans', status: 'completed', scheduled_start: '2026-11-30T07:00:00Z', signature_url: signature,
});

beforeEach(() => {
  vi.clearAllMocks();
  mock.render.mockReturnValue({ save: mock.save });
  mock.image.mockResolvedValue('data:image/png;base64,AAAA');
  mock.waits.mockResolvedValue([]);
});

describe('consignment note download', () => {
  it('loads waiting time and only the recorded signatures, then saves one PDF named after the assignment', async () => {
    render(<TransportDocumentButton assignments={[assignment('abcdef12-0000', 'https://storage.test/sign.png')]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fraktsedel' }));
    await waitFor(() => expect(mock.save).toHaveBeenCalledWith('Fraktsedel-ABCDEF12.pdf'));
    expect(mock.waits).toHaveBeenCalledWith(['abcdef12-0000']);
    expect(mock.image).toHaveBeenCalledWith('https://storage.test/sign.png');
    const [documents] = mock.render.mock.calls[0];
    expect(documents[0]).toMatchObject({ number: 'ABCDEF12', company: { name: 'Linköpings Åkeri AB' }, signature: { image: 'data:image/png;base64,AAAA', recorded: true } });
  });

  it('still prints several notes when waiting time cannot be read, and says so', async () => {
    mock.waits.mockRejectedValue(new Error('offline'));
    render(<TransportDocumentButton assignments={[assignment('aaaaaaaa-1'), assignment('bbbbbbbb-2')]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fraktsedlar (2)' }));
    await waitFor(() => expect(mock.save).toHaveBeenCalledWith(expect.stringMatching(/^Fraktsedlar-\d{4}-\d{2}-\d{2}-2st\.pdf$/)));
    expect(mock.warning).toHaveBeenCalledWith(expect.stringContaining('Väntetiderna'));
    expect(mock.image).not.toHaveBeenCalled();
  });

  it('reports a rendering failure instead of failing silently', async () => {
    mock.render.mockImplementation(() => { throw new Error('jsPDF'); });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<TransportDocumentButton assignments={[assignment('cccccccc-3')]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fraktsedel' }));
    await waitFor(() => expect(mock.error).toHaveBeenCalledWith('Fraktsedeln kunde inte skapas. Försök igen.'));
  });

  it('is disabled without assignments', () => {
    render(<TransportDocumentButton assignments={[]} />);
    expect(screen.getByRole('button', { name: 'Fraktsedel' })).toBeDisabled();
  });
});
