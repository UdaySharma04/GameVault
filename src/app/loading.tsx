export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <div className="skeleton h-10 w-64 rounded-xl" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full rounded" />
      <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[2/3] rounded-xl" />
            <div className="skeleton mt-2.5 h-4 w-3/4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
