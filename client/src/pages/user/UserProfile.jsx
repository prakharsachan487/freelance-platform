import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { RatingStars } from '../../components/ui/RatingStars';
import { Avatar } from '../../components/ui/Avatar';
import { MapPin, Globe, Save, Mail } from 'lucide-react';

export const UserProfile = () => {
  const { user, updateUser } = useAuth();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [headline, setHeadline] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [experience, setExperience] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/users/profile');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    const u = res.data.user;
    setProfileData(u);
    setName(u.name || '');
    if (u.role === 'CLIENT' && u.client_profile) {
      setCompanyName(u.client_profile.company_name || '');
      setWebsite(u.client_profile.website || '');
      setBio(u.client_profile.bio || '');
      setLocation(u.client_profile.location || '');
    } else if (u.role === 'FREELANCER' && u.freelancer_profile) {
      setHeadline(u.freelancer_profile.headline || '');
      setHourlyRate(u.freelancer_profile.hourly_rate || '');
      setExperience(u.freelancer_profile.experience || '');
      setPortfolioUrl(u.freelancer_profile.portfolio_url || '');
      setBio(u.freelancer_profile.bio || '');
      setLocation(u.freelancer_profile.location || '');
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSaving(true);
    const body = { name, bio, location };
    if (user?.role === 'CLIENT') { body.company_name = companyName; body.website = website; }
    else if (user?.role === 'FREELANCER') { body.headline = headline; body.hourly_rate = hourlyRate; body.experience = experience; body.portfolio_url = portfolioUrl; }
    const res = await apiFetch('/users/profile', { method: 'PATCH', body });
    setSaving(false);
    if (!res.ok) { setError(res.error); return; }
    setSuccessMessage('Profile updated successfully.');
    if (updateUser) updateUser(res.data.user);
    fetchProfile();
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your public information and account details</p>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={successMessage} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar */}
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-lg p-5 text-center space-y-4">
            <Avatar name={profileData?.name} size="xl" className="mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">{profileData?.name}</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border border-slate-200 bg-slate-50 text-slate-600">
                {profileData?.role}
              </span>
            </div>
            {profileData?.ratingSummary && (
              <div className="pt-3 border-t border-slate-200 space-y-1">
                <RatingStars rating={Math.round(profileData.ratingSummary.average)} size="sm" />
                <p className="text-xs text-slate-500">
                  {profileData.ratingSummary.average} avg ({profileData.ratingSummary.count} review{profileData.ratingSummary.count !== 1 ? 's' : ''})
                </p>
              </div>
            )}
            <div className="text-xs text-slate-400 space-y-1.5 text-left pt-2 border-t border-slate-200">
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {profileData?.email}
              </p>
              {location && (
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {location}
                </p>
              )}
              {(website || portfolioUrl) && (
                <p className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <a
                    href={website || portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 truncate"
                  >
                    {(website || portfolioUrl).replace(/^https?:\/\//, '')}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="border-b border-slate-200 pb-4 mb-6">
              <h3 className="text-sm font-semibold text-slate-900">Edit profile information</h3>
            </div>

            <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} required />

            {user?.role === 'CLIENT' && (
              <>
                <Input
                  label="Company name"
                  placeholder="e.g. Acme Innovations"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
                <Input
                  label="Website URL"
                  type="url"
                  placeholder="https://example.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </>
            )}

            {user?.role === 'FREELANCER' && (
              <>
                <Input
                  label="Professional headline"
                  placeholder="e.g. Senior Full-Stack Developer"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Hourly rate (USD/hr)"
                    type="number"
                    placeholder="e.g. 45"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                  />
                  <Input
                    label="Experience"
                    placeholder="e.g. 5+ Years"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>
                <Input
                  label="Portfolio / GitHub URL"
                  type="url"
                  placeholder="https://github.com/username"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                />
              </>
            )}

            <Input
              label="Location"
              placeholder="e.g. New York, USA"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">Bio</label>
              <textarea
                rows={4}
                className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-400 resize-y hover:border-slate-400 transition-colors"
                placeholder="Tell others about your background and expertise..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <Button type="submit" variant="primary" size="sm" isLoading={saving}>
                <Save className="w-4 h-4" />
                Save changes
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
