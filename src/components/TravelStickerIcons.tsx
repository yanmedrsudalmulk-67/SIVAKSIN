import React, { useId } from 'react';
import * as RawLucide from 'lucide-react';
import { resolveLordiconSize } from '../utils/lordiconMotion';

export type LucideProps = RawLucide.LucideProps;

/**
 * Lordicon "Travel Icon Group" Animated Icon System (100% faithful monochrome rounded aesthetic)
 * - Clean adaptive `currentColor` monochrome geometry (no multi-color sticker borders)
 * - Signature Lordicon mix of smooth rounded outlines (`strokeWidth="1.9"`) & solid silhouettes
 *   with genuine transparent SVG `<mask>` negative-space cutouts
 * - Smooth Lottie-style periodic micro-animations matching the reference video
 */

export interface StickerIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
  color?: string;
  fill?: string;
  stroke?: string;
  className?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  [key: string]: any;
}

function LordiconSvg({
  size = 20,
  className = '',
  children,
  viewBox = '0 0 24 24',
  strokeWidth: _strokeWidth,
  fill: _fill,
  stroke: _stroke,
  color,
  style,
  ...rest
}: StickerIconProps & { viewBox?: string }) {
  const px = resolveLordiconSize(size, 20);

  return (
    <svg
      width={px}
      height={px}
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`li-svg-root ${className}`}
      style={color ? { color, ...style } : style}
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ============================================================================
   1. EXACT 12 REFERENCE ICONS FROM LORDICON "TRAVEL ICON GROUP"
   ============================================================================ */

/** Row 1, Col 1: Map Pin with inner Checkmark (pendulum tilt from pin tip + check pop) */
export function MapPin(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-bottom li-anim-pin">
        <path
          d="M12 21.2C12 21.2 18.5 15.1 18.5 9.8C18.5 6.21 15.59 3.3 12 3.3C8.41 3.3 5.5 6.21 5.5 9.8C5.5 15.1 12 21.2 12 21.2Z"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.3 9.9L11.2 11.8L14.9 8.1"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="li-anim-check"
        />
      </g>
    </LordiconSvg>
  );
}

/** Row 1, Col 2: Solid Takeoff Airplane + Rounded Runway Bar (diagonal takeoff glide) */
export function Plane(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-plane-takeoff">
        <path
          d="M21.2 10.6C21.6 11.4 21.2 12.4 20.3 12.8L8.4 17.5C7.3 17.9 6.1 17.7 5.3 16.9L3.1 14.5C2.7 14 2.9 13.3 3.5 13L4.9 12.5C5.4 12.3 5.9 12.4 6.3 12.7L7.8 13.8L11.8 12.2L8.4 7.7C8 7.1 8.2 6.3 8.9 6L10.3 5.4C10.9 5.2 11.6 5.3 12 5.8L16.2 10.3L19.1 9.2C20 8.8 20.9 9.7 21.2 10.6Z"
          fill="currentColor"
        />
      </g>
      <rect x="4" y="19.3" width="16" height="2" rx="1" fill="currentColor" />
    </LordiconSvg>
  );
}

/** Row 1, Col 3: Rounded Outline Home with Arched Doorway (elastic squash & pop) */
export function Home(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-bottom li-anim-home">
        <path
          d="M4.2 10.3L11.1 4.4C11.6 4 12.4 4 12.9 4.4L19.8 10.3C20.2 10.7 20.5 11.2 20.5 11.8V18.8C20.5 19.6 19.8 20.3 19 20.3H15.3C14.8 20.3 14.4 19.9 14.4 19.4V15.5C14.4 14.2 13.3 13.2 12 13.2C10.7 13.2 9.6 14.2 9.6 15.5V19.4C9.6 19.9 9.2 20.3 8.7 20.3H5C4.2 20.3 3.5 19.6 3.5 18.8V11.8C3.5 11.2 3.8 10.7 4.2 10.3Z"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </LordiconSvg>
  );
}

/** Row 2, Col 1: Solid Circle with Transparent Question Mark Cutout (playful wobble) */
export function HelpCircle(props: StickerIconProps) {
  const maskId = `li-help-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M9.7 9.4C9.7 8.1 10.7 7.1 12.1 7.1C13.4 7.1 14.4 8 14.4 9.2C14.4 10.2 13.7 10.8 12.8 11.4C12.2 11.8 12 12.2 12 13"
            stroke="black"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="12" cy="16.4" r="1.25" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-help">
        <circle cx="12" cy="12" r="9.4" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

/** Row 2, Col 2: Minimalist Rounded Globe / Travel World (Lordicon smooth wave motion) */
export function Globe(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-globe">
        <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.9" />
        <ellipse cx="12" cy="12" rx="4.2" ry="8.8" stroke="currentColor" strokeWidth="1.75" />
        <path d="M3.6 12H20.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M5.2 7.5H18.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <path d="M5.2 16.5H18.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      </g>
    </LordiconSvg>
  );
}

/** Row 2, Col 3: Solid Rolling Travel Suitcase with Twin Cutout Ribs & Wheels (signature diagonal roll tilt!) */
export function Package(props: StickerIconProps) {
  const maskId = `li-suitcase-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="9.3" y="10.2" width="1.7" height="6.8" rx="0.85" fill="black" />
          <rect x="13" y="10.2" width="1.7" height="6.8" rx="0.85" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-bottom li-anim-suitcase">
        <path
          d="M9.6 6.8V4.6C9.6 3.9 10.1 3.4 10.8 3.4H13.2C13.9 3.4 14.4 3.9 14.4 4.6V6.8"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <rect x="6" y="6.8" width="12" height="13.2" rx="3" fill="currentColor" mask={`url(#${maskId})`} />
        <circle cx="8.8" cy="21" r="1.2" fill="currentColor" />
        <circle cx="15.2" cy="21" r="1.2" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

/** Row 2, Col 3 Medical Variant: Solid Rolling Medical Kit Suitcase with Cross Cutout */
export function BriefcaseMedical(props: StickerIconProps) {
  const maskId = `li-medkit-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="11" y="10.2" width="2" height="6.4" rx="0.8" fill="black" />
          <rect x="8.8" y="12.4" width="6.4" height="2" rx="0.8" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-bottom li-anim-suitcase">
        <path
          d="M9.2 7V5C9.2 4.2 9.8 3.6 10.6 3.6H13.4C14.2 3.6 14.8 4.2 14.8 5V7"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <rect x="4" y="7" width="16" height="12.8" rx="3" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function PackagePlus(props: StickerIconProps) {
  return <Package {...props} />;
}

/** Row 3, Col 1: Rounded Outline Briefcase with Handle & Clasp (pendulum swing!) */
export function Briefcase(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-top li-anim-briefcase">
        <path
          d="M9 7.2V5.3C9 4.5 9.6 3.9 10.4 3.9H13.6C14.4 3.9 15 4.5 15 5.3V7.2"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <rect x="3.8" y="7.2" width="16.4" height="12.6" rx="2.6" stroke="currentColor" strokeWidth="1.95" />
        <path d="M3.8 12.2H20.2" stroke="currentColor" strokeWidth="1.8" />
        <rect x="10.6" y="11.1" width="2.8" height="2.4" rx="0.8" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

/** Row 3, Col 2: Solid Rounded Calendar with Ring Pegs & 2x3 Twinkling Dot Cutouts */
export function Calendar(props: StickerIconProps) {
  const maskId = `li-cal-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          {/* Header separator line */}
          <rect x="3.5" y="9.4" width="17" height="1.5" fill="black" />
          {/* 2x3 circular date dot cutouts matching reference Row 3 Col 2 */}
          <circle cx="8.2" cy="13.6" r="1.15" fill="black" className="li-anim-dot-1" />
          <circle cx="12" cy="13.6" r="1.15" fill="black" className="li-anim-dot-2" />
          <circle cx="15.8" cy="13.6" r="1.15" fill="black" className="li-anim-dot-3" />
          <circle cx="8.2" cy="17.1" r="1.15" fill="black" className="li-anim-dot-2" />
          <circle cx="12" cy="17.1" r="1.15" fill="black" className="li-anim-dot-3" />
          <circle cx="15.8" cy="17.1" r="1.15" fill="black" className="li-anim-dot-1" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-calendar">
        <rect x="7.5" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect x="14.3" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect x="3.8" y="5.2" width="16.4" height="15.3" rx="3" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function CalendarDays(props: StickerIconProps) {
  return <Calendar {...props} />;
}

export function CalendarRange(props: StickerIconProps) {
  return <Calendar {...props} />;
}

/** Row 3, Col 2 Variant: Solid Calendar with Checkmark Cutout */
export function CalendarCheck(props: StickerIconProps) {
  const maskId = `li-calchk-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="3.5" y="9.4" width="17" height="1.5" fill="black" />
          <path
            d="M8.8 15.2L11.1 17.4L15.6 13"
            stroke="black"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="li-anim-check"
          />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-calendar">
        <rect x="7.5" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect x="14.3" y="3" width="2.2" height="3.6" rx="1.1" fill="currentColor" />
        <rect x="3.8" y="5.2" width="16.4" height="15.3" rx="3" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

/** Row 3, Col 3: Rounded Outline Info Circle with Spinning 'i' */
export function Info(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.95" />
      <g className="li-origin-center li-anim-info">
        <line x1="12" y1="11.2" x2="12" y2="16.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="12" cy="8" r="1.2" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

/** Row 4, Col 1: Solid Rounded CreditCard / KTP with Transparent Magnetic Stripe & Chip Cutout (swipe tilt!) */
export function CreditCard(props: StickerIconProps) {
  const maskId = `li-card-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="2.5" y="8.8" width="19" height="2.4" fill="black" />
          <rect x="6.2" y="14.6" width="4.4" height="2" rx="1" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-card">
        <rect x="3" y="5.2" width="18" height="13.6" rx="2.8" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

/** Row 4, Col 3: Solid Boarding Pass / Travel Ticket with Semicircular Notches & Tear Dots (snap-tilt!) */
export function FileText(props: StickerIconProps) {
  const maskId = `li-ticket-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          {/* Semicircular left & right ticket notches */}
          <circle cx="3" cy="12" r="2.3" fill="black" />
          <circle cx="21" cy="12" r="2.3" fill="black" />
          {/* Vertical perforated tear-line dots */}
          <circle cx="12" cy="7.8" r="0.95" fill="black" />
          <circle cx="12" cy="12" r="0.95" fill="black" />
          <circle cx="12" cy="16.2" r="0.95" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-ticket">
        <rect x="3" y="5.4" width="18" height="13.2" rx="2.6" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

/** Verified Certificate / E-ICV Document in Lordicon Solid-Cutout Style */
export function FileCheck2(props: StickerIconProps) {
  const maskId = `li-filechk-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M8.6 13.4L10.9 15.7L15.6 10.9"
            stroke="black"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="li-anim-check"
          />
          <rect x="8.2" y="7.1" width="5.2" height="1.6" rx="0.8" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-ticket">
        <path
          d="M6.4 3.4H14.2L19 8.2V18.4C19 19.7 17.9 20.8 16.6 20.8H6.4C5.1 20.8 4 19.7 4 18.4V5.8C4 4.5 5.1 3.4 6.4 3.4Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

export function BookOpenCheck(props: StickerIconProps) {
  return <FileCheck2 {...props} />;
}

export function FileSignature(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pencil">
        <path
          d="M14.2 3.8H6.8C5.6 3.8 4.6 4.8 4.6 6V18C4.6 19.2 5.6 20.2 6.8 20.2H17.2C18.4 20.2 19.4 19.2 19.4 18V9L14.2 3.8Z"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M8.4 15.2C9.5 13.6 10.7 13.6 11.4 15C12.1 16.2 13.2 14.5 15.6 14.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
        <line x1="8.4" y1="9.8" x2="13" y2="9.8" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
      </g>
    </LordiconSvg>
  );
}

export function ClipboardCheck(props: StickerIconProps) {
  return <FileCheck2 {...props} />;
}

/* ============================================================================
   2. MEDICAL & SIVAKSIN DOMAIN ICONS (MATCHING 100% LORDICON ROUNDED STYLE)
   ============================================================================ */

/** Lordicon Syringe: Smooth Rounded Outline + Animated Plunger Press & Droplet Pop */
export function Syringe(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      {/* Animated Plunger Rod & Thumb Cap */}
      <g className="li-anim-syringe">
        <line x1="17.2" y1="3.4" x2="20.6" y2="6.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="18.9" y1="5.1" x2="16.2" y2="7.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </g>
      {/* Syringe Flange & Barrel */}
      <line x1="13.5" y1="5.1" x2="18.9" y2="10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M15.4 7L8.2 14.2C7.7 14.7 7.7 15.5 8.2 16L8.4 16.2C8.9 16.7 9.7 16.7 10.2 16.2L17.4 9"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Solid Liquid Fill Inside Barrel */}
      <path d="M12.7 9.8L14.5 11.6L10.3 15.8L8.5 14L12.7 9.8Z" fill="currentColor" opacity="0.4" />
      {/* Needle */}
      <line x1="8.2" y1="16" x2="4.4" y2="19.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {/* Animated Droplet Pop at Needle Tip */}
      <circle cx="3.8" cy="20.4" r="1.2" fill="currentColor" className="li-origin-center li-anim-droplet" />
    </LordiconSvg>
  );
}

/** Lordicon Stethoscope: Rounded Binaural Outline + Heartbeat Pulsing Solid Chestpiece */
export function Stethoscope(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <path
        d="M5.5 4.2V9.2C5.5 12.4 8 14.8 11 14.8C14 14.8 16.5 12.4 16.5 9.2V4.2"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path d="M4.2 4.2H6.8M15.2 4.2H17.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path
        d="M11 14.8V16.6C11 18.8 12.8 20.5 15 20.5C17.2 20.5 19 18.8 19 16.6V13.8"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <g className="li-origin-center li-anim-stetho">
        <circle cx="19" cy="11.5" r="2.7" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Solid Shield with Transparent Checkmark Cutout (elastic pop!) */
export function ShieldCheck(props: StickerIconProps) {
  const maskId = `li-shchk-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M8.8 12.2L11 14.4L15.6 9.8"
            stroke="black"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="li-anim-check"
          />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-shield">
        <path
          d="M12 2.9L4.6 6V11.6C4.6 16.2 7.8 20.1 12 21.3C16.2 20.1 19.4 16.2 19.4 11.6V6L12 2.9Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

export function Shield(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-shield">
        <path
          d="M12 3.2L4.8 6.2V11.6C4.8 16 7.9 19.8 12 21C16.1 19.8 19.2 16 19.2 11.6V6.2L12 3.2Z"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinejoin="round"
        />
      </g>
    </LordiconSvg>
  );
}

export function ShieldAlert(props: StickerIconProps) {
  const maskId = `li-shalt-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <line x1="12" y1="8.2" x2="12" y2="13" stroke="black" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="16.1" r="1.15" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-shield">
        <path
          d="M12 2.9L4.6 6V11.6C4.6 16.2 7.8 20.1 12 21.3C16.2 20.1 19.4 16.2 19.4 11.6V6L12 2.9Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Solid Award Ribbon Medallion (gentle pendulum swing) */
export function Award(props: StickerIconProps) {
  const maskId = `li-award-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="9.4" r="2.7" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-top li-anim-briefcase">
        <path d="M8.5 14.5L7.4 21L12 18.8L16.6 21L15.5 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="12" cy="9.4" r="6" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Rounded Solid Star (twinkle scale) */
export function Star(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-sparkle">
        <path
          d="M12 3.3L14.6 8.6L20.4 9.4L16.2 13.5L17.2 19.3L12 16.5L6.8 19.3L7.8 13.5L3.6 9.4L9.4 8.6L12 3.3Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Twinkling Sparkles */
export function Sparkles(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-sparkle">
        <path
          d="M11 3.4L12.9 8.7L18.2 10.6L12.9 12.5L11 17.8L9.1 12.5L3.8 10.6L9.1 8.7L11 3.4Z"
          fill="currentColor"
        />
        <path
          d="M18.2 14.2L19 16.6L21.4 17.4L19 18.2L18.2 20.6L17.4 18.2L15 17.4L17.4 16.6L18.2 14.2Z"
          fill="currentColor"
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Solid Circle with Checkmark Cutout */
export function CheckCircle2(props: StickerIconProps) {
  const maskId = `li-chkcirc-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M8.2 12.3L10.8 14.9L16 9.6"
            stroke="black"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="li-anim-check"
          />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-pop">
        <circle cx="12" cy="12" r="9.3" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function CheckCircle(props: StickerIconProps) {
  return <CheckCircle2 {...props} />;
}

/** Lordicon Solid Alert Circle with Exclamation Cutout */
export function AlertCircle(props: StickerIconProps) {
  const maskId = `li-altcirc-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <line x1="12" y1="7.4" x2="12" y2="12.9" stroke="black" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="16.3" r="1.25" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-help">
        <circle cx="12" cy="12" r="9.3" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function AlertTriangle(props: StickerIconProps) {
  const maskId = `li-alttri-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <line x1="12" y1="9.2" x2="12" y2="13.8" stroke="black" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="16.8" r="1.15" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-help">
        <path
          d="M10.4 4.5C11.1 3.3 12.9 3.3 13.6 4.5L21 17.4C21.7 18.6 20.8 20.1 19.4 20.1H4.6C3.2 20.1 2.3 18.6 3 17.4L10.4 4.5Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Clock with Animated Sweeping Hand */
export function Clock(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.95" />
      <line x1="12" y1="12" x2="15.4" y2="13.8" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" />
      <g className="li-origin-center li-anim-clock">
        <line x1="12" y1="12" x2="12" y2="7.2" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" />
      </g>
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </LordiconSvg>
  );
}

export function History(props: StickerIconProps) {
  return <Clock {...props} />;
}

/** Lordicon Bell with Classic Ringing Swing */
export function Bell(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-top li-anim-bell">
        <path
          d="M12 3.5C8.9 3.5 6.6 5.8 6.6 8.9V13.2L4.8 15.8C4.4 16.4 4.8 17.2 5.6 17.2H18.4C19.2 17.2 19.6 16.4 19.2 15.8L17.4 13.2V8.9C17.4 5.8 15.1 3.5 12 3.5Z"
          fill="currentColor"
        />
        <path d="M9.8 18.8C10.2 19.9 11 20.6 12 20.6C13 20.6 13.8 19.9 14.2 18.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon User Avatar with Friendly Nod */
export function User(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-user">
        <circle cx="12" cy="8" r="3.8" fill="currentColor" />
      </g>
      <path
        d="M5.2 19.6C5.6 16.1 8.4 14 12 14C15.6 14 18.4 16.1 18.8 19.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </LordiconSvg>
  );
}

export function Users(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-user">
        <circle cx="9.2" cy="8.2" r="3.2" fill="currentColor" />
        <circle cx="16.4" cy="9.3" r="2.4" fill="currentColor" opacity="0.7" />
      </g>
      <path d="M3.8 19.4C4.2 16.3 6.5 14.4 9.2 14.4C11.9 14.4 14.2 16.3 14.6 19.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M15.4 14.7C17.6 14.9 19.6 16.4 20.1 19" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" opacity="0.75" />
    </LordiconSvg>
  );
}

export function UserCheck(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-user">
        <circle cx="9.6" cy="8" r="3.4" fill="currentColor" />
      </g>
      <path d="M4 19.4C4.4 16.2 6.8 14.2 9.6 14.2C12.4 14.2 14.8 16.2 15.2 19.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 11.8L17.8 13.6L21 10.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="li-anim-check" />
    </LordiconSvg>
  );
}

/** Lordicon UploadCloud / Cloud / Upload / Download with Animated Bobbing Arrow */
export function UploadCloud(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <path
        d="M7.2 18.2H6.5C4.5 18.2 3 16.7 3 14.7C3 13 4.2 11.6 5.8 11.3C6.3 8.2 9 6 12.2 6C15.5 6 18.3 8.4 18.7 11.7C20 12.2 21 13.4 21 14.9C21 16.7 19.5 18.2 17.7 18.2H16.8"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="li-anim-cloud-arrow">
        <path d="M12 19.5V12.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M9.3 14.6L12 11.9L14.7 14.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </LordiconSvg>
  );
}

export function Cloud(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-globe">
        <path
          d="M7 18.2C4.8 18.2 3 16.5 3 14.3C3 12.4 4.4 10.8 6.2 10.5C6.8 7.6 9.3 5.5 12.4 5.5C15.7 5.5 18.4 7.9 18.8 11.1C20.1 11.6 21 12.8 21 14.3C21 16.5 19.2 18.2 17 18.2H7Z"
          fill="currentColor"
        />
      </g>
    </LordiconSvg>
  );
}

export function Upload(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-anim-cloud-arrow">
        <path d="M12 15.2V4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M8.5 8.2L12 4.7L15.5 8.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M4.5 15.5V18C4.5 19 5.3 19.8 6.3 19.8H17.7C18.7 19.8 19.5 19 19.5 18V15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </LordiconSvg>
  );
}

export function Download(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-anim-cloud-arrow">
        <path d="M12 4.8V15.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M8.5 11.8L12 15.3L15.5 11.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M4.5 15.5V18C4.5 19 5.3 19.8 6.3 19.8H17.7C18.7 19.8 19.5 19 19.5 18V15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </LordiconSvg>
  );
}

/** Lordicon Search Magnifier (orbital scan tilt) */
export function Search(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-search">
        <circle cx="10.8" cy="10.8" r="6.6" stroke="currentColor" strokeWidth="2.1" />
        <line x1="15.8" y1="15.8" x2="20.2" y2="20.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Settings Gear (mechanical quarter-turn spin) */
export function Settings(props: StickerIconProps) {
  const maskId = `li-gear-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="12" r="3" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-gear">
        <path
          d="M10.4 3.4H13.6L14.2 5.7C14.8 5.9 15.4 6.2 16 6.6L18.2 5.6L20.4 7.8L19.4 10C19.8 10.6 20.1 11.2 20.3 11.8L22.5 12.4V15.6L20.3 16.2C20.1 16.8 19.8 17.4 19.4 18L20.4 20.2L18.2 22.4L16 21.4C15.4 21.8 14.8 22.1 14.2 22.3L13.6 24.5H10.4L9.8 22.3C9.2 22.1 8.6 21.8 8 21.4L5.8 22.4L3.6 20.2L4.6 18C4.2 17.4 3.9 16.8 3.7 16.2L1.5 15.6V12.4L3.7 11.8C3.9 11.2 4.2 10.6 4.6 10L3.6 7.8L5.8 5.6L8 6.6C8.6 6.2 9.2 5.9 9.8 5.7L10.4 3.4Z"
          transform="translate(0 -1.9) scale(0.92) translate(1.05 1.05)"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Phone (classic ringing vibrate) */
export function Phone(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-phone">
        <path
          d="M6.6 4.2H9.3C9.9 4.2 10.4 4.6 10.5 5.2L11.2 8.2C11.3 8.7 11.1 9.2 10.7 9.5L9.1 10.7C10.1 12.7 11.7 14.3 13.7 15.3L14.9 13.7C15.2 13.3 15.7 13.1 16.2 13.2L19.2 13.9C19.8 14 20.2 14.5 20.2 15.1V17.8C20.2 19 19.2 20 17.9 19.9C10.4 19.4 4.6 13.6 4.1 6.1C4 4.9 5.3 4.2 6.6 4.2Z"
          fill="currentColor"
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon MessageCircle (typing dot bounce) */
export function MessageCircle(props: StickerIconProps) {
  const maskId = `li-msg-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle cx="8.6" cy="11.6" r="1.2" fill="black" className="li-anim-dot-1" />
          <circle cx="12" cy="11.6" r="1.2" fill="black" className="li-anim-dot-2" />
          <circle cx="15.4" cy="11.6" r="1.2" fill="black" className="li-anim-dot-3" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-pop">
        <path
          d="M12 3.8C7.2 3.8 3.5 7.2 3.5 11.6C3.5 13.6 4.3 15.4 5.6 16.8L4.4 20.2L8.4 19C9.5 19.4 10.7 19.6 12 19.6C16.8 19.6 20.5 16.2 20.5 11.6C20.5 7.2 16.8 3.8 12 3.8Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

/** Lordicon Mail Envelope */
export function Mail(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-card">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.6" stroke="currentColor" strokeWidth="1.95" />
        <path d="M4.5 7L12 12.6L19.5 7" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </LordiconSvg>
  );
}

export function Camera(props: StickerIconProps) {
  const maskId = `li-cam-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="13.2" r="3.2" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-pop">
        <path
          d="M8.5 5.4H15.5L17 7.6H19C20.2 7.6 21.2 8.6 21.2 9.8V17.4C21.2 18.6 20.2 19.6 19 19.6H5C3.8 19.6 2.8 18.6 2.8 17.4V9.8C2.8 8.6 3.8 7.6 5 7.6H7L8.5 5.4Z"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    </LordiconSvg>
  );
}

export function Building(props: StickerIconProps) {
  const maskId = `li-bld-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="8.5" y="7.5" width="2.2" height="2.2" rx="0.5" fill="black" />
          <rect x="13.3" y="7.5" width="2.2" height="2.2" rx="0.5" fill="black" />
          <rect x="8.5" y="11.6" width="2.2" height="2.2" rx="0.5" fill="black" />
          <rect x="13.3" y="11.6" width="2.2" height="2.2" rx="0.5" fill="black" />
          <rect x="10.5" y="16" width="3" height="4.5" rx="0.8" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-bottom li-anim-home">
        <rect x="5.4" y="4" width="13.2" height="16.4" rx="2.2" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function Building2(props: StickerIconProps) {
  return <Building {...props} />;
}

export function Printer(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <path d="M7.2 8.4V4.5C7.2 3.9 7.7 3.4 8.3 3.4H15.7C16.3 3.4 16.8 3.9 16.8 4.5V8.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="3.8" y="8.4" width="16.4" height="7.8" rx="2.4" fill="currentColor" />
      <g className="li-anim-cloud-arrow">
        <rect x="7.5" y="14.2" width="9" height="6.2" rx="1.2" stroke="currentColor" strokeWidth="1.9" fill="none" />
      </g>
    </LordiconSvg>
  );
}

export function QrCode(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <rect x="4" y="4" width="6.2" height="6.2" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13.8" y="4" width="6.2" height="6.2" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="4" y="13.8" width="6.2" height="6.2" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="14.2" y="14.2" width="2.4" height="2.4" rx="0.5" fill="currentColor" />
      <rect x="17.8" y="17.8" width="2.4" height="2.4" rx="0.5" fill="currentColor" />
      <line x1="3.2" y1="12" x2="20.8" y2="12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="li-anim-qr" />
    </LordiconSvg>
  );
}

export function Quote(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pop">
        <path d="M5 12.2C5 8.5 7.4 6.2 10.4 5.6V8.1C8.8 8.6 8 9.7 8 11.4H10.5V17.4H5V12.2Z" fill="currentColor" />
        <path d="M13.5 12.2C13.5 8.5 15.9 6.2 18.9 5.6V8.1C17.3 8.6 16.5 9.7 16.5 11.4H19V17.4H13.5V12.2Z" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

export function Database(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pop">
        <ellipse cx="12" cy="6.4" rx="7.2" ry="2.8" fill="currentColor" />
        <path d="M4.8 11.5C4.8 13.1 8 14.3 12 14.3C16 14.3 19.2 13.1 19.2 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4.8 6.4V17.4C4.8 19 8 20.2 12 20.2C16 20.2 19.2 19 19.2 17.4V6.4" stroke="currentColor" strokeWidth="2" />
      </g>
    </LordiconSvg>
  );
}

export function Layers(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-globe">
        <path d="M12 4.2L20.2 8.8L12 13.4L3.8 8.8L12 4.2Z" fill="currentColor" />
        <path d="M4.2 13L12 17.4L19.8 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4.2 16.8L12 21L19.8 16.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      </g>
    </LordiconSvg>
  );
}

export function Activity(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <path
        d="M3.2 12.2H7L9.6 5.8L14.2 18.2L16.8 12.2H20.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="li-origin-center li-anim-stetho"
      />
    </LordiconSvg>
  );
}

export function FileSpreadsheet(props: StickerIconProps) {
  return <FileText {...props} />;
}

export function Lock(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-anim-lock">
        <path d="M8.2 10.6V7.8C8.2 5.7 9.9 4 12 4C14.1 4 15.8 5.7 15.8 7.8V10.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </g>
      <rect x="5" y="10.4" width="14" height="9.8" rx="2.6" fill="currentColor" />
    </LordiconSvg>
  );
}

export function Hash(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pop">
        <line x1="5" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <line x1="5" y1="15" x2="19" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="4.5" x2="8.2" y2="19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <line x1="15.8" y1="4.5" x2="14" y2="19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </g>
    </LordiconSvg>
  );
}

export function Filter(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pop">
        <path d="M4 5.2H20L13.8 12.4V18.2L10.2 19.8V12.4L4 5.2Z" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

export function Trash2(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-bottom li-anim-trash">
        <line x1="4.5" y1="6.8" x2="19.5" y2="6.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M9.4 6.8V4.6C9.4 4.1 9.8 3.7 10.3 3.7H13.7C14.2 3.7 14.6 4.1 14.6 4.6V6.8" stroke="currentColor" strokeWidth="1.9" />
      </g>
      <path d="M6.4 9.2H17.6L16.7 18.8C16.6 19.7 15.8 20.4 14.9 20.4H9.1C8.2 20.4 7.4 19.7 7.3 18.8L6.4 9.2Z" fill="currentColor" />
    </LordiconSvg>
  );
}

export function Save(props: StickerIconProps) {
  const maskId = `li-save-${useId().replace(/:/g, '')}`;
  return (
    <LordiconSvg {...props}>
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect x="8" y="4.5" width="7.2" height="4.5" rx="0.8" fill="black" />
          <rect x="7.5" y="13.5" width="9" height="5.5" rx="1" fill="black" />
        </mask>
      </defs>
      <g className="li-origin-center li-anim-pop">
        <path d="M5.5 4.2H16.4L19.8 7.6V18.5C19.8 19.4 19 20.2 18.1 20.2H5.5C4.6 20.2 3.8 19.4 3.8 18.5V5.9C3.8 5 4.6 4.2 5.5 4.2Z" fill="currentColor" mask={`url(#${maskId})`} />
      </g>
    </LordiconSvg>
  );
}

export function Eye(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-eye">
        <path d="M3 12C5.2 7.8 8.4 5.8 12 5.8C15.6 5.8 18.8 7.8 21 12C18.8 16.2 15.6 18.2 12 18.2C8.4 18.2 5.2 16.2 3 12Z" stroke="currentColor" strokeWidth="1.95" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

export function Edit2(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-bottom li-anim-pencil">
        <path d="M15.4 4.4L19.6 8.6L9.4 18.8L4.6 19.6L5.4 14.8L15.4 4.4Z" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

export function Edit3(props: StickerIconProps) {
  return <Edit2 {...props} />;
}

export function Image(props: StickerIconProps) {
  return (
    <LordiconSvg {...props}>
      <g className="li-origin-center li-anim-pop">
        <rect x="3.8" y="4.8" width="16.4" height="14.4" rx="2.6" stroke="currentColor" strokeWidth="1.95" />
        <circle cx="9" cy="9.4" r="1.6" fill="currentColor" />
        <path d="M5.2 17.4L9.8 12.6L13.2 15.8L15.6 13.4L18.8 17.4H5.2Z" fill="currentColor" />
      </g>
    </LordiconSvg>
  );
}

export function MessageSquare(props: StickerIconProps) {
  return <MessageCircle {...props} />;
}

export function FileCheck(props: StickerIconProps) {
  return <FileCheck2 {...props} />;
}

export function FileWarning(props: StickerIconProps) {
  return <AlertTriangle {...props} />;
}

export function HeartPulse(props: StickerIconProps) {
  return <Activity {...props} />;
}

// Re-export crisp utility / directional micro-icons from lucide-react
export const {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
  Loader2,
  LogOut,
  Menu,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  SlidersHorizontal,
  X,
  ZoomIn,
} = RawLucide;
