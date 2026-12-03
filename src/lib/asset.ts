// 站內資源路徑：front matter 寫 /media/...（不含 base），這裡補上 /collection-showcase/。
// 這樣本地開發與 GitHub Pages 部署後的路徑都正確。
const BASE = import.meta.env.BASE_URL; // 例如 '/collection-showcase/'

export function asset(p: string): string {
  if (/^(https?:)?\/\//.test(p) || p.startsWith('data:')) return p;
  return BASE + p.replace(/^\/+/, '');
}

/** 館內預設 3D 占位模型 */
export const PLACEHOLDER_MEDAL = asset('/models/placeholder-medal.glb');
export const PLACEHOLDER_CARD = asset('/models/placeholder-card.glb');
