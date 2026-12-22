import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhoneStep } from './phone-step';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';

const noop = () => {};

afterEach(() => vi.unstubAllGlobals());

describe('PhoneStep', () => {
  it('Continue stays disabled until 10 digits; formats 5 + 5', () => {
    renderWithQuery(
      <PhoneStep onSent={noop} onGoogle={noop} onGoogleError={noop} onUseEmail={noop} />
    );
    const input = screen.getByLabelText('Mobile number');
    const button = screen.getByRole('button', { name: 'Continue' });
    fireEvent.change(input, { target: { value: '98765' } });
    expect(button).toBeDisabled();
    fireEvent.change(input, { target: { value: '9876543210' } });
    expect(input).toHaveValue('98765 43210');
    expect(button).toBeEnabled();
  });

  it('shows the rule for a number that is not a mobile', () => {
    renderWithQuery(
      <PhoneStep onSent={noop} onGoogle={noop} onGoogleError={noop} onUseEmail={noop} />
    );
    const input = screen.getByLabelText('Mobile number');
    fireEvent.change(input, { target: { value: '1234567890' } });
    fireEvent.blur(input);
    expect(screen.getByText(/starting with 6, 7, 8 or 9/)).toBeInTheDocument();
  });

  it('sends the OTP and hands the normalised number on', async () => {
    const sent = { phone: '+919876543210', expiresAt: 'x', resendAvailableAt: 'y', resendsLeft: 3 };
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/auth/google/config'
          ? jsonResponse(200, { clientId: null })
          : jsonResponse(200, sent)
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    const onSent = vi.fn();
    renderWithQuery(
      <PhoneStep onSent={onSent} onGoogle={noop} onGoogleError={noop} onUseEmail={noop} />
    );
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(onSent).toHaveBeenCalledWith('+919876543210', sent));
    expect(fetchMock.mock.calls.map((c) => c[0])).toContain('/api/auth/otp/request');
  });

  it('rate limited: countdown message and Continue blocked', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse(429, { code: 'OTP_RESEND_LIMIT', message: 'x', retry_after: 892 })
        )
    );
    renderWithQuery(
      <PhoneStep onSent={noop} onGoogle={noop} onGoogleError={noop} onUseEmail={noop} />
    );
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      await screen.findByText(/Too many OTP requests for this number\. Try again in 14:5\d/)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });

  it('network error keeps the number and shows the request id', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse(502, { code: 'SERVER_ERROR', message: 'x', request_id: 'req_7f3a' })
        )
    );
    renderWithQuery(
      <PhoneStep onSent={noop} onGoogle={noop} onGoogleError={noop} onUseEmail={noop} />
    );
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      await screen.findByText(/Couldn't send the OTP\. .*Request id req_7f3a\./)
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Mobile number')).toHaveValue('98765 43210');
  });
});
