import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildEmailHtmlDocument,
  isSafeEmailImageDataUri,
  isSafeEmailInlineStyle,
} from './emailHtml'

function createMockElement(tagName, attrs = {}, namespaceURI = 'http://www.w3.org/1999/xhtml') {
  const attrMap = new Map(Object.entries(attrs))
  let removed = false
  return {
    localName: tagName.toLowerCase(),
    namespaceURI,
    get removed() { return removed },
    remove() { removed = true },
    get attributes() {
      return Array.from(attrMap.entries()).map(([name, value]) => ({ name, value }))
    },
    getAttribute(name) {
      return attrMap.has(name) ? attrMap.get(name) : null
    },
    setAttribute(name, value) {
      attrMap.set(name, String(value))
    },
    removeAttribute(name) {
      attrMap.delete(name)
    },
    serialize() {
      if (removed) return ''
      const attrsStr = Array.from(attrMap.entries())
        .map(([k, v]) => ` ${k}="${v}"`)
        .join('')
      return `<${this.localName}${attrsStr}></${this.localName}>`
    },
  }
}

describe('utils/emailHtml', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('validates safe raster data image URIs and rejects SVG/remote/control-char image sources', () => {
    expect(isSafeEmailImageDataUri('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(isSafeEmailImageDataUri('data:image/jpeg;base64,/9j/4AAQ')).toBe(true)
    expect(isSafeEmailImageDataUri('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isSafeEmailImageDataUri('https://tracker.example/pixel.png')).toBe(false)
    expect(isSafeEmailImageDataUri('data:image/png;base64,abc\r\ndef')).toBe(false)
    expect(isSafeEmailImageDataUri(null)).toBe(false)
  })

  it('allows benign inline email styles and rejects CSS tracking/redressing/script directives', () => {
    expect(isSafeEmailInlineStyle('color: #1f2937; font-weight: 600; margin: 8px 0')).toBe(true)
    expect(isSafeEmailInlineStyle('background: url(https://tracker.example/x.png)')).toBe(false)
    expect(isSafeEmailInlineStyle('@import "https://evil.example/a.css"')).toBe(false)
    expect(isSafeEmailInlineStyle('width: expression(alert(1))')).toBe(false)
    expect(isSafeEmailInlineStyle('position: fixed; inset: 0')).toBe(false)
    expect(isSafeEmailInlineStyle('color: red;\u0000')).toBe(false)
  })

  it('returns an empty-body CSP-hardened document safely in non-DOM SSR environments', () => {
    const doc = buildEmailHtmlDocument('<script>alert(1)</script><p>hi</p>')
    expect(doc).toContain("default-src 'none'")
    expect(doc).toContain("frame-src 'none'")
    expect(doc).toContain('<meta name="referrer" content="no-referrer">')
    expect(doc).toContain('<body></body>')
  })

  it('strips dangerous tags, event handlers, tracking pixels, unsafe styles, and non-HTTP/control-char links', () => {
    const nodes = [
      createMockElement('script'),
      createMockElement('style'),
      createMockElement('foreignobject', {}, 'http://www.w3.org/2000/svg'),
      createMockElement('use', { href: '#evil' }, 'http://www.w3.org/2000/svg'),
      createMockElement('a', { id: 'svg-link', href: 'https://arxiv.org/abs/2405.00123', 'xlink:href': 'https://evil.example' }, 'http://www.w3.org/2000/svg'),
      createMockElement('template'),
      createMockElement('form', { action: 'https://phish.example' }),
      createMockElement('input', { autofocus: 'true' }),
      createMockElement('a', { href: 'https://arxiv.org/abs/2405.00123', onclick: 'evil()', ping: 'https://track.example' }),
      createMockElement('a', { href: 'java\tscript:alert(1)' }),
      createMockElement('a', { href: 'https://user:pass@example.com/secret' }),
      createMockElement('a', { href: '/relative/path' }),
      createMockElement('img', { src: 'data:image/png;base64,iVBORw0KGgo=', onerror: 'evil()' }),
      createMockElement('img', { src: 'data:image/svg+xml;base64,PHN2Zz4=' }),
      createMockElement('img', { src: 'https://tracker.example/open.gif', srcset: 'https://tracker.example/2x.gif 2x' }),
      createMockElement('p', { style: 'color: #111; font-size: 14px', onmouseover: 'evil()' }),
      createMockElement('div', { style: 'background-image: url(https://tracker.example/bg.png)' }),
    ]

    vi.stubGlobal('document', {
      createElement: () => ({
        set innerHTML(_v) {},
        get innerHTML() {
          return nodes.map((n) => n.serialize()).join('')
        },
        content: {
          querySelectorAll(selector) {
            if (selector === '*') return nodes.filter((n) => !n.removed)
            const tags = new Set(selector.split(',').map((s) => s.trim().toLowerCase()))
            return nodes.filter((n) => tags.has(n.localName))
          },
        },
      }),
    })

    const doc = buildEmailHtmlDocument('mock')
    expect(doc).not.toContain('<script')
    expect(doc).not.toContain('<style></style>')
    expect(doc).not.toContain('<foreignobject')
    expect(doc).not.toContain('<use')
    expect(doc).toContain('<a id="svg-link"></a>')
    expect(doc).not.toContain('<template')
    expect(doc).not.toContain('<form')
    expect(doc).not.toContain('<input')
    expect(doc).not.toContain('onclick=')
    expect(doc).not.toContain('onerror=')
    expect(doc).not.toContain('onmouseover=')
    expect(doc).not.toContain('ping=')
    expect(doc).not.toContain('srcset=')
    expect(doc).not.toContain('javascript:')
    expect(doc).not.toContain('user:pass')
    expect(doc).not.toContain('/relative/path')
    expect(doc).not.toContain('tracker.example')
    expect(doc).not.toContain('image/svg+xml')
    expect(doc).toContain('href="https://arxiv.org/abs/2405.00123"')
    expect(doc).toContain('target="_blank"')
    expect(doc).toContain('rel="noopener noreferrer"')
    expect(doc).toContain('src="data:image/png;base64,iVBORw0KGgo="')
    expect(doc).toContain('style="color: #111; font-size: 14px"')
  })
})
