import { useState } from 'react';
import { ChevronDown, AlertTriangle, Shield, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { DiseaseRisk } from '../../types';
import { GlowCard } from './glow-card';

interface DiseaseRiskCardProps {
  diseaseRisk: DiseaseRisk;
}

export function DiseaseRiskCard({ diseaseRisk }: DiseaseRiskCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const isSafe = diseaseRisk.status === 'safe';
  const totalIssues = diseaseRisk.issues.length;
  const totalBreaches = diseaseRisk.biosecurityBreaches.length;

  return (
    <GlowCard glowColor={isSafe ? 'green' : 'red'}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className={cn(
            'w-14 h-14 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0',
            isSafe 
              ? 'bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/20' 
              : 'bg-gradient-to-br from-red-500 to-rose-500 shadow-red-500/20'
          )}>
            {isSafe ? (
              <CheckCircle2 className="w-7 h-7 text-white" />
            ) : (
              <AlertTriangle className="w-7 h-7 text-white" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800 mb-1">Disease Risk Status</h2>
            <div className="flex items-center gap-4 flex-wrap">
              <p className={cn(
                'text-base font-semibold',
                isSafe ? 'text-emerald-600' : 'text-red-600'
              )}>
                {isSafe ? 'Safe' : `At risk for "${diseaseRisk.diseaseName}"`}
              </p>
              {!isSafe && (
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="font-medium">{totalIssues} Issues</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-red-500" />
                    <span className="font-medium">{totalBreaches} Breaches</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all flex-shrink-0',
            'hover:shadow-lg hover:scale-105 active:scale-95',
            isSafe
              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
          )}
        >
          <span>{isExpanded ? 'Hide' : 'View'} Details</span>
          <ChevronDown className={cn(
            'w-4 h-4 transition-transform duration-200',
            isExpanded && 'rotate-180'
          )} />
        </button>
      </div>

      {/* Accordion Content */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-200 animate-in slide-in-from-top-2 duration-300">
          {!isSafe ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Issues Section */}
              {diseaseRisk.issues.length > 0 && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-amber-900">Issues Detected</h3>
                      <p className="text-xs text-amber-700">{totalIssues} issues found</p>
                    </div>
                  </div>
                  <ul className="space-y-2.5">
                    {diseaseRisk.issues.map((issue, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-sm text-amber-900">
                        <span className="text-amber-600 mt-0.5 font-bold">•</span>
                        <span className="leading-relaxed">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Biosecurity Breaches Section */}
              {diseaseRisk.biosecurityBreaches.length > 0 && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-200">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-red-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-red-900">Biosecurity Breaches</h3>
                      <p className="text-xs text-red-700">{totalBreaches} breaches identified</p>
                    </div>
                  </div>
                  <ul className="space-y-2.5">
                    {diseaseRisk.biosecurityBreaches.map((breach, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-sm text-red-900">
                        <span className="text-red-600 mt-0.5 font-bold">•</span>
                        <span className="leading-relaxed">{breach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    All systems are operating normally
                  </p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    No disease risks detected. Continue maintaining biosecurity protocols.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </GlowCard>
  );
}

