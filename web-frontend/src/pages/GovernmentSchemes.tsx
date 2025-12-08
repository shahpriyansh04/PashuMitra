import { useState } from 'react';
import {
  Filter,
  CheckCircle,
  FileCheck,
  ExternalLink,
  Landmark,
  Sparkles,
  TrendingUp,
  Shield,
  Wheat,
  Heart,
  PiggyBank,
  Clock,
  ArrowRight,
  Star
} from 'lucide-react';
import { mockGovernmentSchemes, mockSchemeApplications } from '../data/mockData';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';

type TabType = 'all' | 'applied' | 'active';

const GovernmentSchemes = () => {
  const [activeTab, setActiveTab] = useState<TabType>('all');

  const activeSchemes = mockGovernmentSchemes.filter((scheme) =>
    mockSchemeApplications.some(
      (app) => app.schemeId === scheme.id && app.status === 'approved'
    )
  );

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'approved':
        return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };
      case 'in_progress':
        return { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' };
      case 'submitted':
        return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' };
      case 'rejected':
        return { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' };
      default:
        return { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'health':
        return Heart;
      case 'insurance':
        return Shield;
      case 'subsidy':
        return PiggyBank;
      case 'modernization':
        return TrendingUp;
      case 'feed':
        return Wheat;
      default:
        return Landmark;
    }
  };

  const getCategoryStyle = (category: string) => {
    const styles: Record<string, { bg: string; text: string; iconBg: string }> = {
      health: { bg: 'bg-rose-50', text: 'text-rose-700', iconBg: 'from-rose-500 to-red-500' },
      insurance: { bg: 'bg-purple-50', text: 'text-purple-700', iconBg: 'from-purple-500 to-violet-500' },
      subsidy: { bg: 'bg-emerald-50', text: 'text-emerald-700', iconBg: 'from-emerald-500 to-teal-500' },
      modernization: { bg: 'bg-sky-50', text: 'text-sky-700', iconBg: 'from-sky-500 to-blue-500' },
      feed: { bg: 'bg-amber-50', text: 'text-amber-700', iconBg: 'from-amber-500 to-orange-500' },
      breed: { bg: 'bg-pink-50', text: 'text-pink-700', iconBg: 'from-pink-500 to-rose-500' },
    };
    return styles[category] || { bg: 'bg-slate-50', text: 'text-slate-700', iconBg: 'from-slate-500 to-slate-600' };
  };

  const tabs = [
    { id: 'all' as TabType, label: 'Schemes for You', icon: Filter, color: 'emerald' },
    { id: 'applied' as TabType, label: 'Forms Filled', icon: FileCheck, color: 'sky' },
    { id: 'active' as TabType, label: 'Active Schemes', icon: CheckCircle, color: 'emerald' },
  ];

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
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold shadow-lg shadow-amber-500/30 hover:shadow-xl hover:shadow-amber-500/40 transition-all">
            <Sparkles className="w-5 h-5" />
            <span>Recommend Schemes</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white border-2 border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Filter className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{mockGovernmentSchemes.length}</p>
              <p className="text-sm text-slate-500">Available Schemes</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white border-2 border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-blue-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <FileCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{mockSchemeApplications.length}</p>
              <p className="text-sm text-slate-500">Applications Filed</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white border-2 border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{activeSchemes.length}</p>
              <p className="text-sm text-slate-500">Active Benefits</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 p-1.5 bg-slate-100 rounded-xl w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all",
                  activeTab === tab.id
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-800"
                )}
              >
                <Icon className={cn(
                  "w-4 h-4",
                  activeTab === tab.id ? "text-emerald-600" : "text-slate-400"
                )} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Schemes for You Tab */}
        {activeTab === 'all' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {mockGovernmentSchemes.map((scheme) => {
                const CategoryIcon = getCategoryIcon(scheme.category);
                const categoryStyle = getCategoryStyle(scheme.category);
                return (
                  <GlowCard key={scheme.id} glowColor="green" className="h-full">
                    <div className="h-full flex flex-col">
                      <div className="flex items-start gap-4 mb-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0",
                          `bg-gradient-to-br ${categoryStyle.iconBg}`
                        )}>
                          <CategoryIcon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-slate-800 mb-2 line-clamp-2">
                            {scheme.name}
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            <span className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-semibold capitalize",
                              categoryStyle.bg, categoryStyle.text
                            )}>
                              {scheme.category}
                            </span>
                            {scheme.isEligible && (
                              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Eligible
                              </span>
                            )}
                            {scheme.isPopular && (
                              <span className="px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-lg flex items-center gap-1">
                                <Star className="w-3 h-3" /> Popular
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 mb-4 line-clamp-2">{scheme.description}</p>

                      <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                        <h4 className="text-sm font-semibold text-emerald-800 mb-1">Benefits</h4>
                        <p className="text-sm text-emerald-700 line-clamp-2">{scheme.benefits}</p>
                      </div>

                      <div className="flex-1">
                        <h4 className="text-sm font-semibold text-slate-700 mb-2">Eligibility Criteria</h4>
                        <ul className="space-y-1.5">
                          {scheme.eligibility.slice(0, 3).map((criteria, idx) => (
                            <li key={idx} className="flex items-start text-sm text-slate-600">
                              <CheckCircle className="w-4 h-4 text-emerald-500 mr-2 flex-shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{criteria}</span>
                            </li>
                          ))}
                          {scheme.eligibility.length > 3 && (
                            <li className="text-sm text-slate-500 ml-6">
                              +{scheme.eligibility.length - 3} more criteria
                            </li>
                          )}
                        </ul>
                      </div>

                      <div className="pt-4 mt-auto">
                        <a
                          href={scheme.applicationLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                        >
                          <span>Visit Portal</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </GlowCard>
                );
              })}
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
          </div>
        )}

        {/* Forms Filled Tab */}
        {activeTab === 'applied' && (
          <GlowCard glowColor="green">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
                <FileCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">Your Applications</h2>
                <p className="text-xs text-slate-500">Track your submitted applications</p>
              </div>
            </div>

            {mockSchemeApplications.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <FileCheck className="w-10 h-10 text-slate-300" />
                </div>
                <p className="text-slate-600 font-medium">No applications yet</p>
                <p className="text-sm text-slate-500 mt-1">
                  Browse available schemes and apply to get started
                </p>
                <button
                  onClick={() => setActiveTab('all')}
                  className="mt-4 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                >
                  View Schemes
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {mockSchemeApplications.map((application) => {
                  const statusStyle = getStatusStyle(application.status);
                  return (
                    <div
                      key={application.id}
                      className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border-2 border-slate-200 hover:border-emerald-200 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                          <Landmark className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-800">
                            {application.schemeName}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Submitted: {new Date(application.submittedDate).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <span className={cn(
                        "px-3 py-1.5 rounded-lg text-sm font-semibold capitalize border",
                        statusStyle.bg, statusStyle.text, statusStyle.border
                      )}>
                        {application.status.replace('_', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>
        )}

        {/* Active Schemes Tab */}
        {activeTab === 'active' && (
          <GlowCard glowColor="green">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">Active Benefits</h2>
                <p className="text-xs text-slate-500">Schemes you're currently enrolled in</p>
              </div>
            </div>

            {activeSchemes.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-10 h-10 text-slate-300" />
                </div>
                <p className="text-slate-600 font-medium">No active schemes yet</p>
                <p className="text-sm text-slate-500 mt-1">
                  Apply for eligible schemes to start receiving benefits
                </p>
                <button
                  onClick={() => setActiveTab('all')}
                  className="mt-4 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                >
                  Browse Schemes
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeSchemes.map((scheme) => {
                  const CategoryIcon = getCategoryIcon(scheme.category);
                  const categoryStyle = getCategoryStyle(scheme.category);
                  return (
                    <div
                      key={scheme.id}
                      className="p-5 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center",
                            `bg-gradient-to-br ${categoryStyle.iconBg}`
                          )}>
                            <CategoryIcon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-800">{scheme.name}</h3>
                            <span className={cn(
                              "text-xs font-medium capitalize px-2 py-0.5 rounded",
                              categoryStyle.bg, categoryStyle.text
                            )}>
                              {scheme.category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-xs font-semibold">Active</span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 mb-4">{scheme.description}</p>
                      <a
                        href={scheme.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                      >
                        View Details
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>
        )}
      </div>
    </div>
  );
};

export default GovernmentSchemes;
