import { X, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Task, MortalityFormData, MorbidityFormData, FootbathDisinfectionFormData, FeedIntakeFormData, EggProductionFormData } from '../../types';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

// Mortality disposal methods with detailed steps
const mortalityDisposalMethods = {
  burial: {
    label: 'Burial (Common & Farmer-Friendly)',
    steps: [
      'Dig a pit 3–4 feet deep, away from poultry sheds and water sources',
      'Place the dead bird inside the pit',
      'Cover the bird fully with soil',
      'Press firmly so dogs or wild animals cannot dig it up'
    ]
  },
  incineration: {
    label: 'Incineration (Burning)',
    steps: [
      'Place the dead bird in an incinerator or controlled burning pit',
      'Burn until the bird is completely turned into ash',
      'Dispose the ash in a designated waste area, away from sheds'
    ]
  },
  rendering: {
    label: 'Rendering (If available locally)',
    steps: [
      'Collect the dead bird using gloves/shovel',
      'Put it in a sealed container or bag',
      'Send it to an approved rendering facility',
      'Facility processes it using high heat into by-products'
    ]
  },
  composting: {
    label: 'Composting',
    steps: [
      'Put a layer of litter/manure/leaves at the bottom of the compost pit',
      'Place the dead bird on top',
      'Fully cover with dry organic material',
      'Leave undisturbed for several weeks for natural decomposition'
    ]
  }
};

interface TaskModalProps {
  task: Task;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
}

export function TaskModal({ task, isOpen, onClose, onSubmit }: TaskModalProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    let animationFrameId: number;
    let visibilityTimer: NodeJS.Timeout;

    if (isOpen) {
      // Reset states when opening - ensure initial state is rendered
      setIsAnimating(false);
      setIsVisible(true);
      
      // Use requestAnimationFrame to ensure DOM has painted initial state
      // Double RAF ensures the browser has rendered the initial state
      animationFrameId = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      });
    } else {
      // Start exit animation
      setIsAnimating(false);
      // Wait for exit animation to complete before hiding
      visibilityTimer = setTimeout(() => {
        setIsVisible(false);
      }, 350);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (visibilityTimer) clearTimeout(visibilityTimer);
    };
  }, [isOpen, task.id]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-6">
      <div
        className={cn('absolute inset-0 bg-ink/60 transition-opacity duration-200', isAnimating ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-title"
        className={cn('dialog relative max-w-2xl transition-opacity duration-200', isAnimating ? 'opacity-100' : 'opacity-0')}
      >
        <div className="dialog-head">
          <div>
            <h2 id="task-title" className="font-display text-2xl font-medium">{task.title}</h2>
            <p className="mt-0.5 text-stone">{task.description}</p>
          </div>
          <button onClick={onClose} aria-label="Close task" className="icon-btn -mr-3">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {task.taskType === 'mortality' && <MortalityForm onSubmit={onSubmit} onClose={onClose} />}
          {task.taskType === 'morbidity' && <MorbidityForm onSubmit={onSubmit} onClose={onClose} />}
          {task.taskType === 'footbath_disinfection' && <FootbathDisinfectionForm onSubmit={onSubmit} onClose={onClose} />}
          {task.taskType === 'feed_intake' && <FeedIntakeForm onSubmit={onSubmit} onClose={onClose} />}
          {task.taskType === 'egg_production' && <EggProductionForm onSubmit={onSubmit} onClose={onClose} />}
        </div>
      </div>
    </div>
  );
}

// Mortality Form
function MortalityForm({ onSubmit, onClose }: { onSubmit: (data: MortalityFormData) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<MortalityFormData>({
    date: new Date().toISOString().split('T')[0],
    count: 0,
    disposal_method: '',
    mortality_rate: 0,
    checklist: [],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate disposal method and checklist
    if (!formData.disposal_method) {
      toast.error('Please select a disposal method');
      return;
    }
    
    const allStepsCompleted = formData.checklist.every(step => step === true);
    if (!allStepsCompleted) {
      toast.error('Please complete all disposal steps before submitting');
      return;
    }
    
    onSubmit(formData);
    onClose();
  };

  const selectedMethod = formData.disposal_method as keyof typeof mortalityDisposalMethods;
  const methodSteps = selectedMethod ? mortalityDisposalMethods[selectedMethod]?.steps || [] : [];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="field-label">Date</label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          required
          className="field"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="field-label">Mortality Count</label>
          <input
            type="number"
            min="0"
            value={formData.count}
            onChange={(e) => setFormData({ ...formData, count: parseInt(e.target.value) || 0 })}
            required
            className="field"
          />
        </div>

        <div>
          <label className="field-label">Mortality Rate (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={formData.mortality_rate}
            onChange={(e) => setFormData({ ...formData, mortality_rate: parseFloat(e.target.value) || 0 })}
            required
            className="field"
          />
        </div>
      </div>

      <div>
        <label className="field-label">Disposal Method *</label>
        <select
          value={formData.disposal_method}
          onChange={(e) => {
            const newMethod = e.target.value;
            if (newMethod) {
              const steps = mortalityDisposalMethods[newMethod as keyof typeof mortalityDisposalMethods]?.steps || [];
              setFormData({
                ...formData,
                disposal_method: newMethod,
                checklist: new Array(steps.length).fill(false)
              });
            } else {
              setFormData({
                ...formData,
                disposal_method: '',
                checklist: []
              });
            }
          }}
          required
          className="field cursor-pointer"
        >
          <option value="">Select a disposal method</option>
          {Object.entries(mortalityDisposalMethods).map(([key, method]) => (
            <option key={key} value={key}>{method.label}</option>
          ))}
        </select>
      </div>

      {/* Inline Compact Checklist */}
      {formData.disposal_method && methodSteps.length > 0 && (
        <div className="border border-rule p-4">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="h-[18px] w-[18px]" />
            <h4 className="font-semibold">Complete Steps in Order</h4>
          </div>
          <div className="space-y-2">
            {methodSteps.map((step, index) => {
              const isCurrentStep = index === 0 || formData.checklist[index - 1] === true;
              const isCompleted = formData.checklist[index] === true;
              const isDisabled = !isCurrentStep && !isCompleted;
              
              return (
                <label 
                  key={index} 
                  className={cn(
                    "flex min-h-[44px] items-start gap-3 border px-3 py-2.5 transition-colors",
                    isDisabled 
                      ? "cursor-not-allowed border-rule" 
                      : "cursor-pointer border-stone hover:border-ink"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={formData.checklist[index] || false}
                    disabled={isDisabled}
                    onChange={(e) => {
                      if (!isDisabled) {
                        const newChecklist = [...formData.checklist];
                        newChecklist[index] = e.target.checked;
                        setFormData({ ...formData, checklist: newChecklist });
                      }
                    }}
                    className={cn(
                      "check mt-0.5",
                      isDisabled ? "cursor-not-allowed" : "cursor-pointer"
                    )}
                  />
                  <span className={cn(
                    "flex-1 leading-snug",
                    isDisabled && "text-stone"
                  )}>
                    <span className="font-semibold">{index + 1}.</span> {step}
                  </span>
                </label>
              );
            })}
          </div>
          {formData.checklist.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-rule">
                <div 
                  className="h-full bg-ink"
                  style={{ 
                    width: `${(formData.checklist.filter(Boolean).length / formData.checklist.length) * 100}%` 
                  }}
                />
              </div>
              <span className="text-sm font-medium min-w-[50px] text-right">
                {formData.checklist.filter(Boolean).length}/{formData.checklist.length}
              </span>
            </div>
          )}
        </div>
      )}

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="btn-primary flex-1"
          >
            Submit
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-outline"
          >
            Cancel
          </button>
        </div>
      </form>
  );
}

// Morbidity Form
function MorbidityForm({ onSubmit, onClose }: { onSubmit: (data: MorbidityFormData) => void; onClose: () => void }) {
  const [morbidityItems, setMorbidityItems] = useState<string[]>(['']);
  const [formData, setFormData] = useState<MorbidityFormData>({
    morbidity_reported: [],
  });

  const addMorbidityItem = () => {
    setMorbidityItems([...morbidityItems, '']);
  };

  const updateMorbidityItem = (index: number, value: string) => {
    const updated = [...morbidityItems];
    updated[index] = value;
    setMorbidityItems(updated);
    setFormData({ ...formData, morbidity_reported: updated.filter(item => item.trim() !== '') });
  };

  const removeMorbidityItem = (index: number) => {
    const updated = morbidityItems.filter((_, i) => i !== index);
    setMorbidityItems(updated);
    setFormData({ ...formData, morbidity_reported: updated.filter(item => item.trim() !== '') });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ morbidity_reported: formData.morbidity_reported });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="field-label">Morbidity Cases Reported</label>
        <div className="space-y-3">
          {morbidityItems.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => updateMorbidityItem(index, e.target.value)}
                placeholder="Enter morbidity case..."
                className="field flex-1"
              />
              {morbidityItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMorbidityItem(index)}
                  className="btn-outline"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addMorbidityItem}
            className="btn-outline"
          >
            + Add Another Case
          </button>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="btn-primary flex-1"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-outline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// Footbath Disinfection Form
function FootbathDisinfectionForm({ onSubmit, onClose }: { onSubmit: (data: FootbathDisinfectionFormData) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<FootbathDisinfectionFormData>({
    location: '',
    status: 'yes',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="field-label">Location</label>
        <input
          type="text"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          required
          placeholder="Enter location..."
          className="field"
        />
      </div>

      <div>
        <label className="field-label">Status</label>
        <div className="flex gap-4">
          <label className="choice flex-1">
            <input
              type="radio"
              name="status"
              value="yes"
              checked={formData.status === 'yes'}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'yes' | 'no' })}
              className="check"
            />
            <span className="text-ink">Yes</span>
          </label>
          <label className="choice flex-1">
            <input
              type="radio"
              name="status"
              value="no"
              checked={formData.status === 'no'}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'yes' | 'no' })}
              className="check"
            />
            <span className="text-ink">No</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="field-label">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
            className="field"
          />
        </div>

        <div>
          <label className="field-label">Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
            className="field"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="btn-primary flex-1"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-outline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// Feed Intake Form
function FeedIntakeForm({ onSubmit, onClose }: { onSubmit: (data: FeedIntakeFormData) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<FeedIntakeFormData>({
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    percentage: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="field-label">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
            className="field"
          />
        </div>

        <div>
          <label className="field-label">Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
            className="field"
          />
        </div>
      </div>

      <div>
        <label className="field-label">Percentage of Feed Given</label>
        <div className="relative">
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={formData.percentage}
            onChange={(e) => setFormData({ ...formData, percentage: parseFloat(e.target.value) || 0 })}
            required
            className="field"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-stone">%</span>
        </div>
        <div className="mt-2">
          <div className="h-1.5 bg-rule">
            <div
              style={{ width: `${Math.min(100, Math.max(0, formData.percentage))}%` }}
              className="h-full bg-ink"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="btn-primary flex-1"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-outline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// Egg Production Form
function EggProductionForm({ onSubmit, onClose }: { onSubmit: (data: EggProductionFormData) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<EggProductionFormData>({
    count_status: 'medium',
    defect_noticed: 'no',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="field-label">Count Status</label>
        <div className="grid gap-3 sm:grid-cols-3">
          {(['low', 'medium', 'high'] as const).map((status) => (
            <label
              key={status}
              className="choice"
            >
              <input
                type="radio"
                name="count_status"
                value={status}
                checked={formData.count_status === status}
                onChange={(e) => setFormData({ ...formData, count_status: e.target.value as 'low' | 'medium' | 'high' })}
                className="check"
              />
              <span className="font-medium capitalize">{status}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="field-label">Defect Noticed</label>
        <div className="flex gap-4">
          <label className="choice flex-1">
            <input
              type="radio"
              name="defect_noticed"
              value="yes"
              checked={formData.defect_noticed === 'yes'}
              onChange={(e) => setFormData({ ...formData, defect_noticed: e.target.value as 'yes' | 'no' })}
              className="check"
            />
            <span className="text-ink">Yes</span>
          </label>
          <label className="choice flex-1">
            <input
              type="radio"
              name="defect_noticed"
              value="no"
              checked={formData.defect_noticed === 'no'}
              onChange={(e) => setFormData({ ...formData, defect_noticed: e.target.value as 'yes' | 'no' })}
              className="check"
            />
            <span className="text-ink">No</span>
          </label>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="btn-primary flex-1"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-outline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

