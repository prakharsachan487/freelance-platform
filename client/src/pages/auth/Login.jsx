import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { Briefcase } from 'lucide-react';
import { useState } from 'react';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState('');
  const { login, loading, error: authError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    if (!email.trim()) { setValidationError('Email is required'); return; }
    if (!password) { setValidationError('Password is required'); return; }
    const res = await login(email, password);
    if (res.success) navigate('/');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 flex-col justify-between p-12">
        <div className="flex items-center gap-2 text-white font-semibold">
          <div className="w-7 h-7 rounded-md bg-indigo-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4" />
          </div>
          <span>FreelanceHub</span>
        </div>
        <div className="space-y-4">
          <h2 className="text-3xl font-semibold text-white tracking-tight">
            Welcome back
          </h2>
          <p className="text-slate-400 text-base leading-relaxed max-w-sm">
            Sign in to manage your projects, proposals, and collaborate with your team.
          </p>
        </div>
        <p className="text-slate-600 text-xs">
          &copy; {new Date().getFullYear()} FreelanceHub
        </p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden flex items-center gap-2 font-semibold text-slate-900 mb-2">
            <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4" />
            </div>
            FreelanceHub
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Sign in</h1>
            <p className="text-sm text-slate-500 mt-1">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-indigo-600 hover:text-indigo-700 font-medium">
                Create one
              </Link>
            </p>
          </div>

          <Alert type="error" message={validationError || authError} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-xs text-slate-500 hover:text-slate-700 font-medium focus:outline-none"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              }
            />
            <Button type="submit" variant="primary" size="md" className="w-full" isLoading={loading}>
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
