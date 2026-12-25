export function CardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[16/10] rounded-none" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-4 w-11/12" />
        <div className="skeleton h-4 w-8/12" />
        <div className="skeleton mt-3 h-3 w-16" />
      </div>
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="card flex gap-4 p-4">
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-11/12" />
        <div className="skeleton h-4 w-7/12" />
        <div className="skeleton mt-3 h-3 w-16" />
      </div>
      <div className="skeleton aspect-[4/3] w-28 sm:w-40" />
    </div>
  );
}

export function FeatureSkeleton() {
  return <div className="skeleton aspect-[4/3] w-full rounded-2xl sm:aspect-[16/9]" />;
}
