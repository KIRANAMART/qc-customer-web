import { tokens } from '@kiranamart/tokens';
import type { MetadataRoute } from 'next';

// /manifest.webmanifest: name and colours for "Add to home screen" on phones.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KiranaMart',
    short_name: 'KiranaMart',
    description: 'Groceries and daily essentials delivered in minutes.',
    start_url: '/',
    display: 'standalone',
    background_color: tokens.colors.light.background,
    theme_color: tokens.colors.light.primary
  };
}
