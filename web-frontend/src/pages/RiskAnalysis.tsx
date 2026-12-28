import React, { ReactNode, useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { FarmAlert } from '../services/farmApi';
import { useFarmAlerts } from '../hooks/useFarmAlerts';
import { Notice } from '../components/shared/Notice';
import { CheckCircle2 } from 'lucide-react';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { SeverityLabel } from '../components/shared/SeverityLabel';
import { Tabs } from '../components/shared/Tabs';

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

const TABS = [
  { id: 'realtime', label: 'Real-time Score' },
  { id: 'initial', label: 'Initial Score' },
] as const;

const ALERT_TABLES = [
  { label: 'SOS Disease Alerts', source: 'SOS' },
  { label: 'Disease Concerns', source: 'DiseaseConcern' },
  { label: 'CCTV Alerts', source: 'CCTV' },
] as const;

interface ScorePanelProps {
  title: string;
  score: number | null;
  loading?: boolean;
  suffix?: string;
  stepsTitle: string;
  steps: string[];
  children: ReactNode;
}

const ScorePanel = ({ title, score, loading, suffix, stepsTitle, steps, children }: ScorePanelProps) => (
  <div className="grid border-b border-rule md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
    <section className="py-6 md:pr-8">
      <h2 className="font-semibold">{title}</h2>
      {loading ? (
        <Loading className="py-4">Loading...</Loading>
      ) : (
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-5xl font-medium leading-tight">{score ?? '–'}</span>
          {suffix && score !== null && <span className="text-stone">{suffix}</span>}
        </p>
      )}
      <div aria-hidden className="mb-4 mt-2 h-1.5 bg-rule"><div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${score ?? 0}%` }} /></div>
      <div className="max-w-[70ch] leading-normal text-stone">{children}</div>
    </section>
    <section className="border-rule py-6 max-md:border-t md:border-l md:pl-8">
      <h2 className="font-semibold">{stepsTitle}</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-normal marker:text-stone">
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ul>
    </section>
  </div>
);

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

  return (
    <div>
      <PageHead title="Risk Analysis" note="Real-time risk posture and baseline compliance improvements." />
      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'realtime' && (
        <>
          <ScorePanel
            title="Real-time Compliance Score"
            score={isLoadingScore ? null : realtimeScore}
            loading={isLoadingScore}
            suffix="after risk deductions"
            stepsTitle="Immediate steps"
            steps={[
              'Stop non-compliant vehicle entries; disinfect wheels/undercarriage.',
              'Refresh footbath disinfectant and record the change.',
              'Ensure PPE is available and enforced at all checkpoints.',
            ]}
          >
            <p>
              Based on latest saved analysis score minus summed riskImpactScore from all alerts. Resolve alerts to
              improve the score.
            </p>
            {!isLoadingScore && realtimeScore === null && !scoreError && (
              <p className="mt-2 text-ink">No analysis yet. Run one under Logs, Compliance.</p>
            )}
            {scoreError && <div className="mt-3"><Notice>{scoreError}</Notice></div>}
          </ScorePanel>

          <section className="pt-9">
            <h2 className="section-title mb-3">Active alerts</h2>
            {alertsError && <Notice>{alertsError}</Notice>}
            {isLoadingAlerts && <Loading>Loading alerts...</Loading>}
            <ul className="border-b border-rule">
              {alerts.map((alert) => (
                <li key={alert.id} className="grid gap-x-8 gap-y-3 border-t border-rule py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-x-4 lg:justify-start">
                      <h3 className="font-semibold">{alert.title}</h3>
                      <SeverityLabel severity={alert.severity} />
                    </div>
                    <p className="mt-0.5 leading-normal">{alert.desc}</p>
                    <p className="mt-0.5 text-stone">{new Date(alert.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="leading-normal">
                    <p className="text-stone">Recovery step:</p>
                    <p>{RECOVERY_STEPS[alert.source]}</p>
                  </div>
                  <button onClick={() => resolveAlert(alert)} className="btn-outline">Mark as Resolved</button>
                </li>
              ))}
              {alerts.length === 0 && !isLoadingAlerts && !alertsError && (
                <li className="border-t border-rule py-4 text-stone">All clear. No active alerts.</li>
              )}
            </ul>
          </section>

          {resolvedAlerts.length > 0 && (
            <section className="pt-9">
              <h2 className="section-title mb-3">Recently resolved</h2>
              <ul className="border-b border-rule">
                {resolvedAlerts.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-rule py-2.5">
                    <span className="flex items-center gap-2.5"><CheckCircle2 className="h-[18px] w-[18px] text-leaf" aria-hidden />{item.title}</span>
                    <span className="text-stone">{item.resolvedAt}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {activeTab === 'initial' && (
        <>
          <ScorePanel
            title="Initial Compliance Score"
            score={initialScore}
            stepsTitle="Guidance"
            steps={[
              'Prioritize perimeter control and entry hygiene.',
              'Log visitors and enforce PPE usage consistently.',
              'Keep equipment sanitation on a daily cadence.',
            ]}
          >
            <p>Base score: {baseInitialScore}. Complete checklist items to raise your baseline up to 100.</p>
          </ScorePanel>

          <section className="pt-9">
            <h2 className="section-title mb-3">Improvement checklist</h2>
            <ul className="grid gap-x-10 border-b border-rule md:grid-cols-2">
              {checklist.map((item) => (
                <li key={item.id} className="border-t border-rule">
                  <label className="flex min-h-[48px] cursor-pointer items-center gap-3 py-2 hover:text-brick">
                    <input type="checkbox" checked={item.done} onChange={() => toggleChecklist(item.id)} className="check" />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <span className="flex-none text-stone">Adds {item.impact} points</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          {ALERT_TABLES.map(({ label, source }) => {
            const rows = allAlerts.filter((a) => a.source === source);
            return (
              <section key={source} className="pt-9">
                <h2 className="section-title mb-2">{label}</h2>
                {isLoadingAlerts ? (
                  <Loading className="border-t border-rule py-3">Loading alerts...</Loading>
                ) : rows.length === 0 ? (
                  <p className="border-y border-rule py-3 text-stone">No alerts found.</p>
                ) : (
                  <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    <table className="table-ruled min-w-[720px]">
                      <thead>
                        <tr><th>Title</th><th>Description</th><th>Severity</th><th className="text-right">Risk Impact</th><th>Created</th></tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.id}>
                            <td className="font-semibold">{row.title}</td>
                            <td>{row.desc || '-'}</td>
                            <td>{row.severity ? <SeverityLabel severity={row.severity} /> : '-'}</td>
                            <td className="text-right tabular-nums">{Number.isFinite(Number(row.riskImpactScore)) ? row.riskImpactScore : '-'}</td>
                            <td className="whitespace-nowrap text-stone">{row.createdAt ? new Date(row.createdAt).toLocaleString() : '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
};

export default RiskAnalysis;
