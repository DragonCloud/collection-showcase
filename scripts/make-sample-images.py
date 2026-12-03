"""產生「示例」展件用的自製幾何圖（WebP）。
全部由程式繪製的抽象幾何／漸層，沒有任何真實獎牌、商標或人物照片。
只在需要重新產生示例圖時使用（需要 Python 3 + Pillow）：
    python3 scripts/make-sample-images.py
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "media")
S = 1400  # 輸出邊長
K = 2  # 超取樣倍率（抗鋸齒）


def radial_bg(size, inner, outer):
    img = Image.new("RGB", (size, size), outer)
    px = img.load()
    c = size / 2
    for y in range(size):
        for x in range(size):
            d = min(1.0, math.hypot(x - c, y - c * 0.9) / (size * 0.75))
            px[x, y] = tuple(int(inner[i] * (1 - d) + outer[i] * d) for i in range(3))
    return img


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def medal(path, tone, ribbon, emblem, seed, zoom=1.0, offset=(0, 0)):
    random.seed(seed)
    big = S * K
    img = radial_bg(big // 8, (40, 36, 31), (12, 11, 10)).resize((big, big), Image.BICUBIC)
    d = ImageDraw.Draw(img)
    cx = big / 2 + offset[0] * K
    cy = big * 0.58 + offset[1] * K
    R = big * 0.27 * zoom

    # 緞帶（兩條斜帶）
    rw = R * 0.42
    for sx in (-1, 1):
        x0 = cx + sx * R * 0.25
        pts = [(x0 - rw / 2, -10), (x0 + rw / 2, -10), (cx + sx * rw * 0.15 + rw / 2 * sx * 0.2, cy - R * 0.95), (cx + sx * rw * 0.15 - rw / 2 * sx * 0.2 - sx * rw * 0.6, cy - R * 0.95)]
        d.polygon(pts, fill=ribbon if sx < 0 else lerp(ribbon, (0, 0, 0), 0.25))
    # 吊環
    d.ellipse([cx - R * 0.13, cy - R * 1.18, cx + R * 0.13, cy - R * 0.92], outline=lerp(tone, (255, 255, 255), 0.2), width=int(R * 0.05))

    # 牌身：多層同心圓模擬光澤
    steps = 60
    for i in range(steps):
        t = i / steps
        r = R * (1 - t * 0.98)
        col = lerp(lerp(tone, (0, 0, 0), 0.35), lerp(tone, (255, 248, 230), 0.35), 0.5 + 0.5 * math.sin(t * math.pi * 1.2 - 0.6))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    # 外框與內框
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=lerp(tone, (255, 245, 220), 0.45), width=int(R * 0.035))
    ri = R * 0.78
    d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], outline=lerp(tone, (0, 0, 0), 0.4), width=int(R * 0.02))
    # 外圈刻點
    for k in range(48):
        a = k / 48 * math.tau
        rr = R * 0.89
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        s = R * 0.012
        d.ellipse([x - s, y - s, x + s, y + s], fill=lerp(tone, (255, 250, 235), 0.5))

    # 中央圖騰（依運動類型）
    line = lerp(tone, (30, 22, 14), 0.55)
    w = int(R * 0.05)
    if emblem == "tri":
        for k in range(3):
            a = -math.pi / 2 + k * math.tau / 3
            x, y = cx + R * 0.22 * math.cos(a), cy + R * 0.22 * math.sin(a)
            rr = R * 0.24
            d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=line, width=w)
    elif emblem == "run":
        for k in range(3):
            x = cx - R * 0.3 + k * R * 0.22
            d.line([(x, cy - R * 0.3), (x + R * 0.22, cy), (x, cy + R * 0.3)], fill=line, width=w, joint="curve")
    elif emblem == "bike":
        for sx in (-1, 1):
            rr = R * 0.2
            x = cx + sx * R * 0.26
            d.ellipse([x - rr, cy + R * 0.05 - rr, x + rr, cy + R * 0.05 + rr], outline=line, width=w)
        d.line([(cx - R * 0.26, cy + R * 0.05), (cx - R * 0.02, cy - R * 0.22), (cx + R * 0.26, cy + R * 0.05)], fill=line, width=w)
    elif emblem == "swim":
        for k in range(3):
            y0 = cy - R * 0.22 + k * R * 0.22
            pts = [(cx - R * 0.4 + j * R * 0.02, y0 + math.sin(j / 40 * math.tau * 1.5) * R * 0.06) for j in range(41)]
            d.line(pts, fill=line, width=w, joint="curve")
    elif emblem == "star":
        pts = []
        for k in range(10):
            a = -math.pi / 2 + k * math.pi / 5
            rr = R * (0.34 if k % 2 == 0 else 0.15)
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        d.polygon(pts, outline=line, width=w)

    # 高光
    hl = Image.new("L", (big, big), 0)
    hd = ImageDraw.Draw(hl)
    hd.ellipse([cx - R * 0.75, cy - R * 0.85, cx + R * 0.05, cy - R * 0.2], fill=70)
    hl = hl.filter(ImageFilter.GaussianBlur(R * 0.15))
    img = Image.composite(Image.new("RGB", (big, big), (255, 250, 235)), img, hl)

    out = img.resize((S, S), Image.LANCZOS)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, "WEBP", quality=80, method=6)


def rainbow_island(path, crop=False):
    random.seed(7)
    big = S * K
    img = Image.new("RGB", (big, big), (205, 228, 240))
    d = ImageDraw.Draw(img)
    # 海
    for i in range(60):
        y = big * 0.58 + i * big * 0.007
        d.rectangle([0, y, big, y + big * 0.008], fill=lerp((90, 160, 200), (40, 90, 150), i / 60))
    # 太陽
    d.ellipse([big * 0.72, big * 0.1, big * 0.88, big * 0.26], fill=(250, 205, 90))
    # 彩虹
    cols = [(226, 82, 74), (240, 150, 70), (245, 210, 90), (110, 180, 100), (80, 140, 210), (130, 100, 190)]
    for k, c in enumerate(cols):
        r = big * (0.42 - k * 0.035)
        d.arc([big * 0.45 - r, big * 0.62 - r, big * 0.45 + r, big * 0.62 + r], 180, 360, fill=c, width=int(big * 0.03))
    # 島
    d.ellipse([big * 0.14, big * 0.52, big * 0.76, big * 0.72], fill=(120, 170, 80))
    d.ellipse([big * 0.24, big * 0.46, big * 0.56, big * 0.64], fill=(95, 150, 70))
    d.ellipse([big * 0.1, big * 0.6, big * 0.8, big * 0.7], fill=(230, 205, 150))
    # 樹
    for x in (0.32, 0.44, 0.6):
        d.rectangle([big * x, big * 0.44, big * (x + 0.012), big * 0.56], fill=(110, 80, 50))
        d.ellipse([big * (x - 0.04), big * 0.38, big * (x + 0.05), big * 0.47], fill=(60, 130, 70))
    # 蠟筆紋理
    tex = Image.effect_noise((big, big), 28).convert("L")
    img = Image.blend(img, Image.merge("RGB", (tex, tex, tex)), 0.08)
    # 紙張邊框
    framed = Image.new("RGB", (big, big), (40, 36, 31))
    inner = img.resize((int(big * 0.86), int(big * 0.86)), Image.LANCZOS)
    framed.paste(inner, (int(big * 0.07), int(big * 0.07)))
    if crop:
        framed = framed.crop((int(big * 0.25), int(big * 0.2), int(big * 0.75), int(big * 0.7))).resize((big, big), Image.LANCZOS)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    framed.resize((S, S), Image.LANCZOS).save(path, "WEBP", quality=80, method=6)


def clay_car(path, angle=0):
    big = S * K
    img = Image.new("RGB", (big, big), (30, 27, 24))
    d = ImageDraw.Draw(img)
    # 桌面
    d.rectangle([0, big * 0.66, big, big], fill=(70, 58, 46))
    sh = Image.new("L", (big, big), 0)
    ImageDraw.Draw(sh).ellipse([big * 0.2, big * 0.66, big * 0.8, big * 0.74], fill=140)
    sh = sh.filter(ImageFilter.GaussianBlur(big * 0.02))
    img = Image.composite(Image.new("RGB", (big, big), (20, 16, 12)), img, sh)
    d = ImageDraw.Draw(img)
    ox = big * (0.0 if angle == 0 else -0.05)
    # 車身
    d.rounded_rectangle([big * 0.2 + ox, big * 0.46, big * 0.8 + ox, big * 0.64], radius=big * 0.07, fill=(214, 92, 70))
    d.rounded_rectangle([big * 0.32 + ox, big * 0.34, big * 0.64 + ox, big * 0.5], radius=big * 0.07, fill=(226, 108, 84))
    # 窗
    d.rounded_rectangle([big * 0.36 + ox, big * 0.37, big * 0.47 + ox, big * 0.46], radius=big * 0.03, fill=(170, 210, 225))
    d.rounded_rectangle([big * 0.49 + ox, big * 0.37, big * 0.6 + ox, big * 0.46], radius=big * 0.03, fill=(170, 210, 225))
    # 輪
    for x in (0.32, 0.68):
        cx = big * x + ox
        d.ellipse([cx - big * 0.075, big * 0.56, cx + big * 0.075, big * 0.71], fill=(45, 45, 50))
        d.ellipse([cx - big * 0.03, big * 0.605, cx + big * 0.03, big * 0.665], fill=(240, 205, 90))
    # 車燈
    d.ellipse([big * 0.755 + ox, big * 0.5, big * 0.785 + ox, big * 0.53], fill=(250, 235, 160))
    # 柔光
    hl = Image.new("L", (big, big), 0)
    ImageDraw.Draw(hl).ellipse([big * 0.3, big * 0.3, big * 0.6, big * 0.45], fill=50)
    hl = hl.filter(ImageFilter.GaussianBlur(big * 0.04))
    img = Image.composite(Image.new("RGB", (big, big), (255, 240, 220)), img, hl)
    tex = Image.effect_noise((big, big), 20).convert("L")
    img = Image.blend(img, Image.merge("RGB", (tex, tex, tex)), 0.05)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((S, S), Image.LANCZOS).save(path, "WEBP", quality=80, method=6)


BRONZE = (176, 128, 80)
GOLD = (205, 170, 95)
SILVER = (178, 180, 182)
COPPER = (184, 104, 70)

MEDALS = [
    # id, tone, ribbon, emblem
    ("sample-dapeng-bay-triathlon-2024", GOLD, (24, 72, 110), "tri"),
    ("sample-coastline-113-2025", BRONZE, (20, 90, 90), "tri"),
    ("sample-city-night-10k-2023", SILVER, (40, 40, 60), "run"),
    ("sample-autumn-marathon-2024", GOLD, (130, 40, 40), "run"),
    ("sample-hills-half-marathon-2022", COPPER, (60, 90, 50), "run"),
    ("sample-lake-ride-2023", SILVER, (150, 110, 40), "bike"),
    ("sample-open-water-swim-2025", BRONZE, (30, 80, 140), "swim"),
    ("sample-standard-triathlon-2022", BRONZE, (90, 50, 110), "star"),
]

if __name__ == "__main__":
    for i, (mid, tone, ribbon, emblem) in enumerate(MEDALS):
        base = os.path.join(ROOT, "medals", mid)
        medal(os.path.join(base, "front.webp"), tone, ribbon, emblem, seed=i)
        medal(os.path.join(base, "detail.webp"), tone, ribbon, emblem, seed=i, zoom=2.1, offset=(160, -60))
        print("✔", mid)
    rainbow_island(os.path.join(ROOT, "kai", "sample-rainbow-island", "front.webp"))
    rainbow_island(os.path.join(ROOT, "kai", "sample-rainbow-island", "detail.webp"), crop=True)
    clay_car(os.path.join(ROOT, "kai", "sample-clay-car", "front.webp"))
    clay_car(os.path.join(ROOT, "kai", "sample-clay-car", "side.webp"), angle=1)
    print("✔ kai")
