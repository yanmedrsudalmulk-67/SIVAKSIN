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
 * 3D Pop-Out Icon 1: Layered Biometric Passport + KTP Identity Document Duo
 */
function Document3DIcon({ status }: { status: StepNodeStatus }) {
  const isMuted = status === 'upcoming';
  const isCompleted = status === 'completed';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="docPassCover" x1="8" y1="6" x2="40" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#0D9488' : '#1E40AF'} />
          <stop offset="100%" stopColor={isMuted ? '#64748B' : isCompleted ? '#065F46' : '#0F172A'} />
        </linearGradient>
        <linearGradient id="docKtpCard" x1="16" y1="18" x2="58" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor={isMuted ? '#F1F5F9' : '#EFF6FF'} />
          <stop offset="100%" stopColor={isMuted ? '#E2E8F0' : '#DBEAFE'} />
        </linearGradient>
        <linearGradient id="docKtpHeader" x1="18" y1="22" x2="56" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#2563EB'} />
          <stop offset="100%" stopColor={isMuted ? '#CBD5E1' : isCompleted ? '#059669' : '#0EA5E9'} />
        </linearGradient>
        <linearGradient id="docGoldChip" x1="22" y1="36" x2="32" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#CBD5E1' : '#FDE047'} />
          <stop offset="100%" stopColor={isMuted ? '#94A3B8' : '#D97706'} />
        </linearGradient>
        <filter id="docCardShadow" x="-20%" y="-20%" width="145%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.24" />
        </filter>
      </defs>

      {/* Back Layer: Angled 3D Passport Booklet */}
      <g transform="rotate(-11 26 30)" filter="url(#docCardShadow)">
        <rect x="8" y="8" width="28" height="38" rx="5.5" fill="url(#docPassCover)" />
        <rect x="8.75" y="8.75" width="26.5" height="36.5" rx="4.75" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.2" />
        {/* Passport Spine Highlight */}
        <path d="M12 10.5V43.5" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" strokeLinecap="round" />
        {/* Passport Emblem Globe */}
        <circle cx="23" cy="23" r="6" stroke={isMuted ? '#E2E8F0' : '#FDE68A'} strokeWidth="1.35" strokeOpacity="0.9" />
        <ellipse cx="23" cy="23" rx="2.8" ry="6" stroke={isMuted ? '#E2E8F0' : '#FDE68A'} strokeWidth="1.1" strokeOpacity="0.85" />
        <line x1="17" y1="23" x2="29" y2="23" stroke={isMuted ? '#E2E8F0' : '#FDE68A'} strokeWidth="1.1" strokeOpacity="0.85" />
        {/* Passport Bottom Micro Bar */}
        <rect x="17" y="34" width="12" height="2.4" rx="1.2" fill={isMuted ? '#E2E8F0' : '#FDE68A'} fillOpacity="0.85" />
      </g>

      {/* Front Layer: Glossy Elevated 3D KTP ID Card */}
      <g transform="rotate(4 39 39)" filter="url(#docCardShadow)">
        {/* Card 3D Bottom Thickness Rim */}
        <rect x="18" y="24" width="40" height="29" rx="6" fill={isMuted ? '#CBD5E1' : '#93C5FD'} />
        {/* Card Main Surface */}
        <rect x="18" y="21.5" width="40" height="29" rx="6" fill="url(#docKtpCard)" />
        <rect x="18.6" y="22.1" width="38.8" height="27.8" rx="5.4" stroke="#FFFFFF" strokeWidth="1.2" />
        {/* Top Medical-Blue Header Strip */}
        <path d="M18 27.5C18 24.1863 20.6863 21.5 24 21.5H52C55.3137 21.5 58 24.1863 58 27.5V29H18V27.5Z" fill="url(#docKtpHeader)" />
        {/* Gold Biometric Chip */}
        <rect x="22" y="33" width="8.5" height="6.5" rx="1.6" fill="url(#docGoldChip)" />
        {/* Identity Text Lines */}
        <rect x="22" y="42.5" width="16" height="2.4" rx="1.2" fill={isMuted ? '#94A3B8' : '#3B82F6'} fillOpacity="0.7" />
        <rect x="22" y="46.2" width="11" height="2" rx="1" fill="#94A3B8" fillOpacity="0.55" />
        {/* KTP Photo Box */}
        <rect x="42.5" y="32" width="11.5" height="14.5" rx="2.5" fill={isMuted ? '#CBD5E1' : '#BFDBFE'} />
        <circle cx="48.25" cy="36.8" r="2.4" fill={isMuted ? '#64748B' : '#1D4ED8'} />
        <path d="M44.3 44.5C44.8 41.8 46.3 40.6 48.25 40.6C50.2 40.6 51.7 41.8 52.2 44.5" fill={isMuted ? '#64748B' : '#1D4ED8'} />
      </g>
    </svg>
  );
}

/**
 * 3D Pop-Out Icon 2: Sculpted 3D Patient Profile Bust & Medical Identity Slate
 */
function Biodata3DIcon({ status }: { status: StepNodeStatus }) {
  const isMuted = status === 'upcoming';
  const isCompleted = status === 'completed';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bioPlate" x1="10" y1="12" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor={isMuted ? '#E2E8F0' : '#DBEAFE'} />
        </linearGradient>
        <radialGradient id="bioHead3D" cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor={isMuted ? '#E2E8F0' : isCompleted ? '#6EE7B7' : '#93C5FD'} />
          <stop offset="48%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#2563EB'} />
          <stop offset="100%" stopColor={isMuted ? '#64748B' : isCompleted ? '#047857' : '#1E3A8A'} />
        </radialGradient>
        <linearGradient id="bioBody3D" x1="18" y1="30" x2="46" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#CBD5E1' : isCompleted ? '#34D399' : '#38BDF8'} />
          <stop offset="55%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#059669' : '#2563EB'} />
          <stop offset="100%" stopColor={isMuted ? '#64748B' : isCompleted ? '#065F46' : '#1D4ED8'} />
        </linearGradient>
        <filter id="bioDrop" x="-20%" y="-20%" width="145%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.24" />
        </filter>
      </defs>

      {/* Background Sculpted Medical Clipboard / Identity Plate */}
      <g filter="url(#bioDrop)">
        <rect x="10" y="18.5" width="44" height="36" rx="9" fill={isMuted ? '#CBD5E1' : isCompleted ? '#A7F3D0' : '#93C5FD'} />
        <rect x="10" y="16" width="44" height="36" rx="9" fill="url(#bioPlate)" />
        <rect x="10.7" y="16.7" width="42.6" height="34.6" rx="8.3" stroke="#FFFFFF" strokeWidth="1.4" />
        {/* Data lines on right side of card */}
        <rect x="36" y="25" width="13" height="2.8" rx="1.4" fill={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#2563EB'} fillOpacity="0.8" />
        <rect x="36" y="31" width="10" height="2.4" rx="1.2" fill="#94A3B8" fillOpacity="0.65" />
        <rect x="36" y="36.5" width="12" height="2.4" rx="1.2" fill="#94A3B8" fillOpacity="0.45" />
        {/* Mini Medical Cross Accent */}
        <g transform="translate(41, 42.5)">
          <rect x="2.2" y="0" width="2.6" height="7" rx="1" fill={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#0EA5E9'} />
          <rect x="0" y="2.2" width="7" height="2.6" rx="1" fill={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#0EA5E9'} />
        </g>
      </g>

      {/* Pop-Out 3D Sculpted User Bust (Breaking above top border!) */}
      <g filter="url(#bioDrop)">
        {/* 3D Shoulders Dome */}
        <path
          d="M14.5 45.5C15.4 37.8 20.1 33.8 25.5 33.8C30.9 33.8 35.6 37.8 36.5 45.5C36.7 47.2 35.3 48.5 33.6 48.5H17.4C15.7 48.5 14.3 47.2 14.5 45.5Z"
          fill="url(#bioBody3D)"
        />
        <path
          d="M18.2 39.2C20.2 36.6 22.8 35.5 25.5 35.5C28.2 35.5 30.8 36.6 32.8 39.2"
          stroke="#FFFFFF"
          strokeOpacity="0.42"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* 3D Glossy Head Sphere */}
        <circle cx="25.5" cy="21" r="9.5" fill="url(#bioHead3D)" />
        {/* Specular Light Highlight on Sphere */}
        <ellipse cx="22.3" cy="17.5" rx="3.2" ry="1.9" transform="rotate(-25 22.3 17.5)" fill="#FFFFFF" fillOpacity="0.58" />
      </g>
    </svg>
  );
}

/**
 * 3D Pop-Out Icon 3: Dimensional Medical Calendar + Glossy 3D Vaccine Vial & Syringe
 */
function VaccineSchedule3DIcon({ status }: { status: StepNodeStatus }) {
  const isMuted = status === 'upcoming';
  const isCompleted = status === 'completed';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="calBody" x1="8" y1="18" x2="46" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor={isMuted ? '#E2E8F0' : '#EFF6FF'} />
        </linearGradient>
        <linearGradient id="calTop" x1="8" y1="16" x2="46" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#0F3DDE'} />
          <stop offset="100%" stopColor={isMuted ? '#64748B' : isCompleted ? '#0D9488' : '#0EA5E9'} />
        </linearGradient>
        <linearGradient id="syrBarrel" x1="28" y1="10" x2="54" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor={isMuted ? '#E2E8F0' : '#BAE6FD'} />
          <stop offset="100%" stopColor={isMuted ? '#CBD5E1' : '#38BDF8'} />
        </linearGradient>
        <linearGradient id="syrLiquid" x1="34" y1="18" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isMuted ? '#94A3B8' : isCompleted ? '#34D399' : '#06B6D4'} />
          <stop offset="100%" stopColor={isMuted ? '#64748B' : isCompleted ? '#059669' : '#2563EB'} />
        </linearGradient>
        <filter id="vacDrop" x="-20%" y="-20%" width="150%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Back/Base Layer: 3D Medical Calendar Block */}
      <g filter="url(#vacDrop)">
        {/* Calendar Bottom Depth Lip */}
        <rect x="8" y="21" width="38" height="33" rx="8" fill={isMuted ? '#CBD5E1' : '#93C5FD'} />
        {/* Calendar Main Body */}
        <rect x="8" y="18.5" width="38" height="33" rx="8" fill="url(#calBody)" />
        <rect x="8.6" y="19.1" width="36.8" height="31.8" rx="7.4" stroke="#FFFFFF" strokeWidth="1.2" />
        {/* Calendar Top Header */}
        <path d="M8 26.5C8 22.0817 11.5817 18.5 16 18.5H38C42.4183 18.5 46 22.0817 46 26.5V28.5H8V26.5Z" fill="url(#calTop)" />
        {/* 3D Calendar Rings */}
        <rect x="15.5" y="14" width="4" height="8.5" rx="2" fill={isMuted ? '#64748B' : '#1E293B'} />
        <rect x="34.5" y="14" width="4" height="8.5" rx="2" fill={isMuted ? '#64748B' : '#1E293B'} />
        {/* Calendar Date Grid Dots */}
        <rect x="14" y="33" width="6.5" height="5" rx="1.5" fill={isMuted ? '#CBD5E1' : '#BFDBFE'} />
        <rect x="23.5" y="33" width="6.5" height="5" rx="1.5" fill={isMuted ? '#94A3B8' : isCompleted ? '#10B981' : '#2563EB'} />
        <rect x="33" y="33" width="6.5" height="5" rx="1.5" fill={isMuted ? '#CBD5E1' : '#BFDBFE'} />
        <rect x="14" y="41" width="6.5" height="5" rx="1.5" fill={isMuted ? '#CBD5E1' : '#DBEAFE'} />
        <rect x="23.5" y="41" width="6.5" height="5" rx="1.5" fill={isMuted ? '#CBD5E1' : '#DBEAFE'} />
      </g>

      {/* Pop-Out Front Layer: Glossy 3D Angled Medical Syringe (Hero Banner Signature) */}
      <g transform="translate(39 27) rotate(42)" filter="url(#vacDrop)">
        {/* Plunger Top Handle */}
        <rect x="-5.5" y="-22" width="11" height="3.2" rx="1.6" fill={isMuted ? '#64748B' : '#1E40AF'} />
        {/* Plunger Rod */}
        <rect x="-1.8" y="-19" width="3.6" height="8.5" fill={isMuted ? '#CBD5E1' : '#E0F2FE'} />
        {/* Barrel Flange */}
        <rect x="-8" y="-11.5" width="16" height="3" rx="1.5" fill="#FFFFFF" />
        {/* Glass Syringe Barrel */}
        <rect x="-5.8" y="-8.5" width="11.6" height="23" rx="3" fill="url(#syrBarrel)" stroke="#FFFFFF" strokeWidth="1.1" />
        {/* Glowing Blue/Cyan Vaccine Serum Inside */}
        <rect x="-4.1" y="-1" width="8.2" height="14" rx="1.8" fill="url(#syrLiquid)" />
        {/* Glass Specular Streak */}
        <rect x="-3.4" y="-6.5" width="2" height="18.5" rx="1" fill="#FFFFFF" fillOpacity="0.65" />
        {/* Measurement Tick Marks */}
        <line x1="1.8" y1="-4" x2="4.6" y2="-4" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
        <line x1="1.8" y1="0.5" x2="4.6" y2="0.5" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
        <line x1="1.8" y1="5" x2="4.6" y2="5" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
        {/* Hub & Needle */}
        <path d="M-2.6 14.5H2.6L1.7 18.2H-1.7L-2.6 14.5Z" fill={isMuted ? '#64748B' : '#0284C7'} />
        <line x1="0" y1="18.2" x2="0" y2="25.5" stroke={isMuted ? '#64748B' : '#334155'} strokeWidth="1.5" strokeLinecap="round" />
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

                    {/* 3D Pop-Out Icon Breaking Out Above Top Rim (Hero Banner Style) */}
                    <div
                      className={`relative z-10 -mt-3 sm:-mt-3.5 transition-transform duration-300 ${
                        isActive ? 'animate-stepper-pop-float scale-110' : isCompleted ? 'scale-105' : 'scale-95 opacity-85'
                      }`}
                    >
                      {renderStepIcon(item.id, status)}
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
                  className={`absolute top-full left-1/2 -translate-x-1/2 mt-3 whitespace-nowrap text-[10px] sm:text-[11px] font-extrabold tracking-[0.09em] transition-colors duration-300 ${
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
