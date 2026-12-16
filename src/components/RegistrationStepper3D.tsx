import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';
import {
  getStepNodeStatus,
  getConnectorEnergyStatus,
  detectTriggeredSurgeSegment,
  StepNodeStatus,
  ConnectorEnergyStatus,
} from '../utils/stepperState';

interface RegistrationStepper3DProps {
  currentStep: number;
  isStep1Ready?: boolean;
  isStep2Ready?: boolean;
  onStepSelect?: (stepIndex: number) => void;
}

const STEP_ITEMS = [
  { id: 1, label: 'DOKUMEN', ariaLabel: 'Tahap 1: Upload Dokumen' },
  { id: 2, label: 'IDENTITAS', ariaLabel: 'Tahap 2: Identitas Pasien' },
  { id: 3, label: 'VAKSIN & JADWAL', ariaLabel: 'Tahap 3: Vaksin dan Jadwal' },
] as const;

/**
 * Lordicon Step Icon 1 (DOKUMEN): Solid Notched Boarding-Pass / Travel Ticket with Perforated Tear Dots
 */
function Document3DIcon({ status }: { status: StepNodeStatus }) {
  const isActive = status === 'active';
  const isCompleted = status === 'completed';
  const colorClass = isActive || isCompleted ? 'text-white' : 'text-slate-600';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] block overflow-visible ${colorClass}`}
      aria-hidden="true"
    >
      <defs>
        <mask id="stepper-li-ticket-mask">
          <rect width="24" height="24" fill="white" />
          <circle cx="3" cy="12" r="2.3" fill="black" />
          <circle cx="21" cy="12" r="2.3" fill="black" />
          <circle cx="12" cy="7.8" r="0.95" fill="black" />
          <circle cx="12" cy="12" r="0.95" fill="black" />
          <circle cx="12" cy="16.2" r="0.95" fill="black" />
        </mask>
      </defs>
      <g className={`li-origin-center ${isActive ? 'li-anim-ticket' : ''}`}>
        <rect
          x="3"
          y="5.4"
          width="18"
          height="13.2"
          rx="2.6"
          fill="currentColor"
          mask="url(#stepper-li-ticket-mask)"
        />
      </g>
    </svg>
  );
}

/**
 * Lordicon Step Icon 2 (IDENTITAS): Solid Rounded ID / KTP Card with Transparent Stripe & Chip Cutout
 */
function Biodata3DIcon({ status }: { status: StepNodeStatus }) {
  const isActive = status === 'active';
  const isCompleted = status === 'completed';
  const colorClass = isActive || isCompleted ? 'text-white' : 'text-slate-600';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] block overflow-visible ${colorClass}`}
      aria-hidden="true"
    >
      <defs>
        <mask id="stepper-li-card-mask">
          <rect width="24" height="24" fill="white" />
          <rect x="2.5" y="8.8" width="19" height="2.4" fill="black" />
          <rect x="6.2" y="14.6" width="4.4" height="2" rx="1" fill="black" />
        </mask>
      </defs>
      <g className={`li-origin-center ${isActive ? 'li-anim-card' : ''}`}>
        <rect
          x="3"
          y="5.2"
          width="18"
          height="13.6"
          rx="2.8"
          fill="currentColor"
          mask="url(#stepper-li-card-mask)"
        />
      </g>
    </svg>
  );
}

/**
 * Lordicon Step Icon 3 (VAKSIN & JADWAL): Solid Rounded Calendar with Ring Pegs & 2x3 Twinkling Dot Matrix
 */
function VaccineSchedule3DIcon({ status }: { status: StepNodeStatus }) {
  const isActive = status === 'active';
  const isCompleted = status === 'completed';
  const colorClass = isActive || isCompleted ? 'text-white' : 'text-slate-600';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] block overflow-visible ${colorClass}`}
      aria-hidden="true"
    >
      <defs>
        <mask id="stepper-li-cal-mask">
          <rect width="24" height="24" fill="white" />
          <rect x="3.5" y="9.4" width="17" height="1.5" fill="black" />
          <circle cx="8.2" cy="13.6" r="1.15" fill="black" className={isActive ? 'li-anim-dot-1' : ''} />
          <circle cx="12" cy="13.6" r="1.15" fill="black" className={isActive ? 'li-anim-dot-2' : ''} />
          <circle cx="15.8" cy="13.6" r="1.15" fill="black" className={isActive ? 'li-anim-dot-3' : ''} />
          <circle cx="8.2" cy="17.1" r="1.15" fill="black" className={isActive ? 'li-anim-dot-2' : ''} />
          <circle cx="12" cy="17.1" r="1.15" fill="black" className={isActive ? 'li-anim-dot-3' : ''} />
          <circle cx="15.8" cy="17.1" r="1.15" fill="black" className={isActive ? 'li-anim-dot-1' : ''} />
        </mask>
      </defs>
      <g className={`li-origin-center ${isActive ? 'li-anim-calendar' : ''}`}>
        <rect x="7.5" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect x="14.3" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect
          x="3.8"
          y="5.2"
          width="16.4"
          height="15.3"
          rx="3"
          fill="currentColor"
          mask="url(#stepper-li-cal-mask)"
        />
      </g>
    </svg>
  );
}

/**
 * Precision Horizontal Electric Conduit Connector
 * Spans seamlessly from right edge of Node N to left edge of Node N+1
 * with zero overhang and animated high-voltage electric surge & plasma current.
 */
function ElectricConnector({
  segmentIndex,
  status,
  surgeKey,
}: {
  segmentIndex: number;
  status: ConnectorEnergyStatus;
  surgeKey: number;
}) {
  const isCharged = status === 'surging' || status === 'energized';
  const isReady = status === 'ready';
  const isSurging = status === 'surging';
  const gradId = `electricRailGrad-${segmentIndex}`;
  const glowId = `electricGlow-${segmentIndex}`;
  const boltGradId = `electricBoltGrad-${segmentIndex}`;

  return (
    <div
      className="flex-1 relative h-[40px] flex items-center -mx-1.5 sm:-mx-2 z-10 pointer-events-none select-none"
      data-testid={`stepper-connector-${segmentIndex}`}
      data-energy-state={status}
    >
      {/* 1. Precision Recessed Track Base (Flush Between Pedestals) */}
      <div className="w-full h-[5px] rounded-full bg-slate-200/95 shadow-[inset_0_1.5px_2px_rgba(15,23,42,0.14),0_1px_0_rgba(255,255,255,0.9)] relative overflow-hidden">
        {/* Ready Pre-Charge Shimmer (when current step is valid and ready to advance) */}
        {isReady && (
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-sky-400/90 to-transparent animate-electric-ready" />
          </div>
        )}

        {/* Energized Filled Gradient Core */}
        <motion.div
          initial={false}
          animate={{ scaleX: isCharged ? 1 : 0 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-blue-600 shadow-[0_0_12px_rgba(6,182,212,0.65)]"
        />

        {/* High-Speed Luminous Plasma Spark Comet Traveling Left -> Right */}
        {isCharged && (
          <div
            key={`spark-${segmentIndex}-${surgeKey}-${isSurging ? 'surge' : 'flow'}`}
            className={`absolute top-1/2 -translate-y-1/2 left-0 w-14 sm:w-20 h-[5px] rounded-full bg-gradient-to-r from-transparent via-cyan-200 to-white shadow-[0_0_10px_#FFFFFF,0_0_16px_#38BDF8] ${
              isSurging ? 'animate-electric-spark-fast' : 'animate-electric-spark-loop'
            }`}
          />
        )}
      </div>

      {/* 2. SVG Electric Arc & High-Voltage Lightning Graphic Overlay */}
      <svg
        viewBox="0 0 240 40"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="45%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={boltGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="45%" stopColor="#E0F2FE" />
            <stop offset="78%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <filter id={glowId} x="-15%" y="-60%" width="130%" height="220%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Soft Ambient Electric Aura Along Charged Track */}
        {isCharged && (
          <line
            x1="0"
            y1="20"
            x2="240"
            y2="20"
            stroke={`url(#${gradId})`}
            strokeWidth="6"
            strokeOpacity="0.28"
            filter={`url(#${glowId})`}
          />
        )}

        {/* Primary High-Voltage Lightning Bolt Sweep (Fires Immediately on Forward Transition!) */}
        {isSurging && (
          <g key={`surge-bolt-${segmentIndex}-${surgeKey}`} filter={`url(#${glowId})`}>
            {/* Outer Cyan Electric Discharge */}
            <path
              d="M 0,20 L 18,12 L 34,27 L 54,10 L 74,28 L 96,11 L 118,29 L 140,10 L 162,27 L 184,12 L 204,26 L 222,15 L 240,20"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-electric-bolt-sweep"
            />
            {/* Crisp White Hot Core Arc */}
            <path
              d="M 0,20 L 18,12 L 34,27 L 54,10 L 74,28 L 96,11 L 118,29 L 140,10 L 162,27 L 184,12 L 204,26 L 222,15 L 240,20"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-electric-bolt-sweep"
            />
          </g>
        )}

        {/* Ongoing Live Electric Micro-Arc Flowing Left -> Right While Energized */}
        {isCharged && (
          <g filter={`url(#${glowId})`}>
            <path
              d="M 0,20 L 20,16.5 L 38,23.5 L 60,15.5 L 82,24 L 106,16 L 128,24 L 152,15.5 L 176,23.5 L 198,16.5 L 220,22.5 L 240,20"
              fill="none"
              stroke={`url(#${boltGradId})`}
              strokeWidth={isSurging ? '2.4' : '1.9'}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-electric-current-flow"
            />
            {/* Subtle Secondary Harmonic Electric Filament */}
            <path
              d="M 0,20 L 26,22.5 L 52,17.5 L 80,22 L 112,17.5 L 144,22.5 L 176,17.5 L 208,22 L 240,20"
              fill="none"
              stroke="#7DD3FC"
              strokeWidth="1.15"
              strokeOpacity="0.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-electric-arc-flicker"
            />
          </g>
        )}

        {/* Subtle Electric Pre-Charge Hairline When Step Is Ready */}
        {isReady && (
          <path
            d="M 0,20 L 24,18 L 48,22 L 76,18 L 104,22 L 136,18 L 168,22 L 200,18 L 240,20"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.25"
            strokeOpacity="0.5"
            strokeLinecap="round"
            className="animate-electric-current-flow"
          />
        )}
      </svg>
    </div>
  );
}

export default function RegistrationStepper3D({
  currentStep,
  isStep1Ready = false,
  isStep2Ready = false,
  onStepSelect,
}: RegistrationStepper3DProps) {
  const prevStepRef = useRef(currentStep);
  const [surgingSegment, setSurgingSegment] = useState<number | null>(null);
  const [surgeKey, setSurgeKey] = useState(0);
  const [arrivalNode, setArrivalNode] = useState<number | null>(null);

  useEffect(() => {
    const prev = prevStepRef.current;
    const triggered = detectTriggeredSurgeSegment(prev, currentStep);
    prevStepRef.current = currentStep;

    if (triggered !== null) {
      setSurgingSegment(triggered);
      setSurgeKey((k) => k + 1);

      // Fire destination arrival impact ring right as electric bolt lands (~460ms)
      const arrivalTimer = window.setTimeout(() => {
        setArrivalNode(currentStep);
      }, 420);

      const clearArrivalTimer = window.setTimeout(() => {
        setArrivalNode(null);
      }, 1150);

      // Settle surge into smooth continuous energized current (~920ms)
      const settleTimer = window.setTimeout(() => {
        setSurgingSegment(null);
      }, 920);

      return () => {
        window.clearTimeout(arrivalTimer);
        window.clearTimeout(clearArrivalTimer);
        window.clearTimeout(settleTimer);
      };
    }
  }, [currentStep]);

  const renderStepIcon = (id: number, status: StepNodeStatus) => {
    if (id === 1) return <Document3DIcon status={status} />;
    if (id === 2) return <Biodata3DIcon status={status} />;
    return <VaccineSchedule3DIcon status={status} />;
  };

  const connector1Status = getConnectorEnergyStatus({
    segmentIndex: 1,
    currentStep,
    isSurgingSegment: surgingSegment === 1,
    isSourceStepReady: isStep1Ready,
  });

  const connector2Status = getConnectorEnergyStatus({
    segmentIndex: 2,
    currentStep,
    isSurgingSegment: surgingSegment === 2,
    isSourceStepReady: isStep2Ready,
  });

  return (
    <nav
      aria-label="Tahapan Pendaftaran Vaksinasi"
      className="w-full px-6 sm:px-10 pt-4 pb-8 sm:pb-9 select-none"
      data-testid="registration-stepper-3d"
    >
      {/* Precision Single Horizontal Axis: [Node 1] — [Electric 1->2] — [Node 2] — [Electric 2->3] — [Node 3] */}
      <div className="flex items-center justify-between w-full">
        {STEP_ITEMS.map((item, idx) => {
          const status = getStepNodeStatus(item.id, currentStep);
          const isActive = status === 'active';
          const isCompleted = status === 'completed';
          const isClickable = Boolean(onStepSelect && isCompleted);
          const isReceivingArrival = arrivalNode === item.id;

          return (
            <React.Fragment key={item.id}>
              {/* 3D Pop-Out Hero Pedestal Node */}
              <div className="relative flex items-center justify-center shrink-0 z-20">
                {/* Ambient Soft Hero Glow Under Active / Completed 3D Pedestal */}
                <div
                  className={`absolute -inset-2.5 rounded-[28px] blur-xl transition-opacity duration-500 pointer-events-none ${
                    isActive
                      ? 'bg-gradient-to-tr from-[#0F3DDE]/30 via-sky-400/25 to-indigo-400/20 opacity-100'
                      : isCompleted
                        ? 'bg-emerald-400/20 opacity-90'
                        : 'opacity-0'
                  }`}
                />

                {/* Arrival Electric Shockwave Ring when Bolt Lands */}
                <AnimatePresence>
                  {isReceivingArrival && (
                    <motion.div
                      key={`arrival-${item.id}-${surgeKey}`}
                      initial={{ scale: 0.85, opacity: 0.85 }}
                      animate={{ scale: 1.42, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-[22px] border-2 border-cyan-400 shadow-[0_0_20px_rgba(56,189,248,0.75)] pointer-events-none"
                    />
                  )}
                </AnimatePresence>

                <motion.button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && onStepSelect?.(item.id)}
                  aria-label={item.ariaLabel}
                  aria-current={isActive ? 'step' : undefined}
                  data-testid={`stepper-node-${item.id}`}
                  data-step-status={status}
                  initial={false}
                  animate={{
                    y: isActive ? -4 : 0,
                    scale: isActive ? 1.06 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className={`relative w-[68px] h-[62px] sm:w-[78px] sm:h-[70px] rounded-[20px] sm:rounded-[22px] p-[3.5px] transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-400/40 ${
                    isClickable ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default'
                  } ${
                    isActive
                      ? 'bg-gradient-to-b from-white via-white to-blue-100/90 shadow-[0_16px_30px_-8px_rgba(15,61,222,0.40),0_5px_0_0_#1D4ED8]'
                      : isCompleted
                        ? 'bg-gradient-to-b from-white via-white to-emerald-100/80 shadow-[0_12px_22px_-8px_rgba(16,185,129,0.34),0_4px_0_0_#059669]'
                        : 'bg-gradient-to-b from-white to-slate-100 shadow-[0_8px_16px_-6px_rgba(15,23,42,0.10),0_3px_0_0_#CBD5E1]'
                  }`}
                >
                  {/* Inner 3D Glossy Stage Container */}
                  <div
                    className={`w-full h-full rounded-[16.5px] sm:rounded-[18.5px] relative flex items-center justify-center overflow-visible ${
                      isActive
                        ? 'bg-gradient-to-br from-[#0F3DDE] via-[#2563EB] to-[#0EA5E9] shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]'
                        : isCompleted
                          ? 'bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.35)]'
                          : 'bg-gradient-to-b from-slate-50 to-slate-100/90 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)]'
                    }`}
                  >
                    {/* Subtle Specular Glass Top Sheen Inside Pedestal */}
                    <div
                      className={`absolute inset-x-1.5 top-1 h-4 rounded-t-[13px] pointer-events-none ${
                        isActive || isCompleted
                          ? 'bg-gradient-to-b from-white/35 to-transparent'
                          : 'bg-gradient-to-b from-white/80 to-transparent'
                      }`}
                    />

                    {/* Precisely Centered 3D Travel Sticker Icon Inside Pedestal Card */}
                    <div
                      className={`relative z-10 flex items-center justify-center transition-transform duration-300 ${
                        isActive ? 'scale-105' : isCompleted ? 'scale-100' : 'scale-95 opacity-90'
                      }`}
                    >
                      <div
                        data-testid={`stepper-icon-motion-${item.id}`}
                        data-floating={isActive ? 'true' : 'false'}
                        className={`flex items-center justify-center ${
                          isActive ? 'animate-stepper-pop-float' : ''
                        }`}
                      >
                        {renderStepIcon(item.id, status)}
                      </div>
                    </div>
                  </div>

                  {/* Elevated 3D Emerald Check Badge on Completed Steps */}
                  <AnimatePresence>
                    {isCompleted && (
                      <motion.span
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center border-2 border-white shadow-[0_4px_10px_rgba(16,185,129,0.45)] z-30"
                      >
                        <Check size={13} strokeWidth={3.5} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                {/* Precisely Centered Step Label Directly Under Each 3D Pedestal */}
                <span
                  className={`absolute top-full left-1/2 -translate-x-1/2 mt-2.5 sm:mt-3 text-[8.5px] sm:text-[11px] font-extrabold tracking-[0.03em] sm:tracking-[0.09em] text-center leading-tight max-w-[90px] sm:max-w-none sm:whitespace-nowrap transition-colors duration-300 ${
                    isActive
                      ? 'text-[#0F3DDE]'
                      : isCompleted
                        ? 'text-emerald-700'
                        : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </div>

              {/* Precision Horizontal Electric Conduit Between Nodes */}
              {idx === 0 && (
                <ElectricConnector
                  segmentIndex={1}
                  status={connector1Status}
                  surgeKey={surgeKey}
                />
              )}
              {idx === 1 && (
                <ElectricConnector
                  segmentIndex={2}
                  status={connector2Status}
                  surgeKey={surgeKey}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
}
