/**
 * Build an isolated document for untrusted email HTML.
 *
 * The iframe must disable scripts and same-origin access. The restrictive CSP
 * prevents remote images/styles/scripts from loading by default, avoiding
 * both script execution and common remote tracking pixels.
 */
const EMAIL_CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  'img-src data:',
  "style-src 'unsafe-inline'",
  'font-src data:',
  "connect-src 'none'",
  'media-src data:',
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const SAFE_RASTER_DATA_IMG_RE = /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp);base64,[A-Za-z0-9+/=\s]+$/i;
const DANGEROUS_STYLE_RE = /(?:url\s*\(|@import|expression\s*\(|behavior\s*:|-moz-binding|javascript\s*:|vbscript\s*:|position\s*:\s*fixed)/i;
const STRIPPED_EMAIL_TAGS = [
  'script', 'style', 'noscript', 'meta', 'base', 'link',
  'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'portal',
  'form', 'input', 'button', 'textarea', 'select', 'option', 'optgroup', 'fieldset', 'dialog',
  'foreignobject', 'animate', 'animatetransform', 'animatemotion', 'set', 'use', 'feimage', 'svg image',
  'math', 'template', 'canvas', 'audio', 'video', 'source', 'track'
].join(', ');
const STRIPPED_EMAIL_ATTRS = new Set([
  'href', 'xlink:href', 'target', 'rel', 'ping', 'attributionsrc', 'download', 'srcdoc',
  'src', 'srcset', 'poster', 'background', 'action', 'formaction', 'cite', 'data',
  'codebase', 'longdesc', 'autofocus'
]);

export function isSafeEmailImageDataUri(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  if (CONTROL_CHAR_RE.test(raw)) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return SAFE_RASTER_DATA_IMG_RE.test(trimmed);
}

export function isSafeEmailInlineStyle(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  if (CONTROL_CHAR_RE.test(raw)) return false;
  return !DANGEROUS_STYLE_RE.test(raw);
}

function prepareEmailBody(untrustedHtml: string): string {
  // Template contents are inert: do not insert this untrusted tree into the app.
  if (typeof document === 'undefined') return '';
  const template = document.createElement('template');
  template.innerHTML = typeof untrustedHtml === 'string' ? untrustedHtml : '';

  template.content.querySelectorAll(STRIPPED_EMAIL_TAGS).forEach(node => node.remove());
  template.content.querySelectorAll('*').forEach(element => {
    const isXhtml = element.namespaceURI === 'http://www.w3.org/1999/xhtml';
    const isHtmlLink = isXhtml && (element.localName === 'a' || element.localName === 'area');
    const isHtmlImage = isXhtml && element.localName === 'img';
    const rawHref = isHtmlLink ? element.getAttribute('href') : null;
    const rawImgSrc = isHtmlImage ? element.getAttribute('src') : null;

    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      if (name.startsWith('on') || STRIPPED_EMAIL_ATTRS.has(name)) {
        element.removeAttribute(attribute.name);
      } else if (name === 'style' && !isSafeEmailInlineStyle(attribute.value)) {
        element.removeAttribute(attribute.name);
      }
    }

    if (isHtmlImage && rawImgSrc && isSafeEmailImageDataUri(rawImgSrc)) {
      element.setAttribute('src', rawImgSrc.trim());
    }

    if (!rawHref || CONTROL_CHAR_RE.test(rawHref)) return;
    try {
      // Relative and non-web links cannot acquire the application's origin.
      const url = new URL(rawHref.trim());
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
      element.setAttribute('href', url.href);
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    } catch {
      // An invalid or relative URL remains inactive.
    }
  });
  return template.innerHTML;
}

export function buildEmailHtmlDocument(untrustedHtml: string): string {
  const body = prepareEmailBody(untrustedHtml);
  return `<!doctype html>
<html lang="und">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${EMAIL_CONTENT_SECURITY_POLICY}">
  <meta name="referrer" content="no-referrer">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    html { color-scheme: light; }
    body { margin: 12px; color: #1f2937; background: #fff; font: 14px/1.65 system-ui, sans-serif; overflow-wrap: anywhere; }
    img { max-width: 100%; height: auto; }
    table { max-width: 100%; border-collapse: collapse; }
    pre, code { white-space: pre-wrap; overflow-wrap: anywhere; }
    a { color: #1d4ed8; }
  </style>
</head>
<body>${body}</body>
</html>`;
}
