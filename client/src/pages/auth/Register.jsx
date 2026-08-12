import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Briefcase } from 'lucide-react';

export const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('CLIENT');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState('');
  const { register, loading, error: authError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    if (!name.trim()) { setValidationError('Full name is required'); return; }
    if (!email.trim()) { setValidationError('Email is required'); return; }
    if (!password) { setValidationError('Password is required'); return; }
    if (password.length < 6) { setValidationError('Password must be at least 6 characters'); return; }
    if (password !== confirmPassword) { setValidationError('Passwords do not match'); return; }
    const res = await register(name, email, password, role);
    if (res.success) navigate('/');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex">
      {/* Left dark panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 flex-col justify-between p-12">
        <div className="flex items-center gap-2 text-white font-semibold">
          <div className="w-7 h-7 rounded-md bg-indigo-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4" />
          </div>
          <span>FreelanceHub</span>
        </div>
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold text-white tracking-tight">
              Build something great
            </h2>
            <p className="text-slate-400 text-base leading-relaxed max-w-sm">
              Join thousands of clients and freelancers collaborating on real projects.
            </p>
          </div>
          <div className="space-y-3">
            {[
              'Post projects and receive bids',
              'Collaborate with a structured workspace',
              'Submit and review deliverables',
              'Build your reputation with reviews',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-slate-300 text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                {feature}
              </div>
            ))}
          </div>
        </div>
        <p className="text-slate-600 text-xs">&copy; {new Date().getFullYear()} FreelanceHub</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden flex items-center gap-2 font-semibold text-slate-900 mb-2">
            <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4" />
            </div>
            FreelanceHub
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Create an account</h1>
            <p className="text-sm text-slate-500 mt-1">
              Already have one?{' '}
              <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-medium">
                Sign in
              </Link>
            </p>
          </div>

          <Alert type="error" message={validationError || authError} />

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role selector */}
            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">I want to</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('CLIENT')}
                  className={`px-4 py-3 rounded-lg border text-sm font-medium transition-all text-left space-y-0.5 ${
                    role === 'CLIENT'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-semibold">Hire talent</div>
                  <div className="text-xs opacity-70">Post projects</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('FREELANCER')}
                  className={`px-4 py-3 rounded-lg border text-sm font-medium transition-all text-left space-y-0.5 ${
                    role === 'FREELANCER'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-semibold">Find work</div>
                  <div className="text-xs opacity-70">Submit proposals</div>
                </button>
              </div>
            </div>

            <Input
              label="Full name"
              placeholder="John Smith"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Min. 6 characters"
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
            <Input
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button type="submit" variant="primary" size="md" className="w-full" isLoading={loading}>
              Create {role === 'CLIENT' ? 'client' : 'freelancer'} account
            </Button>
          </form>

          <p className="text-xs text-slate-400 text-center">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
};
