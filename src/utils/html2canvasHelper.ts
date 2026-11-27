import html2canvas, { Options } from 'html2canvas';

let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;

/**
 * Resolves a single CSS color expression (including oklch, oklab, color-mix, color())
 * into standard rgb/rgba/hex via Chromium CSS + 2D canvas without falling back to gray.
 */
const resolveSingleColor = (colorExpr: string, propHint = ''): string => {
  if (!colorExpr || typeof colorExpr !== 'string') return colorExpr;
  if (!/oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(colorExpr)) return colorExpr;

  try {
    if (typeof document !== 'undefined' && document.body) {
      const probe = document.createElement('span');
      probe.style.display = 'none';
      probe.style.color = colorExpr;
      document.body.appendChild(probe);
      const computed = window.getComputedStyle(probe).color;
      document.body.removeChild(probe);
      if (computed && !/oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(computed)) {
        return computed;
      }
    }
  } catch {
    // fallback to canvas pixel probe below
  }

  try {
    if (!sharedCanvas) {
      sharedCanvas = document.createElement('canvas');
      sharedCanvas.width = 1;
      sharedCanvas.height = 1;
      sharedCtx = sharedCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (sharedCtx) {
      sharedCtx.clearRect(0, 0, 1, 1);
      sharedCtx.fillStyle = colorExpr;
      sharedCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = sharedCtx.getImageData(0, 0, 1, 1).data;
      if (a === 0) return 'rgba(0, 0, 0, 0)';
      if (a === 255) return `rgb(${r}, ${g}, ${b})`;
      return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
    }
  } catch {
    // ignore
  }

  if (colorExpr.includes('0%') || colorExpr.includes(' 0 /') || colorExpr.includes(', 0)')) {
    return 'rgba(0, 0, 0, 0)';
  }
  if (/background/i.test(propHint)) return 'rgb(255, 255, 255)';
  return 'rgb(0, 0, 0)';
};

/**
 * Converts standalone modern CSS color functions into rgb/rgba without touching identifiers like `--color-` or `scrollbar-color`.
 */
export const convertModernColors = (str: string, propHint = ''): string => {
  if (!str || typeof str !== 'string') return str;
  if (!/oklch\(|oklab\(|lab\(|lch\(|color-mix\(|color\(/i.test(str)) return str;

  const fnRegex = /(^|[\s:,(])(color-mix|oklch|oklab|lab|lch|color)\(/gi;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fnRegex.exec(str)) !== null) {
    const prefix = match[1];
    const fnName = match[2];
    const start = match.index + prefix.length;
    let depth = 1;
    let i = fnRegex.lastIndex;
    while (i < str.length && depth > 0) {
      if (str[i] === '(') depth++;
      else if (str[i] === ')') depth--;
      i++;
    }
    if (depth === 0) {
      result += str.slice(lastIndex, start);
      const expr = str.slice(start, i);
      // Do not rewrite expressions that still contain unresolved var(...) inside raw CSS text
      if (/var\(/i.test(expr) && !propHint) {
        result += expr;
      } else {
        result += resolveSingleColor(expr, propHint || fnName);
      }
      lastIndex = i;
      fnRegex.lastIndex = i;
    }
  }
  result += str.slice(lastIndex);
  return result;
};

/**
 * Sanitizes computed element colors in the cloned document before html2canvas parses them.
 * Avoids mutating raw <style> stylesheet text so CSS rules (like flex, grid, w-20, @layer) never break in dev/AI Studio.
 */
export const sanitizeDocumentForCanvas = (
  clonedDoc: Document,
  clonedElement?: HTMLElement,
  optionsOnclone?: (doc: Document, element?: HTMLElement) => void
) => {
  // 1. Safely rewrite modern color values inside <style> tags ONLY at declaration level (never touching var(...) or selectors)
  try {
    const styleEls = Array.from(clonedDoc.querySelectorAll('style'));
    styleEls.forEach((styleEl) => {
      if (styleEl.textContent && /(?:oklch|oklab|lab|lch)\(/i.test(styleEl.textContent)) {
        styleEl.textContent = styleEl.textContent.replace(
          /(:[^;{}]*?)(?:oklch|oklab|lab|lch)\([^;{}]+\)/gi,
          (fullMatch) => {
            const colonIdx = fullMatch.indexOf(':');
            const propPart = fullMatch.slice(0, colonIdx + 1);
            const valPart = fullMatch.slice(colonIdx + 1);
            if (/var\(/i.test(valPart)) return fullMatch;
            return propPart + convertModernColors(valPart, propPart);
          }
        );
      }
    });
  } catch (e) {
    console.warn('Error sanitizing style tags for canvas render:', e);
  }

  // 2. Normalize computed color properties on all cloned elements inside target scope
  const colorProps = [
    'color',
    'background-color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'outline-color',
    'text-decoration-color',
    'fill',
    'stroke',
    'box-shadow',
    'text-shadow',
  ];

  try {
    const scopeRoot = clonedElement || clonedDoc.body;
    const allEls = scopeRoot ? [scopeRoot, ...Array.from(scopeRoot.querySelectorAll('*'))] : [];
    allEls.forEach((el) => {
      const htmlEl = el as HTMLElement;
      try {
        const computed = clonedDoc.defaultView?.getComputedStyle(htmlEl);
        if (computed) {
          colorProps.forEach((prop) => {
            const val = computed.getPropertyValue(prop);
            if (val && /(?:oklch|oklab|lab|lch|color-mix|color)\(/i.test(val)) {
              htmlEl.style.setProperty(prop, convertModernColors(val, prop), 'important');
            }
          });
        }
      } catch {
        // ignore
      }
    });
  } catch (e) {
    console.warn('Error sanitizing elements for canvas render:', e);
  }

  if (optionsOnclone) {
    optionsOnclone(clonedDoc, clonedElement);
  }
};

export const renderHtmlToCanvas = async (
  element: HTMLElement,
  options: Partial<Options> = {}
): Promise<HTMLCanvasElement> => {
  return html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: 1200,
    ...options,
    onclone: (clonedDoc, clonedElement) => {
      sanitizeDocumentForCanvas(clonedDoc, clonedElement, options.onclone);
    }
  });
};
