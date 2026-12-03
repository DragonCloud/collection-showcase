import { useEffect, useRef, useState } from 'react';
import { asset } from '../lib/asset';

export type ModelKind = 'custom' | 'medal-placeholder' | 'card-placeholder';

interface Props {
  /** 已含 base 的 .glb 網址 */
  src: string;
  kind: ModelKind;
  /** 站內路徑：載入前與失敗時顯示的封面 */
  poster: string;
  /** 照片卡占位：要貼到卡片正面的照片（站內路徑） */
  cardPhoto?: string;
  name: string;
}

// model-viewer 場景圖的最小型別（只用到這裡需要的部分）
interface MVMaterial {
  name: string;
  pbrMetallicRoughness: { baseColorTexture: { setTexture(t: unknown): void } };
}
interface MVElement extends HTMLElement {
  model?: { materials: MVMaterial[] };
  createTexture(uri: string): Promise<unknown>;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 3D 展位：使用 <model-viewer>。
 * - kind = custom：front matter 有 model 且檔案存在 → 載入專屬 .glb。
 * - kind = medal-placeholder：館內通用獎牌占位。
 * - kind = card-placeholder：可旋轉照片卡，載入後把該件照片貼到卡片正面。
 * 載入失敗（或瀏覽器不支援 WebGL）時退回封面照片，不會破版。
 */
export default function ModelStage({ src, kind, poster, cardPhoto, name }: Props) {
  const ref = useRef<MVElement>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [rotating, setRotating] = useState(() => !reducedMotion());
  const [scale, setScale] = useState<string | undefined>(undefined);

  // model-viewer 連同 three.js 約 1 MB，只在打開 3D 展位時才動態載入
  useEffect(() => {
    let alive = true;
    import('@google/model-viewer').catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // 照片卡：依照片長寬比調整卡片比例
  useEffect(() => {
    if (kind !== 'card-placeholder' || !cardPhoto) return;
    const img = new Image();
    img.onload = () => {
      const r = img.naturalWidth / img.naturalHeight || 1;
      setScale(r >= 1 ? `${r} 1 1` : `1 ${1 / r} 1`);
    };
    img.src = asset(cardPhoto);
  }, [kind, cardPhoto]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onError = () => setFailed(true);
    const onLoad = async () => {
      setLoaded(true);
      if (kind !== 'card-placeholder' || !cardPhoto) return;
      try {
        const mat = el.model?.materials.find((m) => m.name === 'photo');
        if (!mat) return;
        const tex = await el.createTexture(asset(cardPhoto));
        mat.pbrMetallicRoughness.baseColorTexture.setTexture(tex);
      } catch {
        /* 貼圖失敗就維持白卡，不影響頁面 */
      }
    };
    el.addEventListener('error', onError);
    el.addEventListener('load', onLoad);
    return () => {
      el.removeEventListener('error', onError);
      el.removeEventListener('load', onLoad);
    };
  }, [kind, cardPhoto, failed]);

  const caption =
    kind === 'custom'
      ? '3D 模型：拖曳可旋轉，雙指或滾輪可縮放。'
      : kind === 'medal-placeholder'
        ? '3D 展位（示範占位：館內通用獎牌模型）。這件的專屬 3D 模型將於之後上傳；拖曳可旋轉。'
        : '3D 展位（示範占位：可旋轉的照片卡）。專屬 3D 模型將於之後上傳；拖曳可旋轉。';

  return (
    <figure className="m-0">
      <div className="relative aspect-square overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#2b2620_0%,#13110f_70%)] ring-1 ring-line/50">
        {failed ? (
          <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
            <img src={asset(poster)} alt={`${name}（封面照片）`} className="max-h-[80%] max-w-full object-contain" />
            <p className="text-xs text-paper-mute">3D 模型暫時無法載入，先以照片展示。</p>
          </div>
        ) : (
          <>
            <model-viewer
              ref={ref}
              key={src}
              src={src}
              poster={asset(poster)}
              alt={`${name} 的 3D 展示${kind === 'custom' ? '' : '（示範占位模型）'}`}
              camera-controls
              auto-rotate={rotating}
              auto-rotate-delay="0"
              rotation-per-second="18deg"
              interaction-prompt="none"
              touch-action="pan-y"
              shadow-intensity="0.6"
              shadow-softness="1"
              exposure={kind === 'medal-placeholder' ? '1.15' : '1'}
              environment-image="neutral"
              tone-mapping="neutral"
              camera-orbit={kind === 'medal-placeholder' ? '-20deg 80deg 115%' : '-15deg 85deg auto'}
              scale={scale}
              style={{ width: '100%', height: '100%' }}
            />
            {!loaded && (
              <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-paper-mute">
                3D 模型載入中…
              </p>
            )}
            <button
              type="button"
              onClick={() => setRotating((r) => !r)}
              aria-pressed={!rotating}
              className="absolute bottom-3 right-3 rounded-full border border-line bg-ink-900/80 px-3 py-1 text-xs text-paper-dim hover:border-bronze hover:text-paper"
            >
              {rotating ? '暫停旋轉' : '自動旋轉'}
            </button>
          </>
        )}
      </div>
      <figcaption className="mt-3 text-xs leading-relaxed text-paper-mute">{caption}</figcaption>
    </figure>
  );
}
