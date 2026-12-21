/** Login/account pages: full width on phones, a 420 px card on desktop (same size as the dialog). */
export function AuthPageCard({ children }: { children: React.ReactNode }) {
  return (
    <div className='mx-auto w-full max-w-[420px] px-4 py-6 sm:py-12'>
      <div className='sm:bg-card sm:rounded-xl sm:p-6 sm:shadow-sm sm:ring-1 sm:ring-foreground/10'>
        {children}
      </div>
    </div>
  );
}
