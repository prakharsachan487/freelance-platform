import { Link } from 'react-router-dom';

export const NextActionBanner = ({ title, description, actionText, actionLink, onActionClick, type = 'info' }) => {
  if (!title) return null;

  const styles = {
    info: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    error: 'bg-rose-50 border-rose-200 text-rose-900',
  };

  const btnStyles = {
    info: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    warning: 'bg-amber-600 hover:bg-amber-700 text-white',
    error: 'bg-rose-600 hover:bg-rose-700 text-white',
  };

  return (
    <div className={`border rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${styles[type] ?? styles.info}`}>
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="text-xs opacity-80">{description}</p>}
      </div>

      {actionText && (
        actionLink ? (
          <Link to={actionLink} className="shrink-0">
            <button className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${btnStyles[type] ?? btnStyles.info}`}>
              {actionText}
            </button>
          </Link>
        ) : onActionClick ? (
          <button
            onClick={onActionClick}
            className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${btnStyles[type] ?? btnStyles.info}`}
          >
            {actionText}
          </button>
        ) : null
      )}
    </div>
  );
};
