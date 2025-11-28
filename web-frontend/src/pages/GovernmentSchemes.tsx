import { useState } from 'react';
import { Filter, CheckCircle, FileCheck, ExternalLink } from 'lucide-react';
import { mockGovernmentSchemes, mockSchemeApplications } from '../data/mockData';

type FilterType = 'all' | 'eligible' | 'popular';

const GovernmentSchemes = () => {
  const [filter] = useState<FilterType>('all');
  const [selectedScheme, setSelectedScheme] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'applied' | 'active'>('all');

  const filteredSchemes = mockGovernmentSchemes.filter((scheme) => {
    if (filter === 'eligible') return scheme.isEligible;
    if (filter === 'popular') return scheme.isPopular;
    return true;
  });

  const activeSchemes = mockGovernmentSchemes.filter((scheme) =>
    mockSchemeApplications.some(
      (app) => app.schemeId === scheme.id && app.status === 'approved'
    )
  );

  const handleAutoFill = (schemeId: string) => {
    setSelectedScheme(schemeId);
    setTimeout(() => {
      alert('Form auto-filled with your registered details! Review and submit to complete application.');
      setSelectedScheme(null);
    }, 1500);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-100';
      case 'in_progress':
        return 'text-blue-600 bg-blue-100';
      case 'submitted':
        return 'text-yellow-600 bg-yellow-100';
      case 'rejected':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-slate-600 bg-slate-100';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Government Schemes</h1>
        <p className="text-slate-600 mt-1">
          Explore and apply for livestock and poultry welfare programs
        </p>
      </div>

      {/* All schemes tab */}
      <div className="bg-white rounded-lg shadow-md border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">View Government Schemes</h2>
            <div className="hidden"></div>
          </div>
          <div className="mt-4 flex justify-center">
            <div
              className="inline-flex items-center bg-slate-50/60 rounded-full p-1 border border-slate-200 shadow-sm"
              role="tablist"
              aria-label="Government scheme sections"
            >
              <button
                id="tab-all"
                role="tab"
                aria-selected={activeTab === 'all'}
                aria-controls="tab-panel-all"
                tabIndex={activeTab === 'all' ? 0 : -1}
                className={`group inline-flex items-center gap-2 px-4 h-10 text-sm font-medium rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-500 ${activeTab === 'all'
                  ? 'bg-white text-slate-900 shadow border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                onClick={() => setActiveTab('all')}
              >
                <Filter className={`w-4 h-4 ${activeTab === 'all' ? 'text-green-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                <span>Schemes for You</span>
              </button>
              <button
                id="tab-applied"
                role="tab"
                aria-selected={activeTab === 'applied'}
                aria-controls="tab-panel-applied"
                tabIndex={activeTab === 'applied' ? 0 : -1}
                className={`group inline-flex items-center gap-2 px-4 h-10 text-sm font-medium rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-500 ${activeTab === 'applied'
                  ? 'bg-white text-slate-900 shadow border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                onClick={() => setActiveTab('applied')}
              >
                <FileCheck className={`w-4 h-4 ${activeTab === 'applied' ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                <span>Forms Filled</span>
              </button>
              <button
                id="tab-active"
                role="tab"
                aria-selected={activeTab === 'active'}
                aria-controls="tab-panel-active"
                tabIndex={activeTab === 'active' ? 0 : -1}
                className={`group inline-flex items-center gap-2 px-4 h-10 text-sm font-medium rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-500 ${activeTab === 'active'
                  ? 'bg-white text-slate-900 shadow border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                onClick={() => setActiveTab('active')}
              >
                <CheckCircle className={`w-4 h-4 ${activeTab === 'active' ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                <span>Active Schemes</span>
              </button>
            </div>
          </div>
        </div>
        {activeTab === 'all' && (
          <div id="tab-panel-all" role="tabpanel" aria-labelledby="tab-all" className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredSchemes.map((scheme) => {
                return (
                  <div
                    key={scheme.id}
                    className="border-2 rounded-lg p-6 border-green-300 bg-green-50 h-full flex flex-col"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-800 mb-2">
                          {scheme.name}
                        </h3>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded capitalize">
                            {scheme.category}
                          </span>
                          {scheme.isEligible && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                              Eligible
                            </span>
                          )}
                          {scheme.isPopular && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                              Popular
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 mb-4">{scheme.description}</p>

                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-2">Benefits:</h4>
                      <p className="text-sm text-slate-600">{scheme.benefits}</p>
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-2">
                        Eligibility Criteria:
                      </h4>
                      <ul className="space-y-1">
                        {scheme.eligibility.map((criteria, idx) => (
                          <li key={idx} className="flex items-start text-sm text-slate-600">
                            <span className="text-green-600 mr-2">✓</span>
                            <span>{criteria}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-auto flex space-x-2">
                      <button
                        onClick={() => handleAutoFill(scheme.id)}
                        disabled={selectedScheme === scheme.id}
                        className={`flex-1 px-4 h-11 rounded-lg font-medium transition-all ${
                          selectedScheme === scheme.id
                            ? 'bg-slate-400 text-white cursor-wait'
                            : 'bg-green-600 text-white hover:bg-green-700'
                        }`}
                      >
                        {selectedScheme === scheme.id ? 'Auto-filling...' : 'Auto Fill Form'}
                      </button>
                      <a
                        href={scheme.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center space-x-2 px-4 h-11 w-36 bg-slate-600 text-white rounded-lg hover:bg-slate-700 font-medium shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Visit Portal</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-8 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200 p-6">
              <h3 className="text-lg font-bold text-green-800 mb-3">
                How Auto-Fill Works
              </h3>
              <ul className="space-y-2 text-sm text-green-700">
                <li className="flex items-start">
                  <span className="mr-2">1.</span>
                  <span>
                    Your registered farm details are automatically populated in the official scheme
                    application form
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">2.</span>
                  <span>
                    Review the pre-filled information to ensure accuracy before submission
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">3.</span>
                  <span>
                    Submit directly to the government portal for faster processing
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">4.</span>
                  <span>Track your application status in the "Forms Filled by You" section</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Applied forms tab */}
      {activeTab === 'applied' && (
        <div id="tab-panel-applied" role="tabpanel" aria-labelledby="tab-applied" className="bg-white rounded-lg shadow-md border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-800">Forms Filled by You</h2>
          </div>
          <div className="p-6">
            {mockSchemeApplications.length === 0 ? (
              <div className="text-center py-8">
                <FileCheck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No applications yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {mockSchemeApplications.map((application) => (
                  <div
                    key={application.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-800">
                        {application.schemeName}
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        Submitted: {new Date(application.submittedDate).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(
                        application.status
                      )}`}
                    >
                      {application.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active schemes tab */}
      {activeTab === 'active' && (
        <div id="tab-panel-active" role="tabpanel" aria-labelledby="tab-active" className="bg-white rounded-lg shadow-md border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-800">Schemes You Are Currently Under</h2>
          </div>
          <div className="p-6">
            {activeSchemes.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No active schemes yet</p>
                <p className="text-sm text-slate-500 mt-2">
                  Apply for eligible schemes above to get started
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeSchemes.map((scheme) => {
                  return (
                    <div
                      key={scheme.id}
                      className="border-2 border-green-200 bg-green-50 rounded-lg p-6"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-bold text-slate-800">{scheme.name}</h3>
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      </div>
                      <p className="text-sm text-slate-700 mb-3">{scheme.description}</p>
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                          Active
                        </span>
                        <a
                          href={scheme.applicationLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 flex items-center"
                        >
                          View Details
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GovernmentSchemes;