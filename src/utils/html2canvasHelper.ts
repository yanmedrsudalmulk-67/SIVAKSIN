import html2canvas, { Options } from 'html2canvas';

// Reuse canvas/ctx for resolving colors cleanly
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
    // fallback to canvas pixel test below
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
 * Converts modern CSS color functions (including nested parentheses like color-mix(in oklab, ...))
 * into standard rgb/rgba colors compatible with html2canvas.
 */
export const convertModernColors = (str: string, propHint = ''): string => {
  if (!str || typeof str !== 'string') return str;
  if (!/oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(str)) return str;

  const fnRegex = /(?:color-mix|oklch|oklab|lab|lch|color)\(/gi;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fnRegex.exec(str)) !== null) {
    const start = match.index;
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
      result += resolveSingleColor(expr, propHint);
      lastIndex = i;
      fnRegex.lastIndex = i;
    }
  }
  result += str.slice(lastIndex);
  return result;
};

/**
 * Sanitizes CSS text and element styles in a cloned document to convert any unsupported modern color functions
 * into standard rgb/rgba values and replace form inputs with text spans for crisp html2canvas rendering.
 */
export const sanitizeDocumentForCanvas = (
  clonedDoc: Document,
  clonedElement?: HTMLElement,
  optionsOnclone?: (doc: Document, element?: HTMLElement) => void
) => {
  // 1. Process <style> tags
  try {
    const styleEls = Array.from(clonedDoc.querySelectorAll('style'));
    styleEls.forEach((styleEl) => {
      if (styleEl.textContent && /oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(styleEl.textContent)) {
        styleEl.textContent = convertModernColors(styleEl.textContent);
      }
    });
  } catch (e) {
    console.warn('Error sanitizing style tags for canvas render:', e);
  }

  // 2. Process CSS rules in stylesheets
  try {
    const processRules = (rules: CSSRuleList | CSSRule[]) => {
      Array.from(rules).forEach((rule) => {
        if (rule instanceof CSSStyleRule && rule.style) {
          for (let i = 0; i < rule.style.length; i++) {
            const prop = rule.style[i];
            const val = rule.style.getPropertyValue(prop);
            if (val && /oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(val)) {
              try {
                rule.style.setProperty(prop, convertModernColors(val, prop));
              } catch {
                // ignore
              }
            }
          }
        } else if (rule instanceof CSSGroupingRule || (rule as any).cssRules) {
          processRules((rule as CSSGroupingRule).cssRules || (rule as any).rules);
        }
      });
    };

    Array.from(clonedDoc.styleSheets).forEach((sheet) => {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (rules) processRules(rules);
      } catch {
        // ignore CORS stylesheet error
      }
    });
  } catch {
    // ignore
  }

  // 3. Process computed color properties on cloned elements & sanitize inputs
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
            if (val && /oklch|oklab|lab\(|lch\(|color-mix|color\(/i.test(val)) {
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
