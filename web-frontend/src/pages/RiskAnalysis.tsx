import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  ListChecks,
} from 'lucide-react';

type AlertItem = {
  id: string;
  title: string;
  desc: string;
  action: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  timestamp: string;
};

type ChecklistItem = {
  id: string;
  label: string;
  impact: number;
  done: boolean;
};

type UnifiedAlert = {
  id: string;
  source: 'SOS' | 'DiseaseConcern' | 'CCTV';
  title: string;
  desc: string;
  severity?: string;
  riskImpactScore?: number;
  createdAt?: string;
};

const RiskAnalysis: React.FC = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const [activeTab, setActiveTab] = useState<'realtime' | 'initial'>('realtime');
  const [alerts, setAlerts] = useState<AlertItem[]>([
    {
      id: 'a1',
      title: 'Vehicle entered without biosecurity protocol',
      desc: 'MH40 05993 entered via Gate 2 without wheel dip.',
      action: 'Stop the vehicle, apply wheel/undercarriage disinfection, and log the driver.',
      severity: 'High',
      timestamp: '2 min ago',
    },
    {
      id: 'a2',
      title: 'Footbath overdue',
      desc: 'Footbath not cleaned in the last 3 days.',
      action: 'Drain, scrub, refill with fresh disinfectant immediately; log refresh.',
      severity: 'Medium',
      timestamp: '15 min ago',
    },
  ]);
  const [resolvedAlerts, setResolvedAlerts] = useState<
    { id: string; title: string; resolvedAt: string }[]
  >([]);

  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'c1', label: 'Install footbath at all entry points', impact: 5, done: false },
    { id: 'c2', label: 'Secure perimeter fencing', impact: 7, done: false },
    { id: 'c3', label: 'Visitor log + PPE at gate', impact: 6, done: false },
    { id: 'c4', label: 'Daily disinfection of equipment', impact: 4, done: false },
    { id: 'c5', label: 'Dedicated loading/unloading bay', impact: 3, done: false },
  ]);

  const [allAlerts, setAllAlerts] = useState<UnifiedAlert[]>([]);
  const [overallScore, setOverallScore] = useState<number>(64);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [isLoadingScore, setIsLoadingScore] = useState(false);

  const baseInitialScore = 65;
  const initialScore = useMemo(() => {
    const total = checklist.reduce((acc, item) => acc + (item.done ? item.impact : 0), baseInitialScore);
    return Math.min(100, total);
  }, [checklist]);

  const realtimeScore = useMemo(() => {
    const penalty =
      allAlerts.reduce((sum, a) => sum + (Number.isFinite(Number(a.riskImpactScore)) ? Number(a.riskImpactScore) : 0), 0);
    return Math.max(0, overallScore - penalty);
  }, [allAlerts, overallScore]);

  const resolveAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    const resolved = alerts.find((a) => a.id === id);
    if (resolved) {
      setResolvedAlerts((prev) => [
        { id, title: resolved.title, resolvedAt: new Date().toLocaleTimeString() },
        ...prev,
      ]);
    }
  };

  const toggleChecklist = (id: string) => {
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  // Fetch overall score
  useEffect(() => {
    const fetchScore = async () => {
      if (!token) return;
      setIsLoadingScore(true);
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/activity/saved-analysis`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) throw new Error('Failed to fetch score');
        const data = await res.json();
        const score = data?.method_name?.overall_score ?? data?.overall_score ?? 0;
        if (Number.isFinite(Number(score))) {
          setOverallScore(Number(score));
        }
      } catch (err) {
        console.error('Error fetching score', err);
      } finally {
        setIsLoadingScore(false);
      }
    };
    fetchScore();
  }, [token]);

  // Fetch alerts from three endpoints
  useEffect(() => {
    const fetchAlerts = async () => {
      if (!token) return;
      setIsLoadingAlerts(true);
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:3000';
        const headers = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        };

        const [sosRes, dcRes, cctvRes] = await Promise.all([
          fetch(`${base}/sosdiseasealerts/get-all`, { headers }),
          fetch(`${base}/diseaseconcern/get-all`, { headers }),
          fetch(`${base}/cctvalert/get-all`, { headers }),
        ]);

        const sosData = sosRes.ok ? await sosRes.json() : { data: [] };
        const dcData = dcRes.ok ? await dcRes.json() : { data: [] };
        const cctvData = cctvRes.ok ? await cctvRes.json() : { data: [] };

        const unified: UnifiedAlert[] = [
          ...(Array.isArray(sosData.data) ? sosData.data.map((item: any) => ({
            id: item._id || crypto.randomUUID(),
            source: 'SOS' as const,
            title: item.problem_reported || 'SOS Disease Alert',
            desc: item.farm_type || '',
            severity: item.severity,
            riskImpactScore: item.riskImpactScore,
            createdAt: item.reported_date || item.createdAt,
          })) : []),
          ...(Array.isArray(dcData.data) ? dcData.data.map((item: any) => ({
            id: item._id || crypto.randomUUID(),
            source: 'DiseaseConcern' as const,
            title: item.category || 'Disease Concern',
            desc: item.notes || '',
            severity: item.severity,
            riskImpactScore: item.riskImpactScore,
            createdAt: item.createdAt,
          })) : []),
          ...(Array.isArray(cctvData.data) ? cctvData.data.map((item: any) => ({
            id: item._id || crypto.randomUUID(),
            source: 'CCTV' as const,
            title: item.alertType || 'CCTV Alert',
            desc: item.alertDesc || '',
            severity: item.severity,
            riskImpactScore: item.riskImpactScore,
            createdAt: item.createdAt,
          })) : []),
        ];

        setAllAlerts(unified.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
      } catch (err) {
        console.error('Error fetching alerts', err);
      } finally {
        setIsLoadingAlerts(false);
      }
    };

    fetchAlerts();
  }, [token]);

  const severityColor = (severity: AlertItem['severity']) => {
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
                {isLoadingScore ? <span className="text-xl text-slate-500">Loading...</span> : realtimeScore}
                {!isLoadingScore && (
                  <span className="text-sm text-slate-400 font-semibold">after risk deductions</span>
                )}
              </div>
              <p className="text-slate-500 mt-2">
                Based on latest saved analysis score minus summed riskImpactScore from all alerts. Resolve alerts to
                improve the score.
              </p>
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
            <div className="grid md:grid-cols-2 gap-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">{alert.timestamp}</p>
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
                    <p className="text-sm text-slate-800 mt-1">{alert.action}</p>
                  </div>
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-md font-semibold transition"
                  >
                    Mark as Resolved
                  </button>
                </div>
              ))}
              {alerts.length === 0 && (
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
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${severityColor(row.severity as any)}`}>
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
