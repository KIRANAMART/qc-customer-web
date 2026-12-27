import { MissingPage } from '@/features/catalog/components/missing-page';

export default function CategoryNotFound() {
  return (
    <MissingPage
      title="This category isn't here any more"
      text='It was removed or the link is wrong. Pick another category.'
    />
  );
}
