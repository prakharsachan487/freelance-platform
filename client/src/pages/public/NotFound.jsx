import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';

export const NotFound = () => {
  return (
    <div className="min-h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-6xl font-extrabold text-indigo-600">404</h1>
      <h2 className="text-2xl font-bold text-slate-900 mt-4">Page Not Found</h2>
      <p className="text-slate-600 mt-2 max-w-md">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button variant="primary">Return Home</Button>
      </Link>
    </div>
  );
};
