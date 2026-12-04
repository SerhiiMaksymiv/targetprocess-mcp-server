import { describe, it, expect } from 'vitest'
import { htmlToMarkdown } from '../src/html.js'

describe('htmlToMarkdown', () => {
  it('returns empty string for empty input', () => {
    expect(htmlToMarkdown('')).toBe('')
    expect(htmlToMarkdown(null)).toBe('')
    expect(htmlToMarkdown(undefined)).toBe('')
  })

  it('marks struck-through text with ~~ (s, strike, del, inline style)', () => {
    expect(htmlToMarkdown('<p>keep <s>old</s> text</p>')).toBe('keep ~~old~~ text')
    expect(htmlToMarkdown('<p><strike>old</strike></p>')).toBe('~~old~~')
    expect(htmlToMarkdown('<p><del>old</del></p>')).toBe('~~old~~')
    expect(htmlToMarkdown('<p><span style="text-decoration: line-through;">old</span></p>')).toBe('~~old~~')
  })

  it('keeps whitespace outside of markers', () => {
    expect(htmlToMarkdown('<p>a<s> old </s>b</p>')).toBe('a ~~old~~ b')
  })

  it('renders bold, italic and links', () => {
    expect(htmlToMarkdown('<p><strong>Bold</strong> and <em>it</em></p>')).toBe('**Bold** and _it_')
    expect(htmlToMarkdown('<a href="https://x.io">site</a>')).toBe('[site](https://x.io)')
  })

  it('separates blocks and keeps line breaks', () => {
    expect(htmlToMarkdown('<p>one</p><p>two<br>three</p>')).toBe('one\n\ntwo\nthree')
    expect(htmlToMarkdown('<div>Environment:</div><div>Required</div>')).toBe('Environment:\n\nRequired')
  })

  it('renders headings and lists', () => {
    const md = htmlToMarkdown('<h3>Steps</h3><ol><li>Click</li><li>See <s>error</s></li></ol><ul><li>a</li></ul>')
    expect(md).toBe('### Steps\n\n1. Click\n2. See ~~error~~\n\n- a')
  })

  it('renders nested lists with indentation', () => {
    const md = htmlToMarkdown('<ul><li>a<ul><li>b</li></ul></li></ul>')
    expect(md).toBe('- a\n  - b')
  })
})
