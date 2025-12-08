import { X, CheckCircle2, AlertTriangle } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className={cn(
          'absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300',
          isAnimating ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={cn(
        'relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl',
        'transition-all duration-300 ease-out',
        isAnimating 
          ? 'opacity-100 scale-100 translate-y-0' 
          : 'opacity-0 scale-95 translate-y-4'
      )}>
        {/* Header */}
        <div className={cn(
          'sticky top-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-6 rounded-t-2xl',
          'transition-all duration-300 delay-75',
          isAnimating ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        )}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">{task.title}</h2>
              <p className="text-emerald-50 text-sm mt-1">{task.description}</p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className={cn(
          'p-6 transition-all duration-300 delay-150',
          isAnimating ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        )}>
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
        <label className="block text-sm font-medium text-slate-700 mb-2">Date</label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          required
          className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Mortality Count</label>
          <input
            type="number"
            min="0"
            value={formData.count}
            onChange={(e) => setFormData({ ...formData, count: parseInt(e.target.value) || 0 })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Mortality Rate (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={formData.mortality_rate}
            onChange={(e) => setFormData({ ...formData, mortality_rate: parseFloat(e.target.value) || 0 })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Disposal Method *</label>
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
          className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent cursor-pointer appearance-none"
        >
          <option value="">Select a disposal method</option>
          {Object.entries(mortalityDisposalMethods).map(([key, method]) => (
            <option key={key} value={key}>{method.label}</option>
          ))}
        </select>
      </div>

      {/* Inline Compact Checklist */}
      {formData.disposal_method && methodSteps.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-slate-600" />
            <h4 className="text-sm font-semibold text-slate-900">Complete Steps in Order</h4>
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
                    "flex items-start gap-2 p-2 rounded-lg border text-xs transition-colors",
                    isDisabled 
                      ? "bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed" 
                      : "bg-white border-slate-200 hover:border-emerald-300 cursor-pointer"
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
                      "mt-0.5 w-4 h-4 rounded border-slate-300 focus:ring-1 focus:ring-emerald-500/20",
                      isDisabled ? "cursor-not-allowed" : "cursor-pointer text-emerald-600"
                    )}
                  />
                  <span className={cn(
                    "flex-1 leading-tight",
                    isDisabled ? "text-slate-400" : "text-slate-700"
                  )}>
                    <span className="font-semibold">{index + 1}.</span> {step}
                  </span>
                </label>
              );
            })}
          </div>
          {formData.checklist.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-emerald-600 h-full transition-all duration-300"
                  style={{ 
                    width: `${(formData.checklist.filter(Boolean).length / formData.checklist.length) * 100}%` 
                  }}
                />
              </div>
              <span className="text-xs text-slate-600 font-medium min-w-[50px] text-right">
                {formData.checklist.filter(Boolean).length}/{formData.checklist.length}
              </span>
            </div>
          )}
        </div>
      )}

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
          >
            Submit
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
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
        <label className="block text-sm font-medium text-slate-700 mb-2">Morbidity Cases Reported</label>
        <div className="space-y-3">
          {morbidityItems.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => updateMorbidityItem(index, e.target.value)}
                placeholder="Enter morbidity case..."
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
              {morbidityItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMorbidityItem(index)}
                  className="px-4 py-2.5 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addMorbidityItem}
            className="w-full px-4 py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 hover:border-emerald-400 hover:text-emerald-600 transition-colors"
          >
            + Add Another Case
          </button>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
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
        <label className="block text-sm font-medium text-slate-700 mb-2">Location</label>
        <input
          type="text"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          required
          placeholder="Enter location..."
          className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="status"
              value="yes"
              checked={formData.status === 'yes'}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'yes' | 'no' })}
              className="w-4 h-4 text-emerald-500"
            />
            <span className="text-slate-700">Yes</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="status"
              value="no"
              checked={formData.status === 'no'}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'yes' | 'no' })}
              className="w-4 h-4 text-emerald-500"
            />
            <span className="text-slate-700">No</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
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
          <label className="block text-sm font-medium text-slate-700 mb-2">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Percentage of Feed Given</label>
        <div className="relative">
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={formData.percentage}
            onChange={(e) => setFormData({ ...formData, percentage: parseFloat(e.target.value) || 0 })}
            required
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">%</span>
        </div>
        <div className="mt-2">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${Math.min(100, Math.max(0, formData.percentage))}%` }}
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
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
        <label className="block text-sm font-medium text-slate-700 mb-2">Count Status</label>
        <div className="grid grid-cols-3 gap-3">
          {(['low', 'medium', 'high'] as const).map((status) => (
            <label
              key={status}
              className={cn(
                'flex items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all',
                formData.count_status === status
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 hover:border-emerald-300 text-slate-700'
              )}
            >
              <input
                type="radio"
                name="count_status"
                value={status}
                checked={formData.count_status === status}
                onChange={(e) => setFormData({ ...formData, count_status: e.target.value as 'low' | 'medium' | 'high' })}
                className="w-4 h-4 text-emerald-500"
              />
              <span className="font-medium capitalize">{status}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Defect Noticed</label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="defect_noticed"
              value="yes"
              checked={formData.defect_noticed === 'yes'}
              onChange={(e) => setFormData({ ...formData, defect_noticed: e.target.value as 'yes' | 'no' })}
              className="w-4 h-4 text-emerald-500"
            />
            <span className="text-slate-700">Yes</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="defect_noticed"
              value="no"
              checked={formData.defect_noticed === 'no'}
              onChange={(e) => setFormData({ ...formData, defect_noticed: e.target.value as 'yes' | 'no' })}
              className="w-4 h-4 text-emerald-500"
            />
            <span className="text-slate-700">No</span>
          </label>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

