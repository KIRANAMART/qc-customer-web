import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OtpInput } from './otp-input';

function Harness({
  onComplete,
  invalid = false
}: {
  onComplete: (c: string) => void;
  invalid?: boolean;
}) {
  const [value, setValue] = useState(invalid ? '111111' : '');
  return <OtpInput value={value} onChange={setValue} onComplete={onComplete} invalid={invalid} />;
}

describe('OtpInput', () => {
  it('pasting 6 digits fills every box and submits', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    const input = screen.getByLabelText('One-time code');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    fireEvent.paste(input, { clipboardData: { getData: () => '48 29-13' } });
    expect(input).toHaveValue('482913');
    expect(onComplete).toHaveBeenCalledWith('482913');
  });

  it('typing submits only on the 6th digit and ignores letters', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    const input = screen.getByLabelText('One-time code');
    fireEvent.change(input, { target: { value: '12a34' } });
    expect(input).toHaveValue('1234');
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '123456' } });
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('after a wrong code the next key starts again', () => {
    render(<Harness onComplete={vi.fn()} invalid />);
    const input = screen.getByLabelText('One-time code');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    fireEvent.keyDown(input, { key: '7' });
    expect(input).toHaveValue('7');
  });
});
