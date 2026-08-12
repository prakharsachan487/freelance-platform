// Lightweight, composable Card components
export const Card = ({ children, className = '' }) => (
  <div className={`bg-white border border-slate-200 rounded-lg overflow-hidden ${className}`}>
    {children}
  </div>
);

export const CardHeader = ({ children, className = '' }) => (
  <div className={`px-5 py-4 border-b border-slate-200 ${className}`}>{children}</div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={`px-5 py-4 border-t border-slate-200 bg-slate-50 ${className}`}>{children}</div>
);
