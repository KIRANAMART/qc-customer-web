/** Wording of the wireframe (CAT-W5.3); the rules themselves come with the orders module (KAN-86). */
export function ReturnsNote() {
  return (
    <section aria-labelledby='returns' className='flex flex-col gap-1.5'>
      <h2 id='returns' className='text-lg font-bold sm:text-xl'>
        Returns and payment
      </h2>
      <p className='text-muted-foreground text-sm'>
        Return it at the door if it is damaged, wrong or past its date. Refund to the way you paid.
        No return cost. Pay by UPI, card or cash.
      </p>
    </section>
  );
}
