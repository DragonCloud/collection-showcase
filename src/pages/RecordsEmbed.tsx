import { useCallback, useEffect, useRef, useState } from 'react';

// /records：展示櫃導覽（Layout）在上，下方以 iframe 原樣嵌入 records.html。
// 同源，因此可讀 contentDocument，讓 iframe 高度等於內容高度，由外層頁面捲動（避免雙捲軸）。
const SRC = `${import.meta.env.BASE_URL}records/records.html`;

export default function RecordsEmbed() {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(1200);
  const cleanup = useRef<(() => void) | undefined>(undefined);

  const measure = useCallback(() => {
    const doc = ref.current?.contentDocument;
    if (!doc?.documentElement) return;
    const h = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0);
    if (h > 0) setHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
  }, []);

  const onLoad = useCallback(() => {
    cleanup.current?.();
    const doc = ref.current?.contentDocument;
    if (!doc) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(doc.documentElement);
    if (doc.body) ro.observe(doc.body);
    const t = window.setTimeout(measure, 500); // 等圖表／字型排版完成
    cleanup.current = () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      cleanup.current?.();
    };
  }, [measure]);

  return (
    <iframe
      ref={ref}
      src={SRC}
      title="Eason 運動軌跡"
      onLoad={onLoad}
      scrolling="no"
      style={{ display: 'block', width: '100%', height, border: 0, background: '#fff' }}
    />
  );
}
