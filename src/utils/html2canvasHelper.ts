import html2canvas, { Options } from 'html2canvas';

let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;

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
    // fallback below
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

export const sanitizeDocumentForCanvas = (
  clonedDoc: Document,
  clonedElement?: HTMLElement,
  optionsOnclone?: (doc: Document, element?: HTMLElement) => void
) => {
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

const EXACT_STYLE_PROPS = [
  'box-sizing',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-items',
  'align-self',
  'justify-content',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'grid-column-start',
  'grid-column-end',
  'grid-row-start',
  'grid-row-end',
  'border-collapse',
  'border-spacing',
  'table-layout',
  'vertical-align',
  'border-top-width',
  'border-top-style',
  'border-top-color',
  'border-right-width',
  'border-right-style',
  'border-right-color',
  'border-bottom-width',
  'border-bottom-style',
  'border-bottom-color',
  'border-left-width',
  'border-left-style',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'background-color',
  'color',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-transform',
  'text-decoration-line',
  'text-decoration-style',
  'text-decoration-color',
  'white-space',
  'word-break',
  'overflow-wrap',
  'object-fit',
  'object-position',
];

async function imageToDataUrl(imgEl: HTMLImageElement): Promise<string> {
  const src = imgEl.currentSrc || imgEl.src;
  if (!src || src.startsWith('data:')) return src;

  try {
    const resp = await fetch(src, { credentials: 'same-origin' });
    if (resp.ok) {
      const blob = await resp.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || src));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
  } catch {
    // fallback to canvas draw below
  }

  try {
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      const c = document.createElement('canvas');
      c.width = imgEl.naturalWidth;
      c.height = imgEl.naturalHeight;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(imgEl, 0, 0);
        return c.toDataURL('image/png');
      }
    }
  } catch {
    // ignore
  }
  return src;
}

/**
 * Renders an on-screen DOM element with 100% pixel-exact browser layout fidelity
 * using the browser's own native SVG <foreignObject> rasterizer (preserving exact dotted lines,
 * table cell vertical centering, kerning, and word-wrapping), falling back to html2canvas if needed.
 */
export async function renderElementExactCanvas(
  element: HTMLElement,
  opts: { scale?: number; width?: number; minHeight?: number } = {}
): Promise<HTMLCanvasElement> {
  const scale = opts.scale ?? 3;
  const rect = element.getBoundingClientRect();
  const width = Math.round(opts.width || rect.width || 813);
  const height = Math.max(opts.minHeight || 0, Math.ceil(element.scrollHeight), Math.round(rect.height));

  try {
    const clone = element.cloneNode(true) as HTMLElement;
    const origAll = [element, ...Array.from(element.querySelectorAll('*'))];
    const cloneAll = [clone, ...Array.from(clone.querySelectorAll('*'))];

    const imgPromises: Promise<void>[] = [];

    for (let i = 0; i < origAll.length; i++) {
      const origNode = origAll[i];
      const cloneNode = cloneAll[i];
      if (!origNode || !cloneNode) continue;

      if (origNode instanceof SVGElement) {
        if (origNode.tagName.toLowerCase() === 'svg') {
          const cs = window.getComputedStyle(origNode);
          (cloneNode as SVGElement).setAttribute('width', cs.width);
          (cloneNode as SVGElement).setAttribute('height', cs.height);
          (cloneNode as SVGElement).style.width = cs.width;
          (cloneNode as SVGElement).style.height = cs.height;
          (cloneNode as SVGElement).style.display = cs.display;
          (cloneNode as SVGElement).style.flexShrink = cs.flexShrink;
        }
        continue;
      }

      if (origNode instanceof HTMLElement && cloneNode instanceof HTMLElement) {
        const cs = window.getComputedStyle(origNode);
        const tag = origNode.tagName.toLowerCase();
        const isMediaOrFixedEmpty =
          tag === 'img' ||
          tag === 'hr' ||
          (origNode.children.length === 0 && (origNode.textContent || '').trim() === '');

        let styleText = '';
        for (const prop of EXACT_STYLE_PROPS) {
          // Avoid locking fixed pixel width/height on text-bearing elements so inline/wrapped text never clips or splits across borders
          if (!isMediaOrFixedEmpty && (prop === 'width' || prop === 'height')) {
            // Keep explicit width only on table columns (th/td/col) or flex-shrink-0 fixed width columns (e.g. w-7, w-64)
            const hasExplicitWidthClass = /\bw-(\d+|full|\[\d+)/.test(origNode.className || '');
            if (prop === 'height' || (prop === 'width' && tag !== 'th' && tag !== 'td' && tag !== 'table' && !hasExplicitWidthClass)) {
              continue;
            }
          }
          const val = cs.getPropertyValue(prop);
          if (val) {
            styleText += `${prop}:${val};`;
          }
        }
        styleText += 'font-family:Arial,Helvetica,sans-serif;';
        cloneNode.setAttribute('style', styleText);
        cloneNode.removeAttribute('class');
      }

      if (origNode instanceof HTMLImageElement && cloneNode instanceof HTMLImageElement) {
        imgPromises.push(
          imageToDataUrl(origNode).then((dataUrl) => {
            cloneNode.setAttribute('src', dataUrl);
            cloneNode.removeAttribute('srcset');
          })
        );
      }
    }

    await Promise.all(imgPromises);

    // Replace <input> elements in clone with crisp text spans
    const origInputs = Array.from(element.querySelectorAll('input'));
    const cloneInputs = Array.from(clone.querySelectorAll('input'));
    for (let i = 0; i < cloneInputs.length; i++) {
      const inp = cloneInputs[i];
      const origInp = origInputs[i];
      const span = document.createElement('span');
      span.setAttribute('style', inp.getAttribute('style') || '');
      span.style.display = 'inline-block';
      span.textContent = origInp?.value || '';
      inp.replaceWith(span);
    }

    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    clone.style.margin = '0px';
    clone.style.width = `${width}px`;
    clone.style.maxWidth = `${width}px`;
    clone.style.minHeight = `${height}px`;
    clone.style.height = `${height}px`;
    clone.style.backgroundColor = '#ffffff';
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';

    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('xmlns', svgNs);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const foreignObject = document.createElementNS(svgNs, 'foreignObject');
    foreignObject.setAttribute('x', '0');
    foreignObject.setAttribute('y', '0');
    foreignObject.setAttribute('width', String(width));
    foreignObject.setAttribute('height', String(height));
    foreignObject.appendChild(clone);
    svg.appendChild(foreignObject);

    const serialized = new XMLSerializer().serializeToString(svg);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

    const renderedImg = new Image();
    renderedImg.decoding = 'sync';
    await new Promise<void>((resolve, reject) => {
      renderedImg.onload = () => resolve();
      renderedImg.onerror = (err) => reject(err);
      renderedImg.src = svgDataUrl;
    });

    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.round(width * scale);
    outCanvas.height = Math.round(height * scale);
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('2D context unavailable');

    outCtx.fillStyle = '#ffffff';
    outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    outCtx.scale(scale, scale);
    outCtx.drawImage(renderedImg, 0, 0, width, height);

    // Verify canvas is untainted
    outCanvas.toDataURL('image/png', 0.1);
    return outCanvas;
  } catch (err) {
    console.warn('SVG foreignObject exact render fallback to html2canvas:', err);
    return renderHtmlToCanvas(element, {
      scale,
      width,
      windowWidth: 1200,
      backgroundColor: '#ffffff',
    });
  }
}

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
