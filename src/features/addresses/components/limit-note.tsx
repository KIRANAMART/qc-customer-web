export function LimitNote({ limit }: { limit: number }) {
  return (
    <p className='text-muted-foreground text-sm'>
      You have {limit} saved addresses, the most we can keep. Delete one to add another.
    </p>
  );
}
