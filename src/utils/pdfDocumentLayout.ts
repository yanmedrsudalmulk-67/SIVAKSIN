export const F4_PAPER = {
  widthMm: 215,
  heightMm: 330,
  marginMm: 25, // 2.5 cm kiri, kanan, atas, bawah
  contentWidthMm: 165, // 215 - 2 * 25
  contentHeightMm: 280, // 330 - 2 * 25
  /** Exact pixel width of 165mm at 96 DPI so CSS 12pt renders as physical 12pt on F4 paper */
  captureWidthPx: 624,
} as const;

export interface Dimensions {
  width: number;
  height: number;
}

/**
 * Computes object-fit: contain dimensions while strictly preserving natural aspect ratio.
 * Prevents html2canvas from stretching/squishing logos.
 */
export function computeContainSize(
  naturalWidth: number,
  naturalHeight: number,
  maxWidth: number,
  maxHeight: number
): Dimensions {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return { width: maxWidth, height: maxHeight };
  }

  const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight);
  return {
    width: Math.round(naturalWidth * ratio * 100) / 100,
    height: Math.round(naturalHeight * ratio * 100) / 100,
  };
}

export interface F4Placement {
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Calculates exact placement of a captured document canvas inside F4 (215x330mm)
 * with guaranteed 25mm (2.5 cm) margins on all four sides and zero aspect-ratio distortion.
 */
export function computeF4Placement(
  canvasWidth: number,
  canvasHeight: number,
  marginMm: number = F4_PAPER.marginMm
): F4Placement {
  const contentMaxWidth = F4_PAPER.widthMm - marginMm * 2;
  const contentMaxHeight = F4_PAPER.heightMm - marginMm * 2;

  if (canvasWidth <= 0 || canvasHeight <= 0) {
    return {
      drawX: marginMm,
      drawY: marginMm,
      drawWidth: contentMaxWidth,
      drawHeight: contentMaxHeight,
    };
  }

  let drawWidth = contentMaxWidth;
  let drawHeight = (canvasHeight * drawWidth) / canvasWidth;

  if (drawHeight > contentMaxHeight) {
    const scaleDown = contentMaxHeight / drawHeight;
    drawHeight = contentMaxHeight;
    drawWidth = drawWidth * scaleDown;
  }

  const drawX = marginMm + (contentMaxWidth - drawWidth) / 2;
  const drawY = marginMm;

  return {
    drawX: Math.round(drawX * 1000) / 1000,
    drawY: Math.round(drawY * 1000) / 1000,
    drawWidth: Math.round(drawWidth * 1000) / 1000,
    drawHeight: Math.round(drawHeight * 1000) / 1000,
  };
}
