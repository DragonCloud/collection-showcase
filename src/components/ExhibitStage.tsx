import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ExhibitItem } from '../types';
import { asset, PLACEHOLDER_CARD, PLACEHOLDER_MEDAL } from '../lib/asset';
import Lightbox from './Lightbox';
import ModelStage, { type ModelKind } from './ModelStage';

type Tab = 'photos' | 'model';

/**
 * 內頁展位：「照片」與「3D 展位」兩個分頁並列在第一屏。
 * 3D 規則：有 model（且建置時確認檔案存在）→ 專屬模型；
 *          否則獎牌用通用獎牌占位、其他館區用可旋轉照片卡。
 */
export default function ExhibitStage({ item }: { item: ExhibitItem }) {
  const [tab, setTab] = useState<Tab>('photos');
  const [modelMounted, setModelMounted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const uid = useId();
  // Kai 作品依照片原始比例顯示（不裁切）；獎牌與其他館區維持方形展台
  const natural = item.section === 'kai';
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ photos: null, model: null });

  const kind: ModelKind = item.model ? 'custom' : item.section === 'medals' ? 'medal-placeholder' : 'card-placeholder';
  const src = item.model ? asset(item.model) : kind === 'medal-placeholder' ? PLACEHOLDER_MEDAL : PLACEHOLDER_CARD;

  const select = (t: Tab) => {
    setTab(t);
    if (t === 'model') setModelMounted(true);
  };
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (hasModelTab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const next: Tab = tab === 'photos' ? 'model' : 'photos';
      select(next);
      tabRefs.current[next]?.focus();
    }
  };

  // Kai 作品只有少數有 3D 模型；沒有 glb 就不顯示 3D 分頁
  const hasModelTab = item.section !== 'kai' || !!item.model;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'photos', label: `照片（${item.photos.length}）` },
    ...(hasModelTab ? [{ id: 'model' as Tab, label: item.model ? '3D 模型' : '3D 展位' }] : []),
  ];

  return (
    <div>
      <div role="tablist" aria-label="展示方式" hidden={tabs.length < 2} className="mb-3 flex gap-1 border-b border-line/60">
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            id={`${uid}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`${uid}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={onTabKey}
            className={`-mb-px border-b-2 px-4 py-2 text-sm transition-colors ${
              tab === t.id ? 'border-bronze text-paper' : 'border-transparent text-paper-mute hover:text-paper-dim'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id={`${uid}-panel-photos`} role="tabpanel" aria-labelledby={`${uid}-tab-photos`} hidden={tab !== 'photos'}>
        <button
          type="button"
          onClick={() => setLightbox(current)}
          className={`group relative block w-full overflow-hidden bg-ink-850 ring-1 ring-line/50 ${natural ? '' : 'aspect-square'}`}
          aria-label={`放大檢視：${item.name} 照片 ${current + 1}`}
        >
          <img
            key={item.photos[current]}
            src={asset(item.photos[current])}
            alt={`${item.name}，照片 ${current + 1}`}
            className={`animate-fade-in ${natural ? 'mx-auto block h-auto max-h-[80vh] w-auto max-w-full' : 'size-full object-contain'}`}
          />
          <span className="absolute bottom-3 right-3 rounded-full border border-line bg-ink-900/80 px-3 py-1 text-xs text-paper-dim opacity-80 transition group-hover:opacity-100">
            放大檢視
          </span>
        </button>
        {item.photos.length > 1 && (
          <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="照片縮圖">
            {item.photos.map((p, i) => (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`顯示照片 ${i + 1}`}
                  aria-current={i === current}
                  className={`block size-16 overflow-hidden bg-ink-850 ring-1 transition sm:size-20 ${
                    i === current ? 'ring-bronze' : 'ring-line/50 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={asset(p)} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {hasModelTab && (
      <div id={`${uid}-panel-model`} role="tabpanel" aria-labelledby={`${uid}-tab-model`} hidden={tab !== 'model'}>
        {modelMounted && (
          <ModelStage
            src={src}
            kind={kind}
            poster={item.modelPoster}
            cardPhoto={kind === 'card-placeholder' ? item.photos[0] : undefined}
            name={item.name}
          />
        )}
      </div>
      )}

      {lightbox !== null && (
        <Lightbox
          photos={item.photos}
          index={lightbox}
          name={item.name}
          onIndex={(i) => {
            setLightbox(i);
            setCurrent(i);
          }}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
