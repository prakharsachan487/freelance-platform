import { Star } from 'lucide-react';

export const RatingStars = ({ rating = 0, size = 'md', interactive = false, onChange }) => {
  const sizes = { sm: 'w-3 h-3', md: 'w-4 h-4', lg: 'w-5 h-5' };
  const iconSize = sizes[size] ?? sizes.md;

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconSize} transition-colors ${
            star <= rating
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-200 fill-slate-200'
          } ${interactive ? 'cursor-pointer hover:text-amber-400 hover:fill-amber-400' : ''}`}
          onClick={interactive && onChange ? () => onChange(star) : undefined}
        />
      ))}
    </div>
  );
};
