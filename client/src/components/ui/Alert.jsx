export const Alert = ({ type = 'info', message, className = '' }) => {
  if (!message) return null;

  const styles = {
    error: 'bg-rose-50 border-rose-200 text-rose-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-700',
    info: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  };

  return (
    <div className={`border rounded-lg px-4 py-3 text-sm font-medium ${styles[type] ?? styles.info} ${className}`}>
      {message}
    </div>
  );
};
