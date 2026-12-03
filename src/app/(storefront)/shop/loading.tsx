/**
 * Shop loading skeleton.
 *
 * Mirrors the real page's block structure (header, category rail, product grid)
 * so the layout does not jump when the server response arrives.
 */
export default function ShopLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the collection…</span>

      <section className="border-b border-line bg-paper">
        <div className="container-page py-10 sm:py-14">
          <div className="h-3 w-24 animate-pulse rounded-full bg-line" />
          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full max-w-xl">
              <div className="h-3 w-20 animate-pulse rounded-full bg-line" />
              <div className="mt-4 h-11 w-3/4 animate-pulse rounded-xl bg-line sm:h-14" />
              <div className="mt-5 h-4 w-full max-w-md animate-pulse rounded-full bg-line" />
              <div className="mt-2 h-4 w-2/3 max-w-sm animate-pulse rounded-full bg-line" />
            </div>
            <div className="h-4 w-40 shrink-0 animate-pulse rounded-full bg-line" />
          </div>
        </div>
      </section>

      <div className="border-b border-line">
        <div className="container-page flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2">
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="h-9 w-20 animate-pulse rounded-full bg-line"
                style={{ animationDelay: `${index * 60}ms` }}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-32 animate-pulse rounded-full bg-line" />
            <div className="h-9 w-28 animate-pulse rounded-full bg-line" />
          </div>
        </div>
      </div>

      <section className="container-page pt-8 pb-16 sm:pt-10 sm:pb-20">
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="animate-pulse">
              <div className="aspect-[4/5] rounded-[1.5rem] bg-line" />
              <div className="mt-4 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="h-3.5 w-2/3 rounded-full bg-line" />
                  <div className="mt-2 h-3 w-1/2 rounded-full bg-line" />
                </div>
                <div className="h-3.5 w-10 rounded-full bg-line" />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="h-2.5 w-16 rounded-full bg-line" />
                <div className="h-2.5 w-12 rounded-full bg-line" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
