import React, { useState } from 'react';
import { Check, X, AlertTriangle, ArrowRight } from 'lucide-react';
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
    if (score >= 85) return { label: 'Excellent Infrastructure Compliance', color: 'text-leaf', icon: Check };
    if (score >= 70) return { label: 'Good Compliance', color: 'text-ochre', icon: AlertTriangle };
    if (score >= 50) return { label: 'Moderate Risk', color: 'text-ochre', icon: AlertTriangle };
    return { label: 'High Risk - Urgent Action Required', color: 'text-brick', icon: X };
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
      <div className="pt-8">
        <h2 className="font-display text-[30px] font-medium leading-tight">Assessment Complete</h2>
        <p className="mt-4 font-display text-[64px] leading-none">{score}<span className="text-2xl text-stone">/100</span></p>
        <div aria-hidden className="mt-3 h-1.5 max-w-md bg-rule"><div className="h-full bg-ink" style={{ width: `${score}%` }} /></div>
        <p className={cn('mt-3 flex items-center gap-2 text-lg font-semibold', level.color)}>
          <LevelIcon className="h-5 w-5" aria-hidden /> {level.label}
        </p>
        <p className="mb-6 mt-2 max-w-[60ch] leading-relaxed">
          Your biosecurity compliance score has been calculated. This will help us provide better recommendations for your farm safety.
        </p>
        <button onClick={handleContinue} disabled={isSaving} className="btn-primary min-h-[48px]">
          {isSaving ? 'Saving...' : <>Complete Registration <ArrowRight className="h-[18px] w-[18px]" aria-hidden /></>}
        </button>
      </div>
    );
  }

  return (
    <div className="pt-8">
      <h2 className="font-display text-[26px] font-medium leading-tight">Biosecurity Assessment</h2>
      <p className="text-stone">Please answer these questions to assess your farm's biosecurity level.</p>

      <ol className="mt-5 border-b border-rule">
        {questions.map((q, index) => (
          <li key={q.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)] border-t border-rule py-5">
            <span className="font-display text-2xl leading-tight">{index + 1}</span>
            <div>
              <p id={`question-${q.id}`} className="text-lg font-semibold leading-snug">{q.text}</p>
              <p className="mb-3.5 mt-1.5 leading-normal text-stone">Ref: "{q.documentRef}"</p>
              <div role="group" aria-labelledby={`question-${q.id}`} className="flex max-w-xs gap-3">
                <button
                  onClick={() => handleAnswer(q.id, true)}
                  aria-pressed={answers[q.id] === true}
                  className={cn('flex min-h-[48px] flex-1 items-center justify-center gap-2 border font-medium transition-colors', answers[q.id] === true ? 'border-ink bg-ink text-white' : 'border-stone hover:border-ink')}
                >
                  <Check className="h-[18px] w-[18px]" aria-hidden /> Yes
                </button>
                <button
                  onClick={() => handleAnswer(q.id, false)}
                  aria-pressed={answers[q.id] === false}
                  className={cn('flex min-h-[48px] flex-1 items-center justify-center gap-2 border font-medium transition-colors', answers[q.id] === false ? 'border-brick bg-brick text-white' : 'border-stone hover:border-ink')}
                >
                  <X className="h-[18px] w-[18px]" aria-hidden /> No
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-0 -mx-4 flex justify-between gap-3 border-t border-ink bg-white px-4 py-3 sm:mx-0 sm:px-0">
        {onBack ? <button onClick={onBack} className="btn-outline">Back</button> : <span />}
        <button onClick={handleSubmit} disabled={!allAnswered} className="btn-primary">
          Calculate Score <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    </div>
  );
};

export default BiosecurityAssessment;
