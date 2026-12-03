import Markdown from 'react-markdown';
import { asset } from '../lib/asset';

/**
 * 故事正文：Markdown → React 元件。
 * 安全性：react-markdown 不會執行 raw HTML（skipHtml 直接略過），連結經過預設的安全 URL 過濾，
 * 所以 Markdown 裡就算出現 <script> 也不會被灌進頁面。
 */
export default function Story({ body }: { body: string }) {
  if (!body.trim()) return null;
  return (
    <div className="story">
      <Markdown
        skipHtml
        components={{
          a: ({ href, children }) => {
            const external = !!href && /^https?:\/\//.test(href);
            return (
              <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                {children}
              </a>
            );
          },
          img: ({ src, alt }) =>
            typeof src === 'string' ? <img src={asset(src)} alt={alt ?? ''} loading="lazy" decoding="async" /> : null,
          h1: ({ children }) => <h2>{children}</h2>,
        }}
      >
        {body}
      </Markdown>
    </div>
  );
}
