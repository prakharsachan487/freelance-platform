import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Briefcase, Menu, X, Plus, LogOut } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileOpen(false);
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const clientLinks = [
    { label: 'My Projects', path: '/client/dashboard' },
    { label: 'Find Freelancers', path: '/client/freelancers' },
    { label: 'Reviews', path: '/client/reviews' },
    { label: 'History', path: '/client/history' },
  ];

  const freelancerLinks = [
    { label: 'Find Work', path: '/freelancer/projects' },
    { label: 'My Proposals', path: '/freelancer/proposals' },
    { label: 'Active Projects', path: '/freelancer/dashboard' },
    { label: 'Reviews', path: '/freelancer/reviews' },
  ];

  const navLinks = isAuthenticated
    ? user?.role === 'CLIENT'
      ? clientLinks
      : freelancerLinks
    : [];

  const linkCls = (path) =>
    `text-sm transition-colors ${
      isActive(path)
        ? 'text-slate-900 font-semibold'
        : 'text-slate-500 hover:text-slate-900 font-medium'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold text-slate-900 tracking-tight"
          >
            <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4" />
            </div>
            <span>FreelanceHub</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            {!isAuthenticated && (
              <Link to="/" className={linkCls('/')}>
                Home
              </Link>
            )}
            {navLinks.map((link) => (
              <Link key={link.path} to={link.path} className={linkCls(link.path)}>
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Auth */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {user?.role === 'CLIENT' && (
                  <Link to="/client/dashboard">
                    <Button variant="primary" size="sm">
                      <Plus className="w-3.5 h-3.5" />
                      Post Project
                    </Button>
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 text-sm hover:opacity-80 transition-opacity"
                >
                  <Avatar name={user?.name} size="sm" />
                  <span className="font-medium text-slate-700 hidden lg:block">{user?.name}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-slate-400 hover:text-slate-700 transition-colors p-1"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Sign in</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 py-4 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive(link.path)
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-3 border-t border-slate-200 mt-3 space-y-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:text-slate-900"
                  >
                    <Avatar name={user?.name} size="xs" />
                    <span>{user?.name} — {user?.role}</span>
                  </Link>
                  {user?.role === 'CLIENT' && (
                    <Link to="/client/dashboard" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="sm" className="w-full">
                        <Plus className="w-3.5 h-3.5" />
                        Post Project
                      </Button>
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:text-rose-600 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">Sign in</Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">Get started</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
