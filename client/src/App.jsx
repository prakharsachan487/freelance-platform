import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Home } from './pages/public/Home';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { ClientDashboard } from './pages/client/ClientDashboard';
import { ClientProjectDetails } from './pages/client/ClientProjectDetails';
import { BrowseFreelancers } from './pages/client/BrowseFreelancers';
import { FreelancerDashboard } from './pages/freelancer/FreelancerDashboard';
import { BrowseProjects } from './pages/freelancer/BrowseProjects';
import { FreelancerProjectDetails } from './pages/freelancer/FreelancerProjectDetails';
import { MyProposals } from './pages/freelancer/MyProposals';
import { ProjectWorkspace } from './pages/workspace/ProjectWorkspace';
import { MyReviews } from './pages/review/MyReviews';
import { ProjectHistory } from './pages/history/ProjectHistory';
import { UserProfile } from './pages/user/UserProfile';
import { NotFound } from './pages/public/NotFound';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Shared Profile Route */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT', 'FREELANCER', 'ADMIN']}>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />

              {/* Protected Client Routes */}
              <Route
                path="/client/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <ClientDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/client/freelancers"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <BrowseFreelancers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/client/projects/:id"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <ClientProjectDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/client/projects/:id/workspace"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <ProjectWorkspace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/client/history"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <ProjectHistory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/client/reviews"
                element={
                  <ProtectedRoute allowedRoles={['CLIENT']}>
                    <MyReviews />
                  </ProtectedRoute>
                }
              />

              {/* Protected Freelancer Routes */}
              <Route
                path="/freelancer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <FreelancerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/projects"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <BrowseProjects />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/projects/:id"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <FreelancerProjectDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/projects/:id/workspace"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <ProjectWorkspace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/proposals"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <MyProposals />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/history"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <ProjectHistory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/freelancer/reviews"
                element={
                  <ProtectedRoute allowedRoles={['FREELANCER']}>
                    <MyReviews />
                  </ProtectedRoute>
                }
              />

              {/* 404 Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
