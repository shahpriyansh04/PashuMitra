import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';
import { MobileStreamViewer } from '../MobileStreamViewer';
import { DemoBadge } from '../shared/DemoBadge';
import { MissingClip } from './MissingClip';

export type CameraId = 'main' | 'main_2' | 'vehicle' | 'entry' | 'mobile';

const CAMERA_TITLES: Record<CameraId, [string, string]> = {
  main: ['Main Feeding Area', 'Livestock activity & feed area'],
  main_2: ['Main Feeding Area 2', 'Livestock activity & feed area'],
  vehicle: ['Vehicle Intrusion', 'Gate and perimeter monitoring'],
  entry: ['Individual Entry', 'Staff/visitor access control'],
  mobile: ['Mobile Camera Stream', 'Real-time feed from mobile device'],
};

/** What the gate cameras report in the demo. There is no recording to analyse, so nothing is saved. */
const SAMPLE_DETECTIONS: Partial<Record<CameraId, { after: number; title: string; text: string }>> = {
  vehicle: { after: 6000, title: 'Vehicle Entry', text: 'Vehicle not disinfected properly at entry/exit. Vehicle Number: MH12AB1234' },
  entry: { after: 8000, title: 'Visitor Entry', text: 'PPE kit not worn during exit.' },
};

const FeedLabel = ({ badge, time }: { badge: string; time: string }) => (
  <p className="flex justify-between gap-4 border-t border-rule px-3 py-2 text-sm text-stone">
    <span>{badge}</span>
    <span>{time}</span>
  </p>
);

const Bar = ({ percent, tone }: { percent: number; tone: string }) => (
  <div aria-hidden className="h-1.5 bg-rule">
    <div className={cn('h-full', tone)} style={{ width: `${percent}%` }} />
  </div>
);

interface CameraDialogProps {
  camera: CameraId;
  currentTime: Date;
  onClose: () => void;
}

/** One camera feed with the results of the movement detector. */
export const CameraDialog = ({ camera, currentTime, onClose }: CameraDialogProps) => {
  const [detection, setDetection] = useState<{ title: string; text: string } | null>(null);
  const [movementData, setMovementData] = useState<any>(null);
  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [movementSummary, setMovementSummary] = useState<any>(null);
  const [title, subtitle] = CAMERA_TITLES[camera];
  const time = currentTime.toLocaleTimeString();

  // Results of the detection scripts for the recorded clips
  useEffect(() => {
    if (camera !== 'main' && camera !== 'main_2') return;
    setMovementData(null);
    const load = camera === 'main' ? import('../../../analysis_results.json') : import('../../../analysis_results_2.json');
    load
      .then(({ default: data }) => {
        setMovementData(data);
        // The second clip is missing, so show the state at its end
        setCurrentVideoTime(camera === 'main' ? 0 : data.video_info.duration_seconds);
      })
      .catch(() => toast.error('Failed to load movement tracking data'));
  }, [camera]);

  // Calculate movement summary when data is loaded
  useEffect(() => {
    if (movementData?.movement_tracking) {
      const summary: any = {};
      Object.entries(movementData.movement_tracking).forEach(([id, movements]: [string, any]) => {
        const total = movements.length;
        const moving = movements.filter((m: any) => m.is_moving).length;
        summary[id] = {
          percent_moving: Math.round((moving / total) * 100),
          frames_moving: moving,
          total_frames_tracked: total
        };
      });
      setMovementSummary(summary);
    }
  }, [movementData]);

  // Get stationary animals statistics - memoized for performance
  const stationaryStats = useMemo(() => {
    if (!movementData || !movementData.movement_tracking) {
      return {
        total: 0,
        totalAnimals: 0,
        percentage: 0,
        idRanges: [] as Array<{ range: string; count: number }>,
        sampleIds: [] as string[],
      };
    }

    const stationaryAnimals: Array<{ id: string; numericId: number }> = [];
    const allTrackIds = Object.keys(movementData.movement_tracking);
    const totalAnimals = allTrackIds.length;

    Object.entries(movementData.movement_tracking).forEach(([trackId, movements]: [string, any]) => {
      // Find the closest frame to current video time
      const currentFrame = Math.floor(currentVideoTime * movementData.video_info.fps);

      // Find movement data for current frame or closest frame
      if (movements && movements.length > 0) {
        const closestMovement = movements.reduce((prev: any, curr: any) => {
          return Math.abs(curr.frame - currentFrame) < Math.abs(prev.frame - currentFrame) ? curr : prev;
        });

        if (closestMovement && !closestMovement.is_moving) {
          const numericId = parseInt(trackId) || 0;
          stationaryAnimals.push({
            id: trackId,
            numericId,
          });
        }
      }
    });

    // Sort by ID for range calculation
    stationaryAnimals.sort((a, b) => a.numericId - b.numericId);

    // Calculate ID ranges (group by 50s)
    const idRanges: Array<{ range: string; count: number }> = [];
    const rangeMap = new Map<string, number>();

    stationaryAnimals.forEach((animal) => {
      const rangeStart = Math.floor(animal.numericId / 50) * 50;
      const rangeEnd = rangeStart + 49;
      const rangeKey = `${rangeStart}-${rangeEnd}`;
      rangeMap.set(rangeKey, (rangeMap.get(rangeKey) || 0) + 1);
    });

    rangeMap.forEach((count, range) => {
      idRanges.push({ range: `#${range}`, count });
    });

    idRanges.sort((a, b) => {
      const aStart = parseInt(a.range.split('-')[0].replace('#', ''));
      const bStart = parseInt(b.range.split('-')[0].replace('#', ''));
      return aStart - bStart;
    });

    // Get sample IDs (first 5, middle 2, last 5)
    const sampleIds: string[] = [];
    if (stationaryAnimals.length > 0) {
      const first = stationaryAnimals.slice(0, 5).map(a => a.id);
      const middle = stationaryAnimals.length > 10
        ? stationaryAnimals.slice(Math.floor(stationaryAnimals.length / 2), Math.floor(stationaryAnimals.length / 2) + 2).map(a => a.id)
        : [];
      const last = stationaryAnimals.length > 5
        ? stationaryAnimals.slice(-5).map(a => a.id)
        : [];
      sampleIds.push(...first, ...middle, ...last);
    }

    const total = stationaryAnimals.length;
    const percentage = totalAnimals > 0 ? (total / totalAnimals) * 100 : 0;

    return {
      total,
      totalAnimals,
      percentage,
      idRanges,
      sampleIds: [...new Set(sampleIds)], // Remove duplicates
    };
  }, [movementData, currentVideoTime]);

  useEffect(() => {
    setDetection(null);
    const sample = SAMPLE_DETECTIONS[camera];
    if (!sample) return;
    const timer = setTimeout(() => setDetection(sample), sample.after);
    return () => clearTimeout(timer);
  }, [camera]);

  const active = stationaryStats.totalAnimals - stationaryStats.total;

  return (
    <div className="dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="camera-title" className="dialog max-w-5xl">
        <div className="dialog-head">
          <div>
            <h3 id="camera-title" className="font-display text-2xl font-medium">{title}</h3>
            <p className="text-stone">{subtitle}</p>
          </div>
          <button onClick={onClose} aria-label="Close camera" className="icon-btn -mr-3">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-5">
          {camera === 'main' || camera === 'main_2' ? (
            <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
              <div className="space-y-5">
                <div className="border border-rule">
                  {camera === 'main' ? (
                    <video
                      className="max-h-[60vh] w-full bg-ink object-cover"
                      autoPlay
                      muted
                      loop
                      onTimeUpdate={(e) => setCurrentVideoTime(e.currentTarget.currentTime)}
                      src="/videos/main-feeding-area.mp4"
                    />
                  ) : (
                    <MissingClip />
                  )}
                  <FeedLabel badge="HD 1080p" time={time} />
                </div>

                <dl className="grid gap-x-6 sm:grid-cols-2">
                  {movementData?.huddle_events?.length > 0 && (
                    <div className="border-t border-rule py-3">
                      <dt className="flex items-center gap-2 font-semibold text-ochre">
                        <AlertTriangle className="h-[18px] w-[18px]" aria-hidden />
                        Huddle Alert
                      </dt>
                      <dd>{movementData.huddle_events.length} huddle events detected</dd>
                    </div>
                  )}
                  <div className="border-t border-rule py-3">
                    <dt className="font-semibold">Video Time</dt>
                    <dd className="tabular-nums">{currentVideoTime.toFixed(2)}s</dd>
                  </div>
                </dl>
              </div>

              <div className="lg:max-h-[68vh] lg:overflow-y-auto lg:border-l lg:border-rule lg:pl-8 lg:pr-2">
                <h4 className="section-title mb-3">Movement Status</h4>
                {movementData ? (
                  <div className="space-y-6">
                    {stationaryStats.total > 0 ? (
                      <div>
                        <p className="flex items-center gap-2 font-semibold text-ochre">
                          <AlertTriangle className="h-[18px] w-[18px] flex-none" aria-hidden />
                          Stationary Animals Detected
                        </p>
                        <p className="mt-1 text-stone">
                          {stationaryStats.total} of {stationaryStats.totalAnimals} animals not moving at current timestamp
                        </p>

                        <dl className="mt-4 grid grid-cols-2 gap-6">
                          <div>
                            <dt className="text-stone">Stationary Rate</dt>
                            <dd className="font-display text-[29px] font-medium leading-tight">{stationaryStats.percentage.toFixed(1)}%</dd>
                          </div>
                          <div>
                            <dt className="text-stone">Total Stationary</dt>
                            <dd className="font-display text-[29px] font-medium leading-tight">{stationaryStats.total}</dd>
                          </div>
                        </dl>

                        <div className="mt-4">
                          <p className="mb-2 flex justify-between gap-4"><span>Activity Status</span><span>{active} active</span></p>
                          <Bar percent={100 - stationaryStats.percentage} tone="bg-ink" />
                          <p className="mt-2 flex justify-between gap-4 text-sm text-stone"><span>Active: {active}</span><span>Stationary: {stationaryStats.total}</span></p>
                        </div>

                        {stationaryStats.idRanges.length > 0 && (
                          <div className="mt-5">
                            <p className="mb-2 font-semibold">Distribution by ID Range</p>
                            <div className="space-y-2.5">
                              {stationaryStats.idRanges.slice(0, 5).map((range) => (
                                <div key={range.range}>
                                  <p className="mb-1 flex justify-between gap-4 text-sm"><span>{range.range}</span><span className="text-stone">{range.count} animals</span></p>
                                  <Bar percent={(range.count / stationaryStats.total) * 100} tone="bg-ochre" />
                                </div>
                              ))}
                              {stationaryStats.idRanges.length > 5 && (
                                <p className="text-sm text-stone">+{stationaryStats.idRanges.length - 5} more range(s)</p>
                              )}
                            </div>
                          </div>
                        )}

                        {stationaryStats.sampleIds.length > 0 && (
                          <div className="mt-5">
                            <p className="mb-1 font-semibold">Sample IDs (showing representative selection)</p>
                            <p className="flex flex-wrap gap-x-3 gap-y-1 text-stone">
                              {stationaryStats.sampleIds.slice(0, 12).map((id) => <span key={id}>#{id}</span>)}
                              {stationaryStats.total > 12 && <span>+{stationaryStats.total - 12} more</span>}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] flex-none text-leaf" aria-hidden />
                        <div>
                          <p className="font-semibold text-leaf">All Animals Active</p>
                          <p className="text-stone">No stationary animals detected at current timestamp</p>
                        </div>
                      </div>
                    )}

                    {movementSummary && (
                      <div>
                        <h5 className="mb-2 font-semibold">Movement Summary</h5>
                        <ul>
                          {Object.entries(movementSummary).slice(0, 6).map(([id, data]: [string, any]) => (
                            <li key={id} className="border-t border-rule py-2.5">
                              <p className="mb-1.5 flex justify-between gap-4">
                                <span>Animal #{id}</span>
                                <span className={cn('font-semibold', data.percent_moving <= 50 && 'text-ochre')}>{data.percent_moving}%</span>
                              </p>
                              <Bar percent={data.percent_moving} tone={data.percent_moving > 50 ? 'bg-ink' : 'bg-ochre'} />
                              <p className="mt-1.5 text-sm text-stone">{data.frames_moving}/{data.total_frames_tracked} frames active</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="flex items-center gap-2.5 py-8 text-stone">
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                    Loading analysis data...
                  </p>
                )}
              </div>
            </div>
          ) : camera === 'mobile' ? (
            <div className="h-[65dvh] min-h-[420px]">
              <MobileStreamViewer onClose={onClose} />
            </div>
          ) : (
            <div className="border border-rule">
              <MissingClip />
              {detection && (
                <div role="status" className="space-y-1.5 border-t border-rule bg-brick-wash p-4">
                  <DemoBadge>Sample detection, not saved to your logs</DemoBadge>
                  <p className="font-semibold">{detection.title}</p>
                  <p>{detection.text}</p>
                </div>
              )}
              <FeedLabel badge={camera === 'vehicle' ? 'Motion Alert' : 'Access Control'} time={time} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
