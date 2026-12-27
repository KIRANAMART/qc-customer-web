import { cn } from '@kiranamart/ui-web';
import type { ShopImage as Image } from '@/lib/shop/types';
import { ShopImage } from '../components/shop-image';

export function PictureThumbs({
  images,
  index,
  onChoose,
  className
}: {
  images: Image[];
  index: number;
  onChoose: (index: number) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {images.map((image, i) => (
        <button
          key={image.sizes.full}
          type='button'
          aria-label={`Show picture ${i + 1}: ${image.alt_text}`}
          aria-pressed={i === index}
          className={cn(
            'focus-visible:ring-ring/50 w-16 rounded-lg border-2 outline-none focus-visible:ring-3 sm:w-18',
            i === index ? 'border-primary' : 'border-border'
          )}
          onClick={() => onChoose(i)}
        >
          <ShopImage image={image} sizes='72px' decorative small className='w-full rounded-md' />
        </button>
      ))}
    </div>
  );
}
