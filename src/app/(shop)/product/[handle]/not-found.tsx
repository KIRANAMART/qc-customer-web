import { MissingPage } from '@/features/catalog/components/missing-page';

export default function ProductNotFound() {
  return (
    <MissingPage
      title="This product isn't here any more"
      text='It was removed or the link is wrong. Pick a category to go on.'
    />
  );
}
