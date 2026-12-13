import { Badge, Button } from '@kiranamart/ui-web';

export function HomeHero() {
  return (
    <section className='bg-muted'>
      <div className='mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 md:py-20'>
        <Badge variant='secondary'>Coming soon</Badge>
        <h1 className='text-3xl font-extrabold tracking-tight md:text-5xl'>
          Groceries delivered in minutes
        </h1>
        <p className='text-muted-foreground max-w-xl text-lg'>
          Fresh fruits, vegetables, dairy and daily essentials from your nearest KiranaMart store.
        </p>
        <Button size='lg' disabled>
          Start shopping
        </Button>
      </div>
    </section>
  );
}
