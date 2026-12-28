export function NovelGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="glass overflow-hidden rounded-2xl">
          <div className="skeleton aspect-[2/3] w-full" />
          <div className="space-y-2 p-3.5">
            <div className="skeleton h-4 w-4/5 rounded-md" />
            <div className="skeleton h-3 w-1/2 rounded-md" />
            <div className="flex gap-1 pt-1">
              <div className="skeleton h-4 w-12 rounded-md" />
              <div className="skeleton h-4 w-14 rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
