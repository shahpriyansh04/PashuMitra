import React, { useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { FarmAlert } from '../services/farmApi';
import { useFarmAlerts } from '../hooks/useFarmAlerts';
import { Notice } from '../components/shared/Notice';
import {
  Shield,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  ListChecks,
} from 'lucide-react';

type Severity = FarmAlert['severity'];

const RECOVERY_STEPS: Record<FarmAlert['source'], string> = {
  CCTV: 'Check the shed or gate shown by the camera, correct the problem and log what you did.',
  DiseaseConcern: 'Separate the sick animals, call a vet and log symptoms twice a day.',
  SOS: 'Stop visits and vehicles from that area, refresh the footbath and check your animals twice a day.',
};
const RESOLVED_KEY = 'resolvedAlerts';

type ChecklistItem = {
  id: string;
  label: string;
  impact: number;
  done: boolean;
};

const RiskAnalysis: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'realtime' | 'initial'>('realtime');
  const { alerts: allAlerts, isLoading: isLoadingAlerts, error: alertsError } = useFarmAlerts();
  // Kept in this browser: alert id -> title and time it was resolved
  const [resolved, setResolved] = useState<Record<string, { title: string; resolvedAt: string }>>(() => {
    try {
      return JSON.parse(localStorage.getItem(RESOLVED_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const alerts = allAlerts.filter((alert) => !resolved[alert.id]);
  const resolvedAlerts = Object.entries(resolved)
    .filter(([id]) => allAlerts.some((alert) => alert.id === id))
    .map(([id, item]) => ({ id, ...item }));

  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'c1', label: 'Install footbath at all entry points', impact: 5, done: false },
    { id: 'c2', label: 'Secure perimeter fencing', impact: 7, done: false },
    { id: 'c3', label: 'Visitor log + PPE at gate', impact: 6, done: false },
    { id: 'c4', label: 'Daily disinfection of equipment', impact: 4, done: false },
    { id: 'c5', label: 'Dedicated loading/unloading bay', impact: 3, done: false },
  ]);

  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [scoreError, setScoreError] = useState('');
  const [isLoadingScore, setIsLoadingScore] = useState(true);
  const [baseInitialScore, setBaseInitialScore] = useState(65);

  const initialScore = useMemo(() => {
    const total = checklist.reduce((acc, item) => acc + (item.done ? item.impact : 0), baseInitialScore);
    return Math.min(100, total);
  }, [checklist, baseInitialScore]);

  const penalty = alerts.reduce((sum, alert) => sum + alert.riskImpactScore, 0);
  const realtimeScore = overallScore === null ? null : Math.max(0, overallScore - penalty);

  const resolveAlert = (alert: FarmAlert) => {
    const next = { [alert.id]: { title: alert.title, resolvedAt: new Date().toLocaleString() }, ...resolved };
    setResolved(next);
    localStorage.setItem(RESOLVED_KEY, JSON.stringify(next));
  };

  const toggleChecklist = (id: string) => {
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  useEffect(() => {
    const loadScores = async () => {
      try {
        const { data } = await api.get('/activity/saved-analysis');
        setOverallScore(data.method_name?.overall_score ?? null);
        const farmerId = JSON.parse(localStorage.getItem('farmer') || '{}').id;
        const profile = await api.get(`/farmer/get-by-id/${farmerId}`);
        // Score of the biosecurity questions answered at sign-up
        if (profile.data.data?.biosecurity?.score) setBaseInitialScore(profile.data.data.biosecurity.score);
      } catch (error) {
        setScoreError(errorMessage(error, 'The score could not be loaded.'));
      } finally {
        setIsLoadingScore(false);
      }
    };
    loadScores();
  }, []);

  const severityColor = (severity: Severity) => {
    switch (severity) {
      case 'Critical':
        return 'text-red-600 bg-red-100';
      case 'High':
        return 'text-orange-600 bg-orange-100';
      case 'Medium':
        return 'text-amber-600 bg-amber-100';
      default:
        return 'text-emerald-700 bg-emerald-100';
    }
  };

  return (
    <div className="p-6 space-y-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-full bg-amber-100 text-amber-600 shadow-sm border border-amber-200">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Risk Analysis</h1>
            <p className="text-sm text-slate-500">
              Real-time risk posture and baseline compliance improvements.
            </p>
          </div>
        </div>
        <div className="flex gap-2 bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
          <button
            onClick={() => setActiveTab('realtime')}
            className={`px-4 py-2 rounded-md font-semibold ${
              activeTab === 'realtime'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Real-time Score
          </button>
          <button
            onClick={() => setActiveTab('initial')}
            className={`px-4 py-2 rounded-md font-semibold ${
              activeTab === 'initial'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Initial Score
          </button>
        </div>
      </div>

      {activeTab === 'realtime' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 text-amber-600 mb-2">
                <BarChart3 className="w-5 h-5" />
                <span className="text-sm uppercase tracking-wide">Real-time Compliance Score</span>
              </div>
              <div className="text-5xl font-extrabold text-slate-900 flex items-baseline gap-2">
                {isLoadingScore ? <span className="text-xl text-slate-500">Loading...</span> : realtimeScore ?? '–'}
                {!isLoadingScore && realtimeScore !== null && (
                  <span className="text-sm text-slate-400 font-semibold">after risk deductions</span>
                )}
              </div>
              <p className="text-slate-500 mt-2">
                Based on latest saved analysis score minus summed riskImpactScore from all alerts. Resolve alerts to
                improve the score.
              </p>
              {!isLoadingScore && realtimeScore === null && !scoreError && (
                <p className="text-slate-700 mt-2">No analysis yet. Run one under Logs, Compliance.</p>
              )}
              {scoreError && <div className="mt-2"><Notice>{scoreError}</Notice></div>}
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-xl p-5 shadow-sm">
              <p className="text-slate-900 font-semibold">Immediate steps</p>
              <ul className="mt-3 space-y-2 text-slate-600 text-sm list-disc list-inside">
                <li>Stop non-compliant vehicle entries; disinfect wheels/undercarriage.</li>
                <li>Refresh footbath disinfectant and record the change.</li>
                <li>Ensure PPE is available and enforced at all checkpoints.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-800">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span className="font-semibold">Active alerts</span>
            </div>
            {alertsError && <Notice>{alertsError}</Notice>}
            <div className="grid md:grid-cols-2 gap-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">{new Date(alert.createdAt).toLocaleString()}</p>
                      <h3 className="text-lg font-semibold text-slate-900">{alert.title}</h3>
                      <p className="text-slate-600 mt-1">{alert.desc}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${severityColor(alert.severity)}`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-md p-3 border border-slate-100">
                    <p className="text-sm text-slate-600">Recovery step:</p>
                    <p className="text-sm text-slate-800 mt-1">{RECOVERY_STEPS[alert.source]}</p>
                  </div>
                  <button
                    onClick={() => resolveAlert(alert)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-md font-semibold transition"
                  >
                    Mark as Resolved
                  </button>
                </div>
              ))}
              {alerts.length === 0 && !isLoadingAlerts && !alertsError && (
                <div className="col-span-2 text-center text-slate-500 border border-slate-200 rounded-lg p-6 bg-white shadow-sm">
                  All clear. No active alerts.
                </div>
              )}
            </div>
          </div>

          {resolvedAlerts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
              <div className="flex items-center gap-2 text-slate-800 mb-3">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                <span className="font-semibold">Recently resolved</span>
              </div>
              <div className="space-y-2">
                {resolvedAlerts.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm text-slate-700">
                    <span>{item.title}</span>
                    <span className="text-slate-400">{item.resolvedAt}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'initial' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 text-amber-600 mb-2">
                <BarChart3 className="w-5 h-5" />
                <span className="text-sm uppercase tracking-wide">Initial Compliance Score</span>
              </div>
              <div className="text-5xl font-extrabold text-slate-900">{initialScore}</div>
              <p className="text-slate-500 mt-2">
                Base score: {baseInitialScore}. Complete checklist items to raise your baseline up to 100.
              </p>
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-xl p-5 shadow-sm">
              <p className="text-slate-900 font-semibold">Guidance</p>
              <ul className="mt-3 space-y-2 text-slate-600 text-sm list-disc list-inside">
                <li>Prioritize perimeter control and entry hygiene.</li>
                <li>Log visitors and enforce PPE usage consistently.</li>
                <li>Keep equipment sanitation on a daily cadence.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-800">
              <ListChecks className="w-5 h-5 text-amber-600" />
              <span className="font-semibold">Improvement checklist</span>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-3 bg-white border border-slate-200 rounded-lg p-3 cursor-pointer hover:border-slate-300 shadow-sm"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleChecklist(item.id)}
                    className="mt-1 h-5 w-5 accent-amber-500"
                  />
                  <div>
                    <p className="text-slate-900 font-semibold">{item.label}</p>
                    <p className="text-xs text-slate-500">Adds {item.impact} points</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {[
            { label: 'SOS Disease Alerts', source: 'SOS' as const },
            { label: 'Disease Concerns', source: 'DiseaseConcern' as const },
            { label: 'CCTV Alerts', source: 'CCTV' as const },
          ].map(({ label, source }) => {
            const rows = allAlerts.filter((a) => a.source === source);
            return (
              <div key={source} className="space-y-3">
                <div className="flex items-center gap-2 text-slate-800">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold">{label}</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                  <div className="overflow-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Title</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Description</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Severity</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Risk Impact</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {isLoadingAlerts && (
                          <tr>
                            <td className="px-4 py-3 text-sm text-slate-500" colSpan={5}>
                              Loading alerts...
                            </td>
                          </tr>
                        )}
                        {!isLoadingAlerts && rows.length === 0 && (
                          <tr>
                            <td className="px-4 py-3 text-sm text-slate-500" colSpan={5}>
                              No alerts found.
                            </td>
                          </tr>
                        )}
                        {!isLoadingAlerts &&
                          rows.map((row) => (
                            <tr key={row.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-sm text-slate-800">{row.title}</td>
                              <td className="px-4 py-3 text-sm text-slate-600">{row.desc || '-'}</td>
                              <td className="px-4 py-3 text-sm">
                                {row.severity ? (
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${severityColor(row.severity)}`}>
                                    {row.severity}
                                  </span>
                                ) : (
                                  <span className="text-slate-500">-</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm text-slate-800">
                                {Number.isFinite(Number(row.riskImpactScore)) ? row.riskImpactScore : '-'}
                              </td>
                              <td className="px-4 py-3 text-sm text-slate-500">
                                {row.createdAt ? new Date(row.createdAt).toLocaleString() : '-'}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RiskAnalysis;
