import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeHero } from './home-hero';

describe('HomeHero', () => {
  it('shows the main heading and a disabled shop button until the catalog exists', () => {
    render(<HomeHero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Groceries delivered in minutes'
    );
    expect(screen.getByRole('button', { name: 'Start shopping' })).toBeDisabled();
  });
});
