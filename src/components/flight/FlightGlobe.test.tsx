import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StoreProvider } from '@/hooks/StoreProvider';
import { FlightGlobe } from '@/components/flight/FlightGlobe';
import { emiratesLeg } from '@/test/fixtures';
import type { Flight } from '@/types/flight';

vi.mock('@/lib/cloudStorage', () => ({
  ensureAnonymousUser: async () => ({ uid: 'test-user' }),
  subscribeCloudData: (
    _uid: string,
    onData: (snapshot: {
      data: unknown;
      fromCache: boolean;
      hasPendingWrites: boolean;
    }) => void,
  ) => {
    queueMicrotask(() =>
      onData({ data: null, fromCache: false, hasPendingWrites: false }),
    );
    return () => undefined;
  },
  saveCloudData: async () => undefined,
  deleteCloudData: async () => undefined,
  cloudErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Cloud error',
}));

const flight = emiratesLeg({
  number: 'EK201',
  departureUtc: '2026-03-09T18:05:00Z',
  arrivalUtc: '2026-03-10T08:00:00Z',
  status: 'enroute',
});

function renderGlobe(value: Flight | null) {
  return render(
    <StoreProvider>
      <FlightGlobe flight={value} />
    </StoreProvider>,
  );
}

describe('FlightGlobe', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the globe heading, route, and legend', async () => {
    renderGlobe(flight);

    expect(
      await screen.findByRole('heading', { name: /route on the globe/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('EK201')).toBeInTheDocument();
    expect(document.body.textContent).toContain('DXB → JFK');
    expect(screen.getByText('Drag to rotate')).toBeInTheDocument();
    expect(screen.getByText('Departure')).toBeInTheDocument();
    expect(screen.getByText('In flight')).toBeInTheDocument();
    expect(screen.getByText('Arrival')).toBeInTheDocument();
  });

  it('toggles the auto-rotation control', async () => {
    renderGlobe(flight);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Pause rotation' }),
    );

    expect(
      screen.getByRole('button', { name: 'Start rotation' }),
    ).toBeInTheDocument();
  });

  it('shows a hint when there is no active route', async () => {
    renderGlobe(null);

    expect(await screen.findByText(/no active route/i)).toBeInTheDocument();
  });
});
