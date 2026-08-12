import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { ArrowRight, Briefcase, MessageSquare, Star, CheckCircle2, Users, Search } from 'lucide-react';

const categories = [
  'Web Development', 'Mobile Apps', 'UI/UX Design', 'Content Writing',
  'Data Science', 'DevOps & Cloud', 'Marketing', 'Video & Animation',
];

const steps = [
  { n: '01', title: 'Post a project', desc: 'Describe your project, set a budget, and a deadline.' },
  { n: '02', title: 'Review proposals', desc: 'Freelancers submit bids. Compare them and accept the best fit.' },
  { n: '03', title: 'Collaborate', desc: 'Work together with milestones, messaging, and file submissions.' },
  { n: '04', title: 'Complete & review', desc: 'Approve deliverables, mark complete, and leave a review.' },
];

export const Home = () => {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user) {
    const isClient = user.role === 'CLIENT';
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-1">
          <p className="text-sm font-medium text-indigo-600">Welcome back</p>
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">{user.name}</h1>
          <p className="text-slate-500">
            You are signed in as a <span className="font-medium text-slate-700">{isClient ? 'Client' : 'Freelancer'}</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isClient ? (
            <>
              <Link to="/client/dashboard" className="group p-5 border border-slate-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50/30 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700">My Projects</p>
                    <p className="text-xs text-slate-500">View active, open, and completed projects</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 mt-0.5 transition-colors" />
                </div>
              </Link>
              <Link to="/client/dashboard" className="group p-5 border border-indigo-200 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-indigo-900">Post a Project</p>
                    <p className="text-xs text-indigo-700/70">Start receiving freelancer proposals</p>
                  </div>
                  <Briefcase className="w-4 h-4 text-indigo-600 mt-0.5" />
                </div>
              </Link>
              <Link to="/client/freelancers" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Find Freelancers</p>
                    <p className="text-xs text-slate-500">Browse and discover top talent</p>
                  </div>
                  <Search className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/client/reviews" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">My Reviews</p>
                    <p className="text-xs text-slate-500">Your reputation and feedback received</p>
                  </div>
                  <Star className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/client/history" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Project History</p>
                    <p className="text-xs text-slate-500">All your past completed projects</p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/profile" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">My Profile</p>
                    <p className="text-xs text-slate-500">Update your company and account info</p>
                  </div>
                  <Users className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
            </>
          ) : (
            <>
              <Link to="/freelancer/projects" className="group p-5 border border-indigo-200 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-indigo-900">Find Work</p>
                    <p className="text-xs text-indigo-700/70">Browse open projects and submit proposals</p>
                  </div>
                  <Search className="w-4 h-4 text-indigo-600 mt-0.5" />
                </div>
              </Link>
              <Link to="/freelancer/dashboard" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Active Projects</p>
                    <p className="text-xs text-slate-500">Manage your active project workspaces</p>
                  </div>
                  <Briefcase className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/freelancer/proposals" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">My Proposals</p>
                    <p className="text-xs text-slate-500">Track your submitted bids and status</p>
                  </div>
                  <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/freelancer/reviews" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">My Reviews</p>
                    <p className="text-xs text-slate-500">Your reputation and client feedback</p>
                  </div>
                  <Star className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/profile" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">My Profile</p>
                    <p className="text-xs text-slate-500">Headline, hourly rate, skills, portfolio</p>
                  </div>
                  <Users className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
              <Link to="/freelancer/history" className="group p-5 border border-slate-200 rounded-lg hover:border-slate-300 hover:bg-slate-50 transition-all">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Project History</p>
                    <p className="text-xs text-slate-500">Completed projects and deliverables</p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-slate-400 mt-0.5" />
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-white py-20 sm:py-28 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              Professional Freelance Marketplace
            </div>
            <h1 className="text-5xl sm:text-6xl font-semibold text-slate-900 tracking-tight text-balance leading-tight">
              Where great work<br className="hidden sm:block" /> gets done
            </h1>
            <p className="text-xl text-slate-500 leading-relaxed max-w-xl">
              Connect with skilled freelancers. Post projects, review proposals, collaborate in a structured workspace, and ship great work together.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/register?role=CLIENT">
                <Button variant="primary" size="lg">
                  Hire talent
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/register?role=FREELANCER">
                <Button variant="outline" size="lg">
                  Find work
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mb-2">Browse by category</p>
            <h2 className="text-2xl font-semibold text-slate-900">Explore popular categories</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat}
                to="/register"
                className="px-4 py-2 text-sm font-medium border border-slate-200 text-slate-700 rounded-lg hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/50 transition-all"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mb-2">How it works</p>
            <h2 className="text-2xl font-semibold text-slate-900">Simple, structured workflow</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s) => (
              <div key={s.n} className="space-y-3">
                <span className="text-4xl font-bold text-slate-100 select-none">{s.n}</span>
                <h3 className="text-base font-semibold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900 rounded-xl p-10 sm:p-14 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold text-white">Ready to get started?</h2>
              <p className="text-slate-400 text-sm">Join FreelanceHub and build something great today.</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/register">
                <Button variant="primary" size="md">Create account</Button>
              </Link>
              <Link to="/login">
                <Button size="md" className="bg-slate-800 hover:bg-slate-700 text-white border-slate-700">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
