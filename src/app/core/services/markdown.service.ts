import { Injectable } from '@angular/core';
import { marked } from 'marked';
import hljs from 'highlight.js';

@Injectable({
  providedIn: 'root',
})
export class MarkdownService {
  constructor() {
    this.configureMarked();
  }

  private configureMarked(): void {
    marked.setOptions({
      gfm: true, // GitHub Flavored Markdown
      breaks: true, // Convert \n to <br>
    });

    // Configure renderer for code highlighting
    const renderer = new marked.Renderer();
    renderer.code = function ({ text, lang }: { text: string; lang?: string }) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          const highlighted = hljs.highlight(text, { language: lang }).value;
          return `<pre><code class="hljs language-${lang}">${highlighted}</code></pre>`;
        } catch (error) {
          console.error('Highlight error:', error);
        }
      }
      // Fallback to auto highlighting
      const highlighted = hljs.highlightAuto(text).value;
      return `<pre><code class="hljs">${highlighted}</code></pre>`;
    };

    marked.use({ renderer });
  }

  async parse(markdown: string): Promise<string> {
    if (!markdown || markdown.trim() === '') {
      return '<p class="empty-content">Mulai menulis catatan Anda...</p>';
    }

    try {
      const html = await marked.parse(markdown);
      return typeof html === 'string' ? html : '';
    } catch (error) {
      console.error('Markdown parsing error:', error);
      return '<p class="error">Error parsing markdown</p>';
    }
  }

  // Helper methods for markdown formatting
  wrapSelection(
    textarea: HTMLTextAreaElement,
    before: string,
    after: string = before
  ): void {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const replacement = before + selectedText + after;

    textarea.setRangeText(replacement, start, end, 'end');
    textarea.focus();

    // Trigger input event to update Angular binding
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  insertAtCursor(textarea: HTMLTextAreaElement, text: string): void {
    const start = textarea.selectionStart;
    textarea.setRangeText(text, start, start, 'end');
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  insertLinePrefix(textarea: HTMLTextAreaElement, prefix: string): void {
    const start = textarea.selectionStart;
    const lineStart = textarea.value.lastIndexOf('\n', start - 1) + 1;
    textarea.setRangeText(prefix, lineStart, lineStart, 'end');
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
