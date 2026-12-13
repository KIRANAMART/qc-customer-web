import { ComingSoon } from '@/features/home/components/coming-soon';
import { HomeHero } from '@/features/home/components/home-hero';

// Placeholder home (KAN-61). Real sections (categories, offers, products) come with the catalog module.
export default function HomePage() {
  return (
    <>
      <HomeHero />
      <ComingSoon />
    </>
  );
}
