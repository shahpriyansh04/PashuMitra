import React, { useState } from 'react';
import { Shield, Check, X, AlertTriangle, ArrowRight, ChevronLeft } from 'lucide-react';
import { GlowCard } from './ui/glow-card';
import { cn } from '../lib/utils';
import { Toaster, toast } from 'react-hot-toast';

interface Question {
  id: number;
  text: string;
  documentRef: string;
  weight: number;
  reverse?: boolean;
}

const questions: Question[] = [
  {
    id: 1,
    text: "Does your farm have a secured perimeter with boundary wall or fence?",
    documentRef: "The perimeter of the farm and hatchery must be secured with boundary wall and other measures.",
    weight: 10
  },
  {
    id: 2,
    text: "Are all poultry sheds kept locked at all times?",
    documentRef: "Keep poultry houses locked; fasten from inside while inside.",
    weight: 8
  },
  {
    id: 3,
    text: "Do you have foot dips at the entry of all poultry sheds that are renewed daily?",
    documentRef: "Foot dips of uniform size must be provided at the entry of all the poultry sheds... It should be ensured that the baths are renewed on daily basis.",
    weight: 7
  },
  {
    id: 4,
    text: "Do you isolate new birds for at least 21 days before mixing with existing stock?",
    documentRef: "New birds should be kept separate from old stock for at least 21 days and they should be observed for any disease symptoms",
    weight: 10
  },
  {
    id: 5,
    text: "Do your farm workers have their own poultry operations or visit other poultry farms?",
    documentRef: "Make sure that employees should not have a commercial or private bird operation as they may transmit disease to the birds kept at the farm.",
    weight: 9,
    reverse: true
  },
  {
    id: 6,
    text: "Are all vehicles cleaned and disinfected before entering the farm premises?",
    documentRef: "Since many poultry diseases are known to be spread by transportation and thus it is of paramount importance to clean and disinfect vehicles before entry into farm premises.",
    weight: 8
  },
  {
    id: 7,
    text: "Do you maintain a visitors' log and provide protective clothing/footwear for all visitors?",
    documentRef: "Visitor's entry log... Provide boots and coveralls for staff and visitors for each shed.",
    weight: 7
  },
  {
    id: 8,
    text: "Do you allow at least 10 days of rest period after removing one flock before introducing a new batch?",
    documentRef: "A free period of atleast 10 days should be given after destocking before arrival of new batch.",
    weight: 8
  },
  {
    id: 9,
    text: "Do you remove dead birds daily and dispose them by approved methods?",
    documentRef: "Remove poultry mortality daily. Store or dispose them off by an approved method.",
    weight: 9
  },
  {
    id: 10,
    text: "Do you regularly sanitize drinking water and test water quality at regular intervals?",
    documentRef: "Regularly sanitize the drinking water... Water Testing should be done at regular intervals.",
    weight: 8
  },
  {
    id: 11,
    text: "Do you have bird-proofing nets/screens to prevent entry of wild birds into sheds?",
    documentRef: "Ensure bird-proofing nets in all units to prevent entry of small feral birds into sheds",
    weight: 8
  },
  {
    id: 12,
    text: "Do you have an active rodent control program with numbered bait stations?",
    documentRef: "Maintain a strong vector control program for insect, mammalian and avian vectors. Maintain bait stations (bait stations must be numbered and a map kept of their location)",
    weight: 8
  }
];

interface BiosecurityAssessmentProps {
  onComplete: (score: number, complianceLevel: string) => void;
  onBack?: () => void;
}

const BiosecurityAssessment: React.FC<BiosecurityAssessmentProps> = ({ onComplete, onBack }) => {
  const [answers, setAnswers] = useState<Record<number, boolean | null>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const handleAnswer = (questionId: number, answer: boolean) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const calculateScore = () => {
    let totalScore = 0;
    questions.forEach(q => {
      const answer = answers[q.id];
      if (q.reverse) {
        if (answer === false) totalScore += q.weight;
      } else {
        if (answer === true) totalScore += q.weight;
      }
    });
    return totalScore;
  };

  const getComplianceLevel = (score: number) => {
    if (score >= 80) return { label: 'Excellent Compliance', color: 'text-emerald-600', icon: Check };
    if (score >= 60) return { label: 'Good Compliance', color: 'text-yellow-600', icon: AlertTriangle };
    if (score >= 40) return { label: 'Moderate Risk', color: 'text-orange-600', icon: AlertTriangle };
    return { label: 'High Risk - Urgent Action Required', color: 'text-red-600', icon: X };
  };

  const handleSubmit = () => {
    const calculatedScore = calculateScore();
    setScore(calculatedScore);
    setIsSubmitted(true);
    const level = getComplianceLevel(calculatedScore).label;

    // Auto-proceed after a delay or let user click continue
    // onComplete(calculatedScore, level);
  };

  const handleContinue = () => {
    const calculatedScore = calculateScore();
    const level = getComplianceLevel(calculatedScore).label;
    onComplete(calculatedScore, level);
  };

  const allAnswered = questions.every(q => answers[q.id] !== undefined && answers[q.id] !== null);

  if (isSubmitted) {
    const level = getComplianceLevel(score);
    const LevelIcon = level.icon;

    return (
      <GlowCard>
        <div className="p-8 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-6">
            <Shield className={cn("w-10 h-10", level.color)} />
          </div>

          <h2 className="text-3xl font-bold text-slate-800">Assessment Complete</h2>

          <div className="py-6">
            <div className="text-6xl font-bold text-slate-800 mb-2">{score}<span className="text-2xl text-slate-400">/100</span></div>
            <div className={cn("flex items-center justify-center gap-2 font-semibold text-lg", level.color)}>
              <LevelIcon className="w-5 h-5" />
              {level.label}
            </div>
          </div>

          <p className="text-slate-600 max-w-md mx-auto">
            Your biosecurity compliance score has been calculated. This will help us provide better recommendations for your farm safety.
          </p>

          <button
            onClick={handleContinue}
            className="w-full py-4 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 transition-all flex items-center justify-center gap-2"
          >
            Complete Registration
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </GlowCard>
    );
  }

  return (
    <div className="space-y-6">
      <GlowCard>
        <div className="p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Biosecurity Assessment</h2>
            <p className="text-slate-500">Please answer these questions to assess your farm's biosecurity level.</p>
          </div>

          <div className="space-y-8">
            {questions.map((q, index) => (
              <div key={q.id} className="pb-6 border-b border-slate-100 last:border-0 last:pb-0">
                <div className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-sm">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800 mb-2 text-lg">{q.text}</p>
                    <p className="text-xs text-slate-500 italic mb-4 bg-slate-50 p-2 rounded border border-slate-100 inline-block">
                      Ref: "{q.documentRef}"
                    </p>

                    <div className="flex gap-4">
                      <button
                        onClick={() => handleAnswer(q.id, true)}
                        className={cn(
                          "flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-all flex items-center justify-center gap-2",
                          answers[q.id] === true
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 hover:border-slate-300 text-slate-600"
                        )}
                      >
                        <Check className="w-4 h-4" /> Yes
                      </button>
                      <button
                        onClick={() => handleAnswer(q.id, false)}
                        className={cn(
                          "flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-all flex items-center justify-center gap-2",
                          answers[q.id] === false
                            ? "border-red-500 bg-red-50 text-red-700"
                            : "border-slate-200 hover:border-slate-300 text-slate-600"
                        )}
                      >
                        <X className="w-4 h-4" /> No
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlowCard>

      <div className="flex gap-3 sticky bottom-4 bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-200 shadow-lg">
        {onBack && (
          <button
            onClick={onBack}
            className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
          >
            <ChevronLeft className="w-5 h-5" />
            Back
          </button>
        )}
        <button
          onClick={handleSubmit}
          disabled={!allAnswered}
          className={cn(
            "flex-1 py-3 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2",
            allAnswered
              ? "bg-gradient-to-r from-blue-500 to-cyan-500 shadow-lg shadow-blue-500/25 hover:shadow-xl"
              : "bg-slate-300 cursor-not-allowed"
          )}
        >
          Calculate Score
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default BiosecurityAssessment;
