import { Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer = () => (
  <footer className="bg-white border-t border-slate-200 mt-auto">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 text-slate-700 font-semibold">
          <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center text-white">
            <Briefcase className="w-3.5 h-3.5" />
          </div>
          <span>FreelanceHub</span>
        </Link>
        <p className="text-sm text-slate-400">
          &copy; {new Date().getFullYear()} FreelanceHub. Professional freelance marketplace.
        </p>
      </div>
    </div>
  </footer>
);
