import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Landmark,
  Sparkles,
  Loader2,
  AlertCircle,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { RecommendedScheme, Scheme } from '../types/schemes';
import { errorMessage } from '../services/api';
import { Notice } from '../components/shared/Notice';
import { schemesApi } from '../services/schemesApi';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';

const GovernmentSchemes = () => {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [recommended, setRecommended] = useState<RecommendedScheme[] | null>(null);
  const [isRecommending, setIsRecommending] = useState(false);
  const [recommendError, setRecommendError] = useState('');

  const handleRecommend = async () => {
    setIsRecommending(true);
    setRecommendError('');
    try {
      setRecommended(await schemesApi.getRecommendedSchemes());
    } catch (err) {
      setRecommendError(errorMessage(err, 'Recommendations could not be loaded.'));
    } finally {
      setIsRecommending(false);
    }
  };

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await schemesApi.getAllSchemes();
        setSchemes(data);
      } catch (err) {
        setError(errorMessage(err, 'Failed to load schemes. Please try again later.'));
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen pt-5">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="relative">
            <Loader2 className="w-16 h-16 text-emerald-500 animate-spin" />
            <Sparkles className="w-8 h-8 text-amber-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <p className="text-slate-600 font-medium mt-6">Loading government schemes...</p>
          <p className="text-sm text-slate-500 mt-2">Fetching the latest schemes for you</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen pt-5">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-20 h-20 rounded-full bg-rose-100 flex items-center justify-center mb-6">
            <AlertCircle className="w-10 h-10 text-rose-500" />
          </div>
          <p className="text-slate-800 font-semibold text-lg mb-2">Unable to Load Schemes</p>
          <p className="text-slate-600 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-5">
      <div className="space-y-8 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Landmark className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                <GradientText>Government Schemes</GradientText>
              </h1>
              <p className="text-slate-500 mt-1">
                Explore and apply for livestock and poultry welfare programs
              </p>
            </div>
          </div>
          <button onClick={handleRecommend} disabled={isRecommending} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold shadow-lg shadow-amber-500/30 hover:shadow-xl hover:shadow-amber-500/40 transition-all">
            <Sparkles className="w-5 h-5" />
            <span>Recommend Schemes</span>
          </button>
        </div>

        {/* Stats */}
        <GlowCard glowColor="green">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Landmark className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-800">{schemes.length}</p>
                <p className="text-sm text-slate-500">Available Schemes</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500 mb-1">Last Updated</p>
              <p className="text-sm font-semibold text-slate-700">
                {new Date().toLocaleDateString('en-IN', { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                })}
              </p>
            </div>
          </div>
        </GlowCard>

        {recommendError && <Notice>{recommendError}</Notice>}
        {recommended && (
          <section aria-labelledby="recommended-heading" className="space-y-3">
            <h2 id="recommended-heading" className="text-xl font-bold text-slate-800">Recommended for your farm</h2>
            <p className="text-sm text-slate-600">
              Scored with fixed rules from your profile: animals, state, category, income and farm size. Schemes you cannot apply for are left out.
            </p>
            {recommended.length === 0 && <p className="text-slate-700">No scheme in the list fits your profile.</p>}
            <ol className="space-y-3">
              {recommended.map((scheme) => (
                <li key={scheme.slug} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/schemes/${scheme.slug}`} className="font-semibold text-emerald-700 underline">{scheme.schemeName}</Link>
                    <span className="text-sm font-medium text-slate-700">{scheme.score} points</span>
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    {[...scheme.matching_criteria, ...scheme.missing_criteria].map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Schemes Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {schemes.map((scheme) => (
            <div
              key={scheme._id}
              onClick={() => navigate(`/schemes/${scheme.slug}`)}
              className="cursor-pointer hover:scale-[1.02] transition-transform"
            >
              <GlowCard glowColor="green" className="h-full">
                <div className="h-full flex flex-col">
                {/* Header */}
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg flex-shrink-0">
                    <Landmark className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-slate-800 mb-3 line-clamp-2">
                      {scheme.schemeName}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {scheme.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200"
                        >
                          {tag}
                        </span>
                      ))}
                      {scheme.tags.length > 3 && (
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full border border-slate-200">
                          +{scheme.tags.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Brief Description */}
                <p className="text-sm text-slate-600 mb-4 line-clamp-3 flex-1">
                  {scheme.briefDescription}
                </p>

                {/* Implementing Agency */}
                {scheme.implementingAgency && (
                  <div className="mb-4 p-3 rounded-xl bg-sky-50 border border-sky-200">
                    <p className="text-xs font-semibold text-sky-800 mb-1">Implementing Agency</p>
                    <p className="text-sm text-sky-700">{scheme.implementingAgency}</p>
                  </div>
                )}

                {/* Action Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/schemes/${scheme.slug}`);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all mt-auto"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </GlowCard>
            </div>
          ))}
        </div>

        {/* Info Card */}
        <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-800 mb-2">
                Get Personalized Recommendations
              </h3>
              <p className="text-sm text-emerald-700 mb-4">
                Click the "Recommend Schemes" button to get AI-powered scheme suggestions based on your farm profile,
                livestock type, and eligibility criteria.
              </p>
              <ul className="space-y-2 text-sm text-emerald-700">
                <li className="flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-emerald-500" />
                  <span>Schemes matched to your farm size and type</span>
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-emerald-500" />
                  <span>Priority listing based on benefit amount</span>
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-emerald-500" />
                  <span>Deadline reminders for applications</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Reference Links */}
        {schemes.length > 0 && (
          <GlowCard glowColor="green">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20 flex-shrink-0">
                <ExternalLink className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">Helpful Resources</h3>
                <p className="text-sm text-slate-600">Learn more about government schemes and how to apply</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              <a
                href="https://dahd.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border-2 border-slate-200 hover:border-purple-200 hover:bg-purple-50 transition-all group"
              >
                <span className="text-sm font-medium text-slate-700 group-hover:text-purple-700">
                  Department of Animal Husbandry
                </span>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-purple-500" />
              </a>
              <a
                href="https://nlm.udyamimitra.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border-2 border-slate-200 hover:border-purple-200 hover:bg-purple-50 transition-all group"
              >
                <span className="text-sm font-medium text-slate-700 group-hover:text-purple-700">
                  National Livestock Mission Portal
                </span>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-purple-500" />
              </a>
            </div>
          </GlowCard>
        )}
      </div>
    </div>
  );
};

export default GovernmentSchemes;
