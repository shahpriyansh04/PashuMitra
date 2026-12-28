import React, { useState } from 'react';
import { Shield, Check, X, AlertTriangle, ArrowRight, ChevronLeft } from 'lucide-react';
import { GlowCard } from './ui/glow-card';
import { cn } from '../lib/utils';
import { toast } from 'react-hot-toast';
import { questionnaireAPI } from '../services/api';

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
    text: "Is your farm located at least 1-2 km away from other commercial poultry facilities?",
    documentRef: "Ideally it should be located at least 1-2 km away from other commercial facilities.",
    weight: 10
  },
  {
    id: 2,
    text: "Does your farm have a secured boundary wall or perimeter fence?",
    documentRef: "The perimeter of the farm and hatchery must be secured with boundary wall and other measures. The production area must have a perimeter fence or otherwise well defined boundary",
    weight: 10
  },
  {
    id: 3,
    text: "Are poultry sheds at least 30 feet apart (same type) and 100 feet apart (different types)?",
    documentRef: "From biosecurity point of view, distance between two different sheds of same type should be 30 ft. and of different type should be 100ft.",
    weight: 9
  },
  {
    id: 4,
    text: "Does your farm have concrete roads (not mud/dirt roads)?",
    documentRef: "Roads should be of concrete material so that transport of organisms with shoes and tyres can be reduced.",
    weight: 7
  },
  {
    id: 5,
    text: "Do all poultry sheds have concrete floors?",
    documentRef: "Houses should be provided with concrete floor for easy and proper cleaning.",
    weight: 8
  },
  {
    id: 6,
    text: "Is the hatchery located at least 500 feet away from other sheds?",
    documentRef: "Hatchery should be located at least 500 ft. away from other sheds.",
    weight: 9
  },
  {
    id: 7,
    text: "Does your farm have a single entry/exit point with wheel dip and walkway for personnel?",
    documentRef: "To improve control on the access of the farm, there should only be one entrance and one exit... Provision of wheel dip and walk way for personnel is required at the entrance",
    weight: 8
  },
  {
    id: 8,
    text: "Is your farm located away from water bodies that attract wild birds?",
    documentRef: "It should be located away from water bodies that can be source of water for wild birds and animals and these wild birds and animals and these wild birds ultimately may become source of infection",
    weight: 9
  },
  {
    id: 9,
    text: "Does your farm have proper drainage to prevent water stagnation?",
    documentRef: "There should be proper drainage facility and water should not stagnate. The production area should be adequately drained to prevent accumulation and stagnation of water likely to attract other birds",
    weight: 8
  },
  {
    id: 10,
    text: "Are there no trees with overhanging branches or dense foliage around poultry sheds?",
    documentRef: "Overhanging branches of trees over run-area of poultry like turkey, ducks etc. should strictly be pruned/ removed to avoid falling of droppings of feral birds. Ideally no dense foliage and trees should be there.",
    weight: 7
  },
  {
    id: 11,
    text: "Is there a changing room facility at the farm entry point?",
    documentRef: "Farm/ production area entry-point: there should be facility for changing room with hand washing facility (if required, showering facility may be provided).",
    weight: 8
  },
  {
    id: 12,
    text: "Is the sale counter located at the entrance gate (not inside the farm)?",
    documentRef: "There should be single window system for sale of all poultry & poultry products with sale counter at gate. Client and their vehicle should not be allowed in any case to visit farm or hatchery.",
    weight: 7
  }
];

interface BiosecurityAssessmentProps {
  onComplete: (score: number, complianceLevel: string, answers: Record<number, boolean | null>) => void | Promise<void>;
  onBack?: () => void;
}

const BiosecurityAssessment: React.FC<BiosecurityAssessmentProps> = ({ onComplete, onBack }) => {
  const [answers, setAnswers] = useState<Record<number, boolean | null>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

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
    if (score >= 85) return { label: 'Excellent Infrastructure Compliance', color: 'text-emerald-600', icon: Check };
    if (score >= 70) return { label: 'Good Compliance', color: 'text-yellow-600', icon: AlertTriangle };
    if (score >= 50) return { label: 'Moderate Risk', color: 'text-orange-600', icon: AlertTriangle };
    return { label: 'High Risk - Urgent Action Required', color: 'text-red-600', icon: X };
  };

  const handleSubmit = () => {
    const calculatedScore = calculateScore();
    setScore(calculatedScore);
    setIsSubmitted(true);
    // const level = getComplianceLevel(calculatedScore).label;

    // Auto-proceed after a delay or let user click continue
    // onComplete(calculatedScore, level);
  };

  const handleContinue = async () => {
    const calculatedScore = calculateScore();
    const level = getComplianceLevel(calculatedScore).label;

    try {
      setIsSaving(true);
      await Promise.all(
        questions
          .filter((q) => answers[q.id] !== undefined && answers[q.id] !== null)
          .map((q) =>
            questionnaireAPI.create({
              text: q.text,
              documentRef: q.documentRef,
              weight: q.weight,
              userChoice: answers[q.id] ? 'Yes' : 'No',
            })
          )
      );
      toast.success('Questionnaire responses saved');
      // The sign-up form creates the account and moves on. Leaving the page here would cancel that request.
      await onComplete(calculatedScore, level, answers);
    } catch (error) {
      console.error('Error saving questionnaire', error);
      toast.error('Could not save questionnaire responses. Please try again.');
    } finally {
      setIsSaving(false);
    }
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
            disabled={isSaving}
            className={cn(
              "w-full py-4 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 transition-all flex items-center justify-center gap-2",
              isSaving && "opacity-70 cursor-not-allowed"
            )}
          >
            {isSaving ? 'Saving...' : 'Complete Registration'}
            {!isSaving && <ArrowRight className="w-5 h-5" />}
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
