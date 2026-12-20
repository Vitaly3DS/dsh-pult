import { describe, expect, it } from 'vitest'
import {
  buildSafePreviewDocument,
  isAllowedSafePreviewNavigation,
  safePreviewAllowsScripts,
  safePreviewCsp,
} from '../src/services/safe-html-preview'
import { classifyWorkspaceFile } from '../src/services/workspace-file-preview'

describe('isolated HTML/SVG preview document', () => {
  it('classifies HTML and SVG as isolated web previews, not executable text or unsupported files', () => {
    expect(classifyWorkspaceFile('design/mockup.html')).toBe('html')
    expect(classifyWorkspaceFile('design/INDEX.HTM')).toBe('html')
    expect(classifyWorkspaceFile('assets/logo.svg')).toBe('svg')
    expect(classifyWorkspaceFile('src/main.ts')).toBe('text')
    expect(classifyWorkspaceFile('docs/report.pdf')).toBe('pdf')
  })

  it('defaults to scripts disabled, opaque-origin sandbox and no network for HTML and SVG', () => {
    for (const format of ['html', 'svg'] as const) {
      const csp = safePreviewCsp({ format })
      expect(csp).toContain("default-src 'none'")
      expect(csp).toContain("script-src 'none'")
      expect(csp).toContain("connect-src 'none'")
      expect(csp).toContain("object-src 'none'")
      expect(csp).toContain("base-uri 'none'")
      expect(csp).toContain("form-action 'none'")
      expect(csp).toContain('style-src \'unsafe-inline\'')
      expect(csp).toContain('img-src data: blob:')
      expect(csp).toMatch(/; sandbox$/)
      expect(csp).not.toContain('allow-same-origin')
      expect(csp).not.toContain('unsafe-eval')
      expect(safePreviewAllowsScripts({ format })).toBe(false)
    }
  })

  it('allows only opt-in inline scripts for HTML inside a still-opaque sandbox', () => {
    const html = safePreviewCsp({ format: 'html', allowInlineScripts: true })
    expect(html).toContain("script-src 'unsafe-inline'")
    expect(html).toContain('sandbox allow-scripts')
    expect(html).not.toContain('allow-same-origin')
    expect(html).not.toContain('unsafe-eval')
    expect(html).toContain("connect-src 'none'")
    expect(safePreviewAllowsScripts({ format: 'html', allowInlineScripts: true })).toBe(true)
    // SVG scripts stay disabled even if the caller asks for interactive mode.
    const svg = safePreviewCsp({ format: 'svg', allowInlineScripts: true })
    expect(svg).toContain("script-src 'none'")
    expect(svg).toMatch(/; sandbox$/)
  })

  it('puts the CSP before any source markup and preserves the source as an untrusted body', () => {
    const source = '<!doctype html><html><head><title>x</title></head><body><script>fetch("https://evil.example")</script><h1>Max</h1></body></html>'
    const doc = buildSafePreviewDocument(source, { format: 'html' })
    const cspAt = doc.indexOf('http-equiv="Content-Security-Policy"')
    const firstSourceTag = doc.indexOf('<title>')
    expect(doc.startsWith('<!doctype html><html><head><meta charset="utf-8">')).toBe(true)
    expect(cspAt).toBeGreaterThan(0)
    expect(cspAt).toBeLessThan(firstSourceTag)
    expect(doc).toContain(source)
    expect(doc.endsWith('</html>')).toBe(true)
  })

  it('accepts fragments and SVG roots, scaling standalone SVG responsively', () => {
    const html = buildSafePreviewDocument('<div class="card">Hello</div>', { format: 'html' })
    expect(html).toContain('<meta http-equiv="Content-Security-Policy"')
    expect(html).toContain('<div class="card">Hello</div>')
    const svg = buildSafePreviewDocument('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>', { format: 'svg' })
    expect(svg).toContain('svg{display:block;max-width:100%;height:auto;margin:0 auto}')
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"')
  })

  it('permits only the local inert document for WebView navigation', () => {
    for (const allowed of ['about:blank', 'about:blank#section', 'about:srcdoc', 'about:srcdoc#x']) {
      expect(isAllowedSafePreviewNavigation(allowed)).toBe(true)
    }
    for (const blocked of [
      'https://evil.example/', 'http://127.0.0.1:8080/', 'file:///etc/passwd', 'content://x/y',
      'javascript:alert(1)', 'data:text/html,<script>1</script>', 'intent://x', 'about:blank.evil.example',
      'blob:https://evil.example/x',
    ]) {
      expect(isAllowedSafePreviewNavigation(blocked)).toBe(false)
    }
  })
})
