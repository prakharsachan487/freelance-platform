// Avatar component — displays initials-based avatar for users
export const Avatar = ({ name, size = 'md', className = '' }) => {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  const initial = name ? name.charAt(0).toUpperCase() : '?';

  // Deterministic color from name
  const colors = [
    'bg-indigo-600',
    'bg-violet-600',
    'bg-blue-600',
    'bg-teal-600',
    'bg-emerald-600',
    'bg-amber-600',
    'bg-rose-600',
  ];
  const colorIndex = name ? name.charCodeAt(0) % colors.length : 0;
  const bgColor = colors[colorIndex];

  return (
    <div
      className={`${sizes[size] ?? sizes.md} ${bgColor} text-white rounded-full flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
    >
      {initial}
    </div>
  );
};
