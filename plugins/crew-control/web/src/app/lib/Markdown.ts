import { createElement as h, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const copy = (t: string) => { void navigator.clipboard?.writeText(t); };

/** Markdown aman [SEC 6.4]: HTML mentah dibuang, tautan jadi teks + Salin (tidak bisa diklik), gambar jadi teks alt. */
export function Markdown({ text }: { text: string }): ReactNode {
  return h(ReactMarkdown, {
    remarkPlugins: [remarkGfm],
    skipHtml: true,
    components: {
      a: ({ href, children }) => h('span', null, children, ' ', h('code', { translate: 'no' }, href ?? ''), ' ',
        h('button', { type: 'button', className: 'btn btn--sm', onClick: () => copy(href ?? '') }, 'Salin')),
      img: ({ alt }) => h('span', null, alt ?? ''),
    },
  }, text);
}
