export const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-2',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div
        className={`${sizes[size] ?? sizes.md} border-slate-300 border-t-indigo-600 rounded-full animate-spin`}
      />
    </div>
  );
};

export const Skeleton = ({ className = '', height = 'h-4' }) => (
  <div className={`bg-slate-100 rounded animate-pulse ${height} ${className}`} />
);

export const PageSkeleton = () => (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
    <div className="border-b border-slate-200 pb-6 space-y-2">
      <Skeleton className="w-48" height="h-7" />
      <Skeleton className="w-72" height="h-4" />
    </div>
    {[1, 2, 3].map((i) => (
      <div key={i} className="border border-slate-200 rounded-lg p-5 space-y-3">
        <Skeleton className="w-2/3" height="h-5" />
        <Skeleton className="w-full" height="h-4" />
        <Skeleton className="w-1/2" height="h-4" />
      </div>
    ))}
  </div>
);
