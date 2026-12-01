export type LordiconMotionPreset =
  | 'pin-wiggle'
  | 'plane-takeoff'
  | 'plane-land'
  | 'home-pop'
  | 'help-wobble'
  | 'globe-wave'
  | 'suitcase-roll'
  | 'briefcase-swing'
  | 'calendar-flip'
  | 'info-spin'
  | 'card-swipe'
  | 'ticket-tilt'
  | 'syringe-push'
  | 'stetho-pulse'
  | 'shield-pop'
  | 'bell-ring'
  | 'gear-spin'
  | 'clock-hand'
  | 'cloud-arrow'
  | 'search-scan'
  | 'sparkle-twinkle'
  | 'user-nod'
  | 'phone-ring'
  | 'trash-lid'
  | 'pencil-write'
  | 'eye-blink'
  | 'qr-scan'
  | 'lock-click'
  | 'gentle-pop';

export interface LordiconMotionSpec {
  className: string;
  keyframe: string;
  durationSec: number;
}

export const LORDICON_MOTION_MAP: Record<LordiconMotionPreset, LordiconMotionSpec> = {
  'pin-wiggle': { className: 'li-anim-pin', keyframe: 'liPinWiggle', durationSec: 3.4 },
  'plane-takeoff': { className: 'li-anim-plane-takeoff', keyframe: 'liPlaneTakeoff', durationSec: 3.8 },
  'plane-land': { className: 'li-anim-plane-land', keyframe: 'liPlaneLand', durationSec: 3.8 },
  'home-pop': { className: 'li-anim-home', keyframe: 'liHomePop', durationSec: 3.6 },
  'help-wobble': { className: 'li-anim-help', keyframe: 'liHelpWobble', durationSec: 3.5 },
  'globe-wave': { className: 'li-anim-globe', keyframe: 'liGlobeWave', durationSec: 3.8 },
  'suitcase-roll': { className: 'li-anim-suitcase', keyframe: 'liSuitcaseRoll', durationSec: 3.6 },
  'briefcase-swing': { className: 'li-anim-briefcase', keyframe: 'liBriefcaseSwing', durationSec: 3.4 },
  'calendar-flip': { className: 'li-anim-calendar', keyframe: 'liCalendarFlip', durationSec: 3.6 },
  'info-spin': { className: 'li-anim-info', keyframe: 'liInfoSpin', durationSec: 3.8 },
  'card-swipe': { className: 'li-anim-card', keyframe: 'liCardSwipe', durationSec: 3.5 },
  'ticket-tilt': { className: 'li-anim-ticket', keyframe: 'liTicketTilt', durationSec: 3.5 },
  'syringe-push': { className: 'li-anim-syringe', keyframe: 'liSyringePush', durationSec: 3.6 },
  'stetho-pulse': { className: 'li-anim-stetho', keyframe: 'liStethoPulse', durationSec: 3.4 },
  'shield-pop': { className: 'li-anim-shield', keyframe: 'liShieldPop', durationSec: 3.6 },
  'bell-ring': { className: 'li-anim-bell', keyframe: 'liBellRing', durationSec: 3.4 },
  'gear-spin': { className: 'li-anim-gear', keyframe: 'liGearSpin', durationSec: 4.2 },
  'clock-hand': { className: 'li-anim-clock', keyframe: 'liClockHand', durationSec: 4.0 },
  'cloud-arrow': { className: 'li-anim-cloud-arrow', keyframe: 'liCloudArrow', durationSec: 3.2 },
  'search-scan': { className: 'li-anim-search', keyframe: 'liSearchScan', durationSec: 3.6 },
  'sparkle-twinkle': { className: 'li-anim-sparkle', keyframe: 'liSparkleTwinkle', durationSec: 3.2 },
  'user-nod': { className: 'li-anim-user', keyframe: 'liUserNod', durationSec: 3.6 },
  'phone-ring': { className: 'li-anim-phone', keyframe: 'liPhoneRing', durationSec: 3.4 },
  'trash-lid': { className: 'li-anim-trash', keyframe: 'liTrashLid', durationSec: 3.6 },
  'pencil-write': { className: 'li-anim-pencil', keyframe: 'liPencilWrite', durationSec: 3.4 },
  'eye-blink': { className: 'li-anim-eye', keyframe: 'liEyeBlink', durationSec: 4.0 },
  'qr-scan': { className: 'li-anim-qr', keyframe: 'liQrScan', durationSec: 3.2 },
  'lock-click': { className: 'li-anim-lock', keyframe: 'liLockClick', durationSec: 3.8 },
  'gentle-pop': { className: 'li-anim-pop', keyframe: 'liGentlePop', durationSec: 3.6 },
};

/**
 * Normalizes icon pixel size cleanly while maintaining crisp alignment at every UI scale.
 */
export function resolveLordiconSize(size: number | string | undefined, fallback = 20): number {
  if (typeof size === 'number' && Number.isFinite(size) && size > 0) {
    return Math.round(size);
  }
  if (typeof size === 'string') {
    const parsed = parseFloat(size);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
  }
  return fallback;
}

/**
 * Returns the CSS motion class for a given Lordicon preset.
 */
export function getLordiconMotionClass(preset: LordiconMotionPreset): string {
  return LORDICON_MOTION_MAP[preset].className;
}
