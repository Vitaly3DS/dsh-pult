/**
 * Isolated preview document for workspace HTML/SVG files.
 *
 * The file markup is untrusted (it may be model-generated or downloaded). It is
 * rendered by react-native-webview in a dedicated, disposable WebView with:
 * - an opaque-origin CSP sandbox (no same-origin access to anything);
 * - a strict CSP that forbids every network fetch, external stylesheet/font,
 *   form submission, frames with remote URLs and base-uri rewriting;
 * - inline scripts only when the user explicitly enables interactive mode, and
 *   even then only inline scripts inside the opaque-origin sandbox (no eval,
 *   no network, no storage, no React Native bridge handler is registered).
 * The viewer also disables file/content access, DOM storage, cookies and cache,
 * and rejects every main-frame navigation except the local about:blank document.
 */

export type SafePreviewFormat = 'html' | 'svg'

export interface SafePreviewOptions {
  format: SafePreviewFormat
  /** Only honoured for HTML; SVG is always rendered without scripts. */
  allowInlineScripts?: boolean
}

export function safePreviewAllowsScripts(options: SafePreviewOptions): boolean {
  return options.format === 'html' && options.allowInlineScripts === true
}

export function safePreviewCsp(options: SafePreviewOptions): string {
  const scripts = safePreviewAllowsScripts(options)
  return [
    "default-src 'none'",
    scripts ? "script-src 'unsafe-inline'" : "script-src 'none'",
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'font-src data:',
    'media-src data: blob:',
    "connect-src 'none'",
    'frame-src about: data: blob:',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    // Opaque origin + no same-origin access, no forms/popups/top navigation.
    scripts ? 'sandbox allow-scripts' : 'sandbox',
  ].join('; ')
}

/**
 * Wrap the untrusted markup in a document whose own <head> comes first, so the
 * CSP meta is always parsed before any attacker-controlled tag. The HTML parser
 * merges a full source document (<!doctype>, <html>, <head>, <body>) into this
 * shell; plain fragments and bare <svg> roots are accepted as well.
 */
export function buildSafePreviewDocument(source: string, options: SafePreviewOptions): string {
  const csp = safePreviewCsp(options)
  const baseStyle = options.format === 'svg'
    ? 'html,body{margin:0;padding:0;background:#fff}svg{display:block;max-width:100%;height:auto;margin:0 auto}'
    : 'html{background:#fff}'
  return '<!doctype html><html><head>'
    + '<meta charset="utf-8">'
    + `<meta http-equiv="Content-Security-Policy" content="${csp}">`
    + '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
    + '<meta name="color-scheme" content="light">'
    + `<style>${baseStyle}</style>`
    + '</head>'
    + source
    + '\n</html>'
}

/** The preview may only stay on its local inert document; links never navigate the WebView. */
export function isAllowedSafePreviewNavigation(url: string): boolean {
  return url === 'about:blank' || url.startsWith('about:blank#') || url === 'about:srcdoc' || url.startsWith('about:srcdoc#')
}
