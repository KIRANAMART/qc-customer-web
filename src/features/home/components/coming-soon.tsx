import { Card, CardDescription, CardHeader, CardTitle } from '@kiranamart/ui-web';

const PROMISES = [
  { title: 'Fast delivery', text: 'From a store near you, in minutes.' },
  { title: 'Best prices', text: 'Daily offers on everyday items.' },
  { title: 'Fresh stock', text: 'Fruits and vegetables checked every day.' }
] as const;

export function ComingSoon() {
  return (
    <section aria-labelledby='why-kiranamart' className='mx-auto max-w-6xl px-4 py-10'>
      <h2 id='why-kiranamart' className='mb-4 text-xl font-bold'>
        Why KiranaMart
      </h2>
      <ul className='grid gap-4 md:grid-cols-3'>
        {PROMISES.map((item) => (
          <li key={item.title}>
            <Card>
              <CardHeader>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.text}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
