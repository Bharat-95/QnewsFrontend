export default function Loading() {
  return (
    <div className="container-q py-8" aria-busy="true">
      <div className="skeleton mb-8 h-10 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="skeleton aspect-[16/10] rounded-none" />
            <div className="space-y-2 p-4">
              <div className="skeleton h-4 w-11/12" />
              <div className="skeleton h-4 w-8/12" />
              <div className="skeleton h-3 w-5/12" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
