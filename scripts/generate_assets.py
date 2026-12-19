#!/usr/bin/env python3
"""Generate crisp SVG-rendered PNG preset illustrations (22 covers + 7 badges) and Tauri app icons for VibeCord v2.1."""

from __future__ import annotations

import math
from pathlib import Path
import shutil
import subprocess
import tempfile
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets" / "presets"
PUBLIC_DIR = ROOT / "public" / "presets"
ICONS_DIR = ROOT / "src-tauri" / "icons"

ASSETS_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
ICONS_DIR.mkdir(parents=True, exist_ok=True)

FONT_SANS = "Fira Sans, DejaVu Sans, sans-serif"
FONT_MONO = "Hack, DejaVu Sans Mono, monospace"


def render_svg_to_png(svg_markup: str, out_path: Path, size: int) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False, encoding="utf-8") as tmp:
        tmp.write(svg_markup)
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["rsvg-convert", "-w", str(size), "-h", str(size), str(tmp_path), "-o", str(out_path)],
            check=True,
        )
        with Image.open(out_path) as img:
            rgba = img.convert("RGBA")
            rgba.save(out_path, format="PNG", optimize=True)
    finally:
        tmp_path.unlink(missing_ok=True)


def gear_path(
    cx: float,
    cy: float,
    teeth: int,
    outer_r: float,
    root_r: float,
    tooth_tip_ratio: float = 0.34,
    tooth_base_ratio: float = 0.56,
) -> str:
    """Build an exact SVG path for a symmetrical industrial gear."""
    step = 2.0 * math.pi / teeth
    pts: list[tuple[float, float]] = []
    for i in range(teeth):
        center = i * step - math.pi / 2.0
        half_base = step * tooth_base_ratio / 2.0
        half_tip = step * tooth_tip_ratio / 2.0
        angles_radii = [
            (center - half_base, root_r),
            (center - half_tip, outer_r),
            (center + half_tip, outer_r),
            (center + half_base, root_r),
        ]
        for angle, radius in angles_radii:
            pts.append((cx + radius * math.cos(angle), cy + radius * math.sin(angle)))
    commands = [f"M {pts[0][0]:.2f} {pts[0][1]:.2f}"]
    for x, y in pts[1:]:
        commands.append(f"L {x:.2f} {y:.2f}")
    commands.append("Z")
    return " ".join(commands)


def star4_path(cx: float, cy: float, outer: float, inner: float) -> str:
    """Build a crisp curved 4-point sparkle/diamond star."""
    return (
        f"M {cx:.1f} {cy - outer:.1f} "
        f"Q {cx + inner:.1f} {cy - inner:.1f} {cx + outer:.1f} {cy:.1f} "
        f"Q {cx + inner:.1f} {cy + inner:.1f} {cx:.1f} {cy + outer:.1f} "
        f"Q {cx - inner:.1f} {cy + inner:.1f} {cx - outer:.1f} {cy:.1f} "
        f"Q {cx - inner:.1f} {cy - inner:.1f} {cx:.1f} {cy - outer:.1f} Z"
    )


def claude_starburst_svg(cx: float, cy: float) -> str:
    """Render an 8-ray Anthropic-style starburst using rotated rounded rects (immune to zero-bbox gradient issues)."""
    rays = []
    for idx in range(8):
        angle = idx * 45
        length = 112 if idx % 2 == 0 else 96
        thickness = 15 if idx % 2 == 0 else 13
        half_l = length / 2.0
        half_t = thickness / 2.0
        fill = "url(#clRayWarm)" if idx % 2 == 0 else "url(#clRaySoft)"
        rays.append(
            f'<rect x="{-half_t:.1f}" y="{-half_l:.1f}" width="{thickness:.1f}" '
            f'height="{length:.1f}" rx="{half_t:.1f}" fill="{fill}" '
            f'transform="translate({cx:.1f} {cy:.1f}) rotate({angle})"/>'
        )
    return "\n    ".join(rays)


def gear_bolts_svg(cx: float, cy: float, count: int, orbit_r: float, hole_r: float, fill: str) -> str:
    bolts = []
    for i in range(count):
        a = (2.0 * math.pi * i / count) - math.pi / 2.0
        bx = cx + orbit_r * math.cos(a)
        by = cy + orbit_r * math.sin(a)
        bolts.append(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="{hole_r:.1f}" fill="{fill}"/>')
    return "\n    ".join(bolts)


APP_ICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="iconClip">
      <rect x="24" y="24" width="464" height="464" rx="112"/>
    </clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E253B"/>
      <stop offset="55%" stop-color="#131826"/>
      <stop offset="100%" stop-color="#0B0E16"/>
    </linearGradient>
    <radialGradient id="topGlow" cx="0.25" cy="0.18" r="0.72">
      <stop offset="0%" stop-color="#6E7BF8" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="#5865F2" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#5865F2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8B96FF"/>
      <stop offset="55%" stop-color="#5E6CF7"/>
      <stop offset="100%" stop-color="#4752C4"/>
    </linearGradient>
    <linearGradient id="cardStroke" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7B87FF"/>
      <stop offset="100%" stop-color="#4450C2"/>
    </linearGradient>
  </defs>
  <rect x="24" y="24" width="464" height="464" rx="112" fill="url(#bg)"/>
  <g clip-path="url(#iconClip)">
    <rect x="24" y="24" width="464" height="464" fill="url(#topGlow)"/>
  </g>
  <rect x="24" y="24" width="464" height="464" rx="112" fill="none" stroke="#364161" stroke-width="10"/>
  <!-- Prompt terminal card -->
  <rect x="86" y="106" width="340" height="270" rx="34" fill="#131722" stroke="url(#cardStroke)" stroke-width="8"/>
  <!-- Window dots -->
  <circle cx="130" cy="148" r="10" fill="#ED4245"/>
  <circle cx="164" cy="148" r="10" fill="#FEE75C"/>
  <circle cx="198" cy="148" r="10" fill="#23A55A"/>
  <!-- Bold V + prompt cursor glyph -->
  <path d="M148 214 L212 316 L276 214" fill="none" stroke="url(#accent)" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="296" y="294" width="78" height="22" rx="11" fill="#F2F5FC"/>
  <!-- Sparkle -->
  <path d="M358 188 Q363 221 396 226 Q363 231 358 264 Q353 231 320 226 Q353 221 358 188 Z" fill="#A5B0FF"/>
  <!-- Discord Online Status Dot -->
  <circle cx="408" cy="396" r="54" fill="#0D111A"/>
  <circle cx="408" cy="396" r="36" fill="#23A55A"/>
  <circle cx="397" cy="384" r="9" fill="#6EE7A0" opacity="0.55"/>
</svg>"""


RUST_GEAR_PATH = gear_path(256, 148, teeth=12, outer_r=86, root_r=68, tooth_tip_ratio=0.33, tooth_base_ratio=0.55)
RUST_GEAR_BOLTS = gear_bolts_svg(256, 148, count=6, orbit_r=51, hole_r=6.5, fill="#1E130F")
CLAUDE_RAYS = claude_starburst_svg(138, 212)


PRESET_SVGS: dict[str, tuple[str, int]] = {
    # ------------------------------------------------------------------
    # 1. VIBECODE (ChatGPT) — 512x512
    # ------------------------------------------------------------------
    "vibecode": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#192038"/>
      <stop offset="100%" stop-color="#0B0E17"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.82" cy="0.18" r="0.55">
      <stop offset="0%" stop-color="#5865F2" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#5865F2" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#5865F2" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.16" cy="0.86" r="0.5">
      <stop offset="0%" stop-color="#23A55A" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#23A55A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#5865F2"/>
      <stop offset="100%" stop-color="#9AA5FF"/>
    </linearGradient>
    <linearGradient id="promptStroke" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#5865F2"/>
      <stop offset="100%" stop-color="#8B96FF"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glow1)"/>
    <rect width="512" height="512" fill="url(#glow2)"/>
    <!-- Prompt window -->
    <rect x="44" y="52" width="424" height="284" rx="26" fill="#121726" stroke="#2F3A59" stroke-width="4"/>
    <circle cx="84" cy="88" r="8.5" fill="#ED4245"/>
    <circle cx="112" cy="88" r="8.5" fill="#F0B232"/>
    <circle cx="140" cy="88" r="8.5" fill="#23A55A"/>
    <text x="176" y="94" fill="#8290B5" font-family="{FONT_MONO}" font-size="16" font-weight="bold">vibe-prompt.ai</text>
    <!-- Prompt input box -->
    <rect x="70" y="122" width="372" height="72" rx="18" fill="#1C233A" stroke="url(#promptStroke)" stroke-width="3"/>
    <text x="94" y="167" fill="#F4F6FC" font-family="{FONT_SANS}" font-size="27" font-weight="bold">&gt; сделай красиво</text>
    <rect x="330" y="142" width="12" height="32" rx="4" fill="#8B96FF"/>
    <!-- AI output skeleton bars -->
    <rect x="70" y="218" width="232" height="16" rx="8" fill="url(#barGrad)"/>
    <rect x="70" y="250" width="290" height="14" rx="7" fill="#323F63"/>
    <rect x="70" y="280" width="188" height="14" rx="7" fill="#23A55A"/>
    <!-- Golden sparkles -->
    <path d="{star4_path(404, 256, 32, 8)}" fill="#FFD166"/>
    <path d="{star4_path(364, 222, 13, 3.5)}" fill="#A5B4FC"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#141927" stroke="#2B344E" stroke-width="3.5"/>
    <circle cx="88" cy="411" r="22" fill="#23A55A" opacity="0.22"/>
    <circle cx="88" cy="411" r="13" fill="#23A55A"/>
    <text x="124" y="405" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="28" font-weight="bold">ВАЙБКОЖУ</text>
    <text x="124" y="436" fill="#9AA6C4" font-family="{FONT_MONO}" font-size="16">Ctrl+C -&gt; Ctrl+V -&gt; Prod</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#39466B" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 2. GEMINI — 512x512
    # ------------------------------------------------------------------
    "gemini": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#101B3B"/>
      <stop offset="100%" stop-color="#090D1A"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.78" cy="0.20" r="0.56">
      <stop offset="0%" stop-color="#4E8CFF" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#4E8CFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.22" cy="0.78" r="0.52">
      <stop offset="0%" stop-color="#B975FF" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#B975FF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gmStar" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="48%" stop-color="#6366F1"/>
      <stop offset="100%" stop-color="#D946EF"/>
    </linearGradient>
    <linearGradient id="gmBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4E8CFF"/>
      <stop offset="55%" stop-color="#8B7BFF"/>
      <stop offset="100%" stop-color="#D97BFF"/>
    </linearGradient>
    <radialGradient id="gmStarHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#6366F1" stop-opacity="0.45"/>
      <stop offset="65%" stop-color="#6366F1" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glow1)"/>
    <rect width="512" height="512" fill="url(#glow2)"/>
    <!-- Prompt window -->
    <rect x="44" y="52" width="424" height="284" rx="26" fill="#10172B" stroke="#2D3F70" stroke-width="4"/>
    <circle cx="84" cy="88" r="8.5" fill="#4E8CFF"/>
    <circle cx="112" cy="88" r="8.5" fill="#8B7BFF"/>
    <circle cx="140" cy="88" r="8.5" fill="#D47BFF"/>
    <text x="176" y="94" fill="#90ACEE" font-family="{FONT_MONO}" font-size="16" font-weight="bold">gemini-pro · 2M ctx</text>
    <!-- Gemini 4-point star with smooth radial glow -->
    <circle cx="142" cy="214" r="84" fill="url(#gmStarHalo)"/>
    <path d="{star4_path(142, 214, 74, 15)}" fill="url(#gmStar)"/>
    <path d="{star4_path(142, 214, 30, 6)}" fill="#E0F2FE" opacity="0.65"/>
    <path d="{star4_path(212, 152, 24, 5)}" fill="#93C5FD"/>
    <!-- Context pill & bars -->
    <rect x="242" y="168" width="196" height="54" rx="15" fill="#18254A" stroke="#5E9BFF" stroke-width="3"/>
    <text x="340" y="203" text-anchor="middle" fill="#F4F7FF" font-family="{FONT_SANS}" font-size="23" font-weight="bold">2M токенов</text>
    <rect x="242" y="242" width="196" height="16" rx="8" fill="url(#gmBar)"/>
    <rect x="242" y="274" width="146" height="14" rx="7" fill="#32487B"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#11182C" stroke="#2B3D6B" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="27" font-weight="bold">GEMINI VIBE</text>
    <text x="256" y="437" text-anchor="middle" fill="#9CC0FF" font-family="{FONT_MONO}" font-size="16">&gt; почини весь проект сам</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#364B82" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 3. CLAUDE — 512x512 (fixed 8-ray starburst!)
    # ------------------------------------------------------------------
    "claude": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#291B15"/>
      <stop offset="100%" stop-color="#120D0B"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.24" cy="0.26" r="0.56">
      <stop offset="0%" stop-color="#E8845E" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#E8845E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.80" cy="0.82" r="0.48">
      <stop offset="0%" stop-color="#F2B880" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#F2B880" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="clRayWarm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F5BA86"/>
      <stop offset="50%" stop-color="#E8845E"/>
      <stop offset="100%" stop-color="#D96B43"/>
    </linearGradient>
    <linearGradient id="clRaySoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F7C99B"/>
      <stop offset="100%" stop-color="#E07A52"/>
    </linearGradient>
    <linearGradient id="clBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E8845E"/>
      <stop offset="100%" stop-color="#F5C08E"/>
    </linearGradient>
    <radialGradient id="clStarHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#E8845E" stop-opacity="0.42"/>
      <stop offset="65%" stop-color="#E8845E" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#E8845E" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glow1)"/>
    <rect width="512" height="512" fill="url(#glow2)"/>
    <!-- Prompt window -->
    <rect x="44" y="52" width="424" height="284" rx="26" fill="#1B1411" stroke="#52372B" stroke-width="4"/>
    <circle cx="84" cy="88" r="8.5" fill="#E8845E"/>
    <circle cx="112" cy="88" r="8.5" fill="#F2B880"/>
    <circle cx="140" cy="88" r="8.5" fill="#7AC78B"/>
    <text x="176" y="94" fill="#DCA98F" font-family="{FONT_MONO}" font-size="16" font-weight="bold">claude-code · opus</text>
    <!-- Crisp 8-ray starburst with smooth radial glow -->
    <circle cx="138" cy="212" r="82" fill="url(#clStarHalo)"/>
    {CLAUDE_RAYS}
    <circle cx="138" cy="212" r="18" fill="#FFE6CC"/>
    <!-- Zero-Shot pill & bars -->
    <rect x="232" y="164" width="206" height="54" rx="15" fill="#2A1D18" stroke="#E8845E" stroke-width="3"/>
    <text x="335" y="199" text-anchor="middle" fill="#FFF4EC" font-family="{FONT_SANS}" font-size="23" font-weight="bold">Zero-Shot</text>
    <rect x="232" y="238" width="206" height="16" rx="8" fill="url(#clBar)"/>
    <rect x="232" y="270" width="154" height="14" rx="7" fill="#634538"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#191311" stroke="#4F352A" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF4EC" font-family="{FONT_SANS}" font-size="27" font-weight="bold">CLAUDE VIBE</text>
    <text x="256" y="437" text-anchor="middle" fill="#F2B880" font-family="{FONT_MONO}" font-size="15.5">&gt; перепиши всё с нуля без багов</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#664536" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 4. CURSOR_TAB (NEW) — 512x512
    # ------------------------------------------------------------------
    "cursor_tab": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111C38"/>
      <stop offset="100%" stop-color="#0A0D18"/>
    </linearGradient>
    <radialGradient id="glowCyan" cx="0.78" cy="0.24" r="0.54">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowViolet" cx="0.24" cy="0.76" r="0.54">
      <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tabRim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#818CF8"/>
      <stop offset="100%" stop-color="#C084FC"/>
    </linearGradient>
    <linearGradient id="tabFace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#263366"/>
      <stop offset="100%" stop-color="#141C3A"/>
    </linearGradient>
    <radialGradient id="tabHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.48"/>
      <stop offset="55%" stop-color="#8B5CF6" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowCyan)"/>
    <rect width="512" height="512" fill="url(#glowViolet)"/>
    <!-- Editor card -->
    <rect x="44" y="48" width="424" height="278" rx="26" fill="#0E1426" stroke="#2D3E6E" stroke-width="4"/>
    <circle cx="82" cy="82" r="8" fill="#38BDF8"/>
    <circle cx="108" cy="82" r="8" fill="#818CF8"/>
    <circle cx="134" cy="82" r="8" fill="#C084FC"/>
    <text x="166" y="88" fill="#7FA4D8" font-family="{FONT_MONO}" font-size="15.5" font-weight="bold">ai-editor · autocomplete</text>
    <!-- Code lines with glowing ghost-text -->
    <text x="68" y="136" fill="#445680" font-family="{FONT_MONO}" font-size="16">12</text>
    <text x="104" y="136" fill="#94A3C8" font-family="{FONT_MONO}" font-size="16.5">async fn ship() &#123;</text>
    <text x="68" y="172" fill="#445680" font-family="{FONT_MONO}" font-size="16">13</text>
    <text x="122" y="172" fill="#F1F5FF" font-family="{FONT_MONO}" font-size="16.5">let app =</text>
    <!-- Active caret + ghost-text pill -->
    <rect x="224" y="151" width="3" height="27" rx="1.5" fill="#22D3EE"/>
    <rect x="233" y="148" width="208" height="32" rx="8" fill="#22D3EE" opacity="0.14" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="244" y="171" fill="#67E8F9" opacity="0.9" font-family="{FONT_MONO}" font-size="16.5">magic().await?;</text>
    <!-- Ghost completion line 14 -->
    <text x="68" y="208" fill="#445680" font-family="{FONT_MONO}" font-size="16">14</text>
    <text x="122" y="208" fill="#A78BFA" opacity="0.62" font-family="{FONT_MONO}" font-size="16.5">deploy(app); // trust</text>
    <text x="68" y="242" fill="#445680" font-family="{FONT_MONO}" font-size="16">15</text>
    <text x="104" y="242" fill="#64748B" opacity="0.6" font-family="{FONT_MONO}" font-size="16.5">&#125;</text>
    <!-- Glowing 3D TAB Keycap with smooth radial halo -->
    <ellipse cx="340" cy="278" rx="134" ry="74" fill="url(#tabHalo)"/>
    <!-- Keycap 3D skirt -->
    <rect x="238" y="242" width="204" height="86" rx="20" fill="#101733" stroke="#4C1D95" stroke-width="2.5"/>
    <!-- Keycap top surface -->
    <rect x="238" y="232" width="204" height="82" rx="20" fill="url(#tabFace)" stroke="url(#tabRim)" stroke-width="4"/>
    <text x="312" y="285" text-anchor="middle" fill="#FFFFFF" font-family="{FONT_SANS}" font-size="36" font-weight="bold">TAB</text>
    <!-- Crisp tab arrow glyph (->|) -->
    <path d="M366 273 L400 273 M389 262 L401 273 L389 284 M408 260 L408 286" fill="none" stroke="#38BDF8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Sparkles around keycap -->
    <path d="{star4_path(444, 224, 18, 4.5)}" fill="#67E8F9"/>
    <path d="{star4_path(224, 240, 12, 3)}" fill="#C084FC"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#101629" stroke="#2D4073" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F8FF" font-family="{FONT_SANS}" font-size="28" font-weight="bold">TAB -&gt; PROD</text>
    <text x="256" y="437" text-anchor="middle" fill="#7DD3FC" font-family="{FONT_MONO}" font-size="16">ghost-text · 0 lines read</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#3B538F" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 5. BUGFIX — 512x512
    # ------------------------------------------------------------------
    "bugfix": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#29151C"/>
      <stop offset="100%" stop-color="#100C13"/>
    </linearGradient>
    <radialGradient id="glowRed" cx="0.50" cy="0.41" r="0.42">
      <stop offset="0%" stop-color="#ED4245" stop-opacity="0.34"/>
      <stop offset="70%" stop-color="#ED4245" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#ED4245" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shellGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF5A5F"/>
      <stop offset="100%" stop-color="#B8252A"/>
    </linearGradient>
    <linearGradient id="badgeAmber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFD166"/>
      <stop offset="100%" stop-color="#F0A524"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowRed)"/>
    <!-- Subtle diagnostic reticle -->
    <circle cx="256" cy="204" r="126" fill="none" stroke="#ED4245" stroke-width="2" stroke-dasharray="8 8" opacity="0.28"/>
    <!-- Antennae -->
    <path d="M236 96 Q220 68 198 66 M276 96 Q292 68 314 66" fill="none" stroke="#FF8F92" stroke-width="7" stroke-linecap="round"/>
    <!-- Jointed legs -->
    <path d="M192 172 L152 152 L130 170 M188 210 L132 210 M194 248 L152 268 L134 294" fill="none" stroke="#FF8F92" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M320 172 L360 152 L382 170 M324 210 L380 210 M318 248 L360 268 L378 294" fill="none" stroke="#FF8F92" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Beetle body & head -->
    <ellipse cx="256" cy="212" rx="68" ry="84" fill="url(#shellGrad)" stroke="#FF9B9E" stroke-width="5"/>
    <circle cx="256" cy="118" r="34" fill="#9E2226" stroke="#FF9B9E" stroke-width="5"/>
    <!-- Wing seam + specular highlights -->
    <line x1="256" y1="146" x2="256" y2="294" stroke="#1E1016" stroke-width="7" stroke-linecap="round"/>
    <path d="M214 166 Q204 206 218 250" fill="none" stroke="#FFC2C4" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
    <circle cx="226" cy="196" r="7" fill="#1E1016" opacity="0.45"/>
    <circle cx="286" cy="196" r="7" fill="#1E1016" opacity="0.45"/>
    <circle cx="228" cy="242" r="6" fill="#1E1016" opacity="0.45"/>
    <circle cx="284" cy="242" r="6" fill="#1E1016" opacity="0.45"/>
    <!-- -1 fixed chip (left) -->
    <rect x="48" y="54" width="84" height="50" rx="16" fill="#13261E" stroke="#23A55A" stroke-width="3.5"/>
    <text x="90" y="88" text-anchor="middle" fill="#4ADE80" font-family="{FONT_MONO}" font-size="26" font-weight="bold">-1</text>
    <!-- +14 counter badge (right) -->
    <rect x="314" y="50" width="148" height="68" rx="20" fill="url(#badgeAmber)" stroke="#181014" stroke-width="6"/>
    <text x="388" y="96" text-anchor="middle" fill="#181014" font-family="{FONT_MONO}" font-size="36" font-weight="bold">+14</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="358" width="424" height="102" rx="22" fill="#18121B" stroke="#4D2630" stroke-width="3.5"/>
    <text x="256" y="401" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="26" font-weight="bold">1 FIXED / 14 NEW</text>
    <text x="256" y="434" text-anchor="middle" fill="#FF9CA0" font-family="{FONT_MONO}" font-size="16">ERR: undefined is not a bug</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#5C2B37" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 6. DEPLOY — 512x512
    # ------------------------------------------------------------------
    "deploy": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2B1710"/>
      <stop offset="100%" stop-color="#0E0E17"/>
    </linearGradient>
    <radialGradient id="glowFire" cx="0.46" cy="0.54" r="0.46">
      <stop offset="0%" stop-color="#FF7B29" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#FF7B29" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFF099"/>
      <stop offset="45%" stop-color="#FF8C29"/>
      <stop offset="100%" stop-color="#ED4245"/>
    </linearGradient>
    <linearGradient id="hull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="65%" stop-color="#E2E8F4"/>
      <stop offset="100%" stop-color="#B9C4DC"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowFire)"/>
    <!-- Subtle night stars -->
    <circle cx="408" cy="86" r="4" fill="#FFE08A" opacity="0.8"/>
    <circle cx="442" cy="144" r="3" fill="#C7D2FE" opacity="0.7"/>
    <circle cx="96" cy="222" r="3" fill="#FCA5A5" opacity="0.6"/>
    <circle cx="426" cy="252" r="3.5" fill="#FDE68A" opacity="0.75"/>
    <!-- Clock badge 23:59 -->
    <rect x="46" y="48" width="166" height="62" rx="18" fill="#1A141E" stroke="#FF7B29" stroke-width="3.5"/>
    <text x="129" y="90" text-anchor="middle" fill="#FFE066" font-family="{FONT_MONO}" font-size="31" font-weight="bold">23:59</text>
    <!-- Rocket -->
    <g transform="translate(274, 198) rotate(32)">
      <!-- Plume & sparks -->
      <path d="M-24 76 L0 156 L24 76 Z" fill="url(#flame)"/>
      <path d="M-12 76 L0 124 L12 76 Z" fill="#FFF7CC"/>
      <circle cx="-26" cy="138" r="5" fill="#FF9E44" opacity="0.85"/>
      <circle cx="22" cy="148" r="4" fill="#FFE066" opacity="0.8"/>
      <!-- Fins -->
      <path d="M-34 28 L-74 86 L-26 74 Z" fill="#ED4245"/>
      <path d="M34 28 L74 86 L26 74 Z" fill="#D93639"/>
      <!-- Body -->
      <path d="M0 -112 C42 -58 46 20 34 74 L-34 74 C-46 20 -42 -58 0 -112 Z" fill="url(#hull)" stroke="#31394F" stroke-width="4.5"/>
      <!-- Red nose tip -->
      <path d="M0 -112 C18 -88 26 -64 29 -48 L-29 -48 C-26 -64 -18 -88 0 -112 Z" fill="#ED4245"/>
      <!-- Porthole -->
      <circle cx="0" cy="-14" r="22" fill="#4F5FE8" stroke="#DCE3FF" stroke-width="5"/>
      <circle cx="-7" cy="-21" r="6" fill="#A5B4FC" opacity="0.75"/>
    </g>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#17141D" stroke="#542E20" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="26" font-weight="bold">FRIDAY PROD DEPLOY</text>
    <text x="256" y="437" text-anchor="middle" fill="#FFB37C" font-family="{FONT_MONO}" font-size="16">git push origin main --force</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#613626" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 7. ARCHITECT — 512x512
    # ------------------------------------------------------------------
    "architect": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#11253B"/>
      <stop offset="100%" stop-color="#0B111C"/>
    </linearGradient>
    <radialGradient id="glowBlue" cx="0.50" cy="0.46" r="0.48">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowBlue)"/>
    <!-- Clipped blueprint grid -->
    <g stroke="#244466" stroke-width="1.8" opacity="0.55">
      <line x1="64" y1="0" x2="64" y2="512"/>
      <line x1="160" y1="0" x2="160" y2="512"/>
      <line x1="256" y1="0" x2="256" y2="512"/>
      <line x1="352" y1="0" x2="352" y2="512"/>
      <line x1="448" y1="0" x2="448" y2="512"/>
      <line x1="0" y1="96" x2="512" y2="96"/>
      <line x1="0" y1="192" x2="512" y2="192"/>
      <line x1="0" y1="288" x2="512" y2="288"/>
      <line x1="0" y1="384" x2="512" y2="384"/>
    </g>
    <!-- Connectors -->
    <path d="M136 168 L256 236 L376 168 M256 286 L256 356" fill="none" stroke="#58B9FF" stroke-width="6" stroke-dasharray="10 8" stroke-linecap="round"/>
    <!-- Tab nodes -->
    <rect x="58" y="92" width="156" height="74" rx="16" fill="#142940" stroke="#58B9FF" stroke-width="3.5"/>
    <text x="136" y="137" text-anchor="middle" fill="#E3F2FF" font-family="{FONT_MONO}" font-size="22" font-weight="bold">TAB #1</text>
    <circle cx="136" cy="166" r="6" fill="#85D1FF"/>
    <rect x="298" y="92" width="156" height="74" rx="16" fill="#142940" stroke="#58B9FF" stroke-width="3.5"/>
    <text x="376" y="137" text-anchor="middle" fill="#E3F2FF" font-family="{FONT_MONO}" font-size="22" font-weight="bold">TAB #47</text>
    <circle cx="376" cy="166" r="6" fill="#85D1FF"/>
    <!-- Central hub -->
    <rect x="148" y="212" width="216" height="78" rx="18" fill="#193556" stroke="#85D1FF" stroke-width="4.5"/>
    <text x="256" y="260" text-anchor="middle" fill="#FFFFFF" font-family="{FONT_SANS}" font-size="26" font-weight="bold">SENIOR TEA</text>
    <circle cx="256" cy="212" r="6" fill="#BAE6FD"/>
    <circle cx="256" cy="290" r="6" fill="#BAE6FD"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#101B2B" stroke="#2D537D" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="26" font-weight="bold">АРХИТЕКТУРА</text>
    <text x="256" y="437" text-anchor="middle" fill="#89C4F4" font-family="{FONT_MONO}" font-size="16">Smart Look Level: 100%</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#2D5682" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 8. RUST_BUILD (NEW) — 512x512
    # ------------------------------------------------------------------
    "rust_build": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#271710"/>
      <stop offset="100%" stop-color="#0F0C0D"/>
    </linearGradient>
    <radialGradient id="glowCopper" cx="0.50" cy="0.30" r="0.46">
      <stop offset="0%" stop-color="#EA580C" stop-opacity="0.38"/>
      <stop offset="65%" stop-color="#C2410C" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#EA580C" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gearGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FDBA74"/>
      <stop offset="45%" stop-color="#EA580C"/>
      <stop offset="100%" stop-color="#9A3412"/>
    </linearGradient>
    <linearGradient id="progGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#DC4A10"/>
      <stop offset="60%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#FCD34D"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowCopper)"/>
    <!-- Precision 12-tooth copper gear -->
    <path d="{RUST_GEAR_PATH}" fill="url(#gearGrad)" stroke="#FED7AA" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="256" cy="148" r="59" fill="none" stroke="#43180A" stroke-width="4" opacity="0.65"/>
    {RUST_GEAR_BOLTS}
    <circle cx="256" cy="148" r="36" fill="#18110E" stroke="#FDBA74" stroke-width="4"/>
    <text x="256" y="159" text-anchor="middle" fill="#FED7AA" font-family="{FONT_MONO}" font-size="28" font-weight="bold">RS</text>
    <!-- Lifetime badge top-right -->
    <rect x="378" y="48" width="84" height="44" rx="14" fill="#23140E" stroke="#EA580C" stroke-width="3"/>
    <text x="420" y="77" text-anchor="middle" fill="#FDBA74" font-family="{FONT_MONO}" font-size="20" font-weight="bold">&apos;a</text>
    <!-- Cargo build progress card -->
    <rect x="44" y="254" width="424" height="86" rx="20" fill="#17110F" stroke="#5E331F" stroke-width="3.5"/>
    <text x="68" y="287" fill="#FED7AA" font-family="{FONT_MONO}" font-size="16" font-weight="bold">$ cargo build --release</text>
    <!-- Progress bar -->
    <rect x="68" y="304" width="308" height="16" rx="8" fill="#2A1C16"/>
    <rect x="68" y="304" width="276" height="16" rx="8" fill="url(#progGrad)"/>
    <text x="442" y="318" text-anchor="end" fill="#FDE68A" font-family="{FONT_MONO}" font-size="16.5" font-weight="bold">94%</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#17110F" stroke="#572E1B" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF4EC" font-family="{FONT_SANS}" font-size="26" font-weight="bold">BORROW CHECKER</text>
    <text x="256" y="437" text-anchor="middle" fill="#FDBA74" font-family="{FONT_MONO}" font-size="15.5">compiling 384 crates · zero fear</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#6E3921" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 9. MEETING (NEW) — 512x512
    # ------------------------------------------------------------------
    "meeting": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <clipPath id="avatarClip"><circle cx="144" cy="166" r="41"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#151E30"/>
      <stop offset="100%" stop-color="#0B0F18"/>
    </linearGradient>
    <radialGradient id="glowCrimson" cx="0.74" cy="0.34" r="0.44">
      <stop offset="0%" stop-color="#EF4444" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#EF4444" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowSky" cx="0.26" cy="0.64" r="0.46">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowCrimson)"/>
    <rect width="512" height="512" fill="url(#glowSky)"/>
    <!-- Call header bar -->
    <rect x="44" y="44" width="424" height="40" rx="14" fill="#131B2C" stroke="#283652" stroke-width="2.5"/>
    <circle cx="70" cy="64" r="6.5" fill="#EF4444"/>
    <text x="88" y="70" fill="#CBD5E1" font-family="{FONT_MONO}" font-size="15" font-weight="bold">daily-sync · 1/12</text>
    <text x="446" y="70" text-anchor="end" fill="#7FA4D8" font-family="{FONT_MONO}" font-size="15">42:18</text>
    <!-- Left tile: Camera Off -->
    <rect x="44" y="100" width="200" height="148" rx="22" fill="#131B2C" stroke="#304163" stroke-width="3.5"/>
    <circle cx="144" cy="166" r="42" fill="#1D2A44" stroke="#3B507A" stroke-width="2.5"/>
    <g clip-path="url(#avatarClip)">
      <circle cx="144" cy="153" r="14.5" fill="#7084A6"/>
      <ellipse cx="144" cy="202" rx="28" ry="22" fill="#7084A6"/>
    </g>
    <!-- Camera-off badge inside tile -->
    <rect x="58" y="206" width="54" height="28" rx="9" fill="#0D1320" stroke="#475569" stroke-width="2"/>
    <rect x="69" y="214" width="18" height="12" rx="3" fill="#94A3B8"/>
    <polygon points="88,217 97,213 97,227 88,223" fill="#94A3B8"/>
    <line x1="68" y1="229" x2="98" y2="211" stroke="#EF4444" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Right tile: Muted Microphone -->
    <rect x="268" y="100" width="200" height="148" rx="22" fill="#22141B" stroke="#EF4444" stroke-width="3.5"/>
    <!-- Crisp Microphone glyph -->
    <rect x="351" y="128" width="34" height="54" rx="17" fill="#F1F5F9"/>
    <path d="M337 166 A31 31 0 0 0 399 166" fill="none" stroke="#CBD5E1" stroke-width="7.5" stroke-linecap="round"/>
    <line x1="368" y1="197" x2="368" y2="218" stroke="#CBD5E1" stroke-width="7.5" stroke-linecap="round"/>
    <line x1="348" y1="218" x2="388" y2="218" stroke="#CBD5E1" stroke-width="7.5" stroke-linecap="round"/>
    <!-- Bold crimson mute slash with dark knockout -->
    <line x1="330" y1="214" x2="406" y2="132" stroke="#22141B" stroke-width="15" stroke-linecap="round"/>
    <line x1="330" y1="214" x2="406" y2="132" stroke="#EF4444" stroke-width="8.5" stroke-linecap="round"/>
    <!-- Chat bubble: "звучит логично" -->
    <rect x="54" y="268" width="404" height="72" rx="22" fill="#18253D" stroke="#38BDF8" stroke-width="3.5"/>
    <circle cx="110" cy="304" r="9" fill="#23A55A"/>
    <text x="272" y="313" text-anchor="middle" fill="#F8FAFC" font-family="{FONT_SANS}" font-size="25" font-weight="bold">«звучит логично»</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#111827" stroke="#2B3957" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="27" font-weight="bold">НА СОЗВОНЕ</text>
    <text x="256" y="437" text-anchor="middle" fill="#93C5FD" font-family="{FONT_MONO}" font-size="16">mic: muted · cam: off</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#33466B" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 10. VIM — 512x512
    # ------------------------------------------------------------------
    "vim": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0E1B15"/>
      <stop offset="100%" stop-color="#070D0A"/>
    </linearGradient>
    <radialGradient id="glowGreen" cx="0.50" cy="0.42" r="0.48">
      <stop offset="0%" stop-color="#23A55A" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#23A55A" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowGreen)"/>
    <!-- Terminal border -->
    <rect x="40" y="46" width="432" height="420" rx="28" fill="#101D16" stroke="#23A55A" stroke-width="5"/>
    <text x="72" y="88" fill="#4E8566" font-family="{FONT_MONO}" font-size="16" font-weight="bold">nvim · help-me.txt</text>
    <line x1="40" y1="104" x2="472" y2="104" stroke="#1D3828" stroke-width="2.5"/>
    <!-- Tildes -->
    <text x="70" y="146" fill="#23A55A" opacity="0.85" font-family="{FONT_MONO}" font-size="24">~</text>
    <text x="70" y="184" fill="#23A55A" opacity="0.85" font-family="{FONT_MONO}" font-size="24">~</text>
    <text x="70" y="222" fill="#23A55A" opacity="0.85" font-family="{FONT_MONO}" font-size="24">~</text>
    <text x="70" y="260" fill="#23A55A" opacity="0.85" font-family="{FONT_MONO}" font-size="24">~</text>
    <!-- Hero :q! + block cursor -->
    <text x="234" y="232" text-anchor="middle" fill="#ECFDF5" font-family="{FONT_MONO}" font-size="82" font-weight="bold">:q!</text>
    <rect x="328" y="170" width="26" height="68" rx="4" fill="#23A55A"/>
    <!-- Vim red error line -->
    <rect x="64" y="284" width="384" height="44" rx="11" fill="#2C1419" stroke="#7F1D2C" stroke-width="2"/>
    <text x="256" y="312" text-anchor="middle" fill="#FDA4AF" font-family="{FONT_MONO}" font-size="15.5" font-weight="bold">E37: No write since last change</text>
    <!-- Bottom Vim statusline -->
    <rect x="64" y="362" width="384" height="68" rx="16" fill="#183324" stroke="#23A55A" stroke-width="2.5"/>
    <text x="256" y="404" text-anchor="middle" fill="#4ADE80" font-family="{FONT_MONO}" font-size="21" font-weight="bold">-- INSERT (TRAPPED) --</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#236E43" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 11. CHILL — 512x512
    # ------------------------------------------------------------------
    "chill": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#191C36"/>
      <stop offset="100%" stop-color="#0B0D18"/>
    </linearGradient>
    <radialGradient id="glowMoon" cx="0.46" cy="0.39" r="0.42">
      <stop offset="0%" stop-color="#F5D37E" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#F5D37E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="moonGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF2C2"/>
      <stop offset="100%" stop-color="#F0BC56"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowMoon)"/>
    <!-- Twinkling stars -->
    <path d="{star4_path(106, 108, 16, 4)}" fill="#DDE4FF"/>
    <path d="{star4_path(388, 92, 14, 3.5)}" fill="#FFE38E"/>
    <circle cx="424" cy="172" r="4.5" fill="#C7D2FE"/>
    <circle cx="92" cy="238" r="4.5" fill="#9AA5FF"/>
    <circle cx="144" cy="294" r="3" fill="#CBD5E1" opacity="0.65"/>
    <!-- Crescent Moon -->
    <path d="M276 96 A106 106 0 1 0 366 254 A82 82 0 1 1 276 96 Z" fill="url(#moonGrad)"/>
    <!-- Dreamy Zzz -->
    <text x="308" y="196" fill="#B4BEFF" font-family="{FONT_SANS}" font-size="46" font-weight="bold">Z</text>
    <text x="352" y="156" fill="#818CF8" font-family="{FONT_SANS}" font-size="35" font-weight="bold">z</text>
    <text x="386" y="126" fill="#5865F2" font-family="{FONT_SANS}" font-size="26" font-weight="bold">z</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#131628" stroke="#2E3559" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F7FC" font-family="{FONT_SANS}" font-size="26" font-weight="bold">AFK / ПОТОК</text>
    <text x="256" y="437" text-anchor="middle" fill="#A4B0CE" font-family="{FONT_MONO}" font-size="16">Do Not Ping Without Memes</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#363E6B" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 12. LOFI (NEW) — 512x512
    # ------------------------------------------------------------------
    "lofi": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <clipPath id="winClip"><rect x="46" y="42" width="232" height="192" rx="22"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E1838"/>
      <stop offset="100%" stop-color="#0D0E1C"/>
    </linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0C132E"/>
      <stop offset="100%" stop-color="#1F1B4A"/>
    </linearGradient>
    <linearGradient id="lampBeam" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="warmGlow" cx="0.78" cy="0.52" r="0.46">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shadeGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FCD34D"/>
      <stop offset="100%" stop-color="#D97706"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#warmGlow)"/>
    <!-- Cozy midnight rain window -->
    <g clip-path="url(#winClip)">
      <rect x="46" y="42" width="232" height="192" fill="url(#sky)"/>
      <!-- Stars & distant crescent -->
      <circle cx="92" cy="78" r="3" fill="#E0E7FF"/>
      <circle cx="230" cy="72" r="2.5" fill="#FDE68A"/>
      <path d="M126 64 A21 21 0 1 0 144 96 A16 16 0 1 1 126 64 Z" fill="#FDE68A"/>
      <!-- Distant city skyline -->
      <rect x="46" y="182" width="54" height="52" fill="#131633"/>
      <rect x="106" y="162" width="66" height="72" fill="#161A3D"/>
      <rect x="180" y="176" width="98" height="58" fill="#121530"/>
      <!-- Tiny glowing city windows -->
      <rect x="122" y="178" width="9" height="11" rx="2" fill="#FDE68A" opacity="0.85"/>
      <rect x="142" y="194" width="9" height="11" rx="2" fill="#FDBA74" opacity="0.7"/>
      <rect x="206" y="192" width="9" height="11" rx="2" fill="#FDE68A" opacity="0.8"/>
      <rect x="66" y="198" width="8" height="10" rx="2" fill="#93C5FD" opacity="0.65"/>
      <!-- Diagonal rain streaks -->
      <g stroke="#7DD3FC" stroke-linecap="round" opacity="0.65">
        <line x1="88" y1="56" x2="72" y2="94" stroke-width="2.5"/>
        <line x1="158" y1="54" x2="138" y2="100" stroke-width="2.5"/>
        <line x1="216" y1="68" x2="196" y2="116" stroke-width="3"/>
        <line x1="114" y1="118" x2="96" y2="160" stroke-width="2.5"/>
        <line x1="184" y1="112" x2="162" y2="164" stroke-width="3"/>
        <line x1="254" y1="104" x2="234" y2="152" stroke-width="2.5"/>
        <line x1="76" y1="158" x2="58" y2="198" stroke-width="2"/>
        <line x1="242" y1="172" x2="224" y2="212" stroke-width="2.5"/>
      </g>
      <!-- Window frame crossbars -->
      <line x1="162" y1="42" x2="162" y2="234" stroke="#2D2954" stroke-width="6"/>
      <line x1="46" y1="138" x2="278" y2="138" stroke="#2D2954" stroke-width="6"/>
    </g>
    <rect x="46" y="42" width="232" height="192" rx="22" fill="none" stroke="#45407A" stroke-width="4.5"/>
    <!-- Digital clock 03:17 -->
    <rect x="302" y="42" width="166" height="64" rx="18" fill="#1A152C" stroke="#F59E0B" stroke-width="3.5"/>
    <text x="385" y="85" text-anchor="middle" fill="#FDE68A" font-family="{FONT_MONO}" font-size="32" font-weight="bold">03:17</text>
    <!-- Warm desk lamp + soft light cone -->
    <polygon points="364,188 424,188 470,340 290,340" fill="url(#lampBeam)"/>
    <path d="M432 332 L432 220 L402 174" fill="none" stroke="#94A3B8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="394" y="326" width="70" height="12" rx="6" fill="#64748B"/>
    <circle cx="392" cy="160" r="6" fill="#F59E0B"/>
    <path d="M352 192 C358 156 426 156 432 192 Z" fill="url(#shadeGrad)"/>
    <ellipse cx="392" cy="192" rx="34" ry="7" fill="#FEF3C7"/>
    <!-- Desk surface -->
    <rect x="44" y="336" width="424" height="8" rx="4" fill="#322C59"/>
    <!-- Vinyl record -->
    <circle cx="136" cy="292" r="46" fill="#0F111E" stroke="#3B366B" stroke-width="3"/>
    <circle cx="136" cy="292" r="36" fill="none" stroke="#272448" stroke-width="2"/>
    <circle cx="136" cy="292" r="26" fill="none" stroke="#272448" stroke-width="2"/>
    <circle cx="136" cy="292" r="16" fill="#F97316"/>
    <circle cx="136" cy="292" r="5" fill="#0F111E"/>
    <!-- Cozy studio headphones -->
    <path d="M238 308 L238 286 A44 44 0 0 1 326 286 L326 308" fill="none" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
    <rect x="224" y="294" width="24" height="40" rx="11" fill="#F59E0B" stroke="#1E1838" stroke-width="3"/>
    <rect x="316" y="294" width="24" height="40" rx="11" fill="#F59E0B" stroke="#1E1838" stroke-width="3"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#141328" stroke="#3D376B" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF7ED" font-family="{FONT_SANS}" font-size="27" font-weight="bold">LO-FI · 03:17</text>
    <text x="256" y="437" text-anchor="middle" fill="#FCD34D" font-family="{FONT_MONO}" font-size="16">rain · vinyl · cold coffee</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#47417D" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 13. LINUX_RICE (NEW) — 512x512
    # ------------------------------------------------------------------
    "linux_rice": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0D1628"/>
      <stop offset="100%" stop-color="#070B14"/>
    </linearGradient>
    <radialGradient id="glowCyan" cx="0.30" cy="0.36" r="0.52">
      <stop offset="0%" stop-color="#00D4FF" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#00D4FF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="archPrism" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#67E8F9"/>
      <stop offset="50%" stop-color="#0EA5E9"/>
      <stop offset="100%" stop-color="#2563EB"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowCyan)"/>
    <!-- Top Waybar strip -->
    <rect x="44" y="44" width="424" height="36" rx="12" fill="#0F1A2E" stroke="#1E3A63" stroke-width="2.5"/>
    <rect x="54" y="52" width="26" height="20" rx="6" fill="#0EA5E9"/>
    <text x="67" y="67" text-anchor="middle" fill="#06101E" font-family="{FONT_MONO}" font-size="13" font-weight="bold">1</text>
    <rect x="86" y="52" width="24" height="20" rx="6" fill="#1A2942"/>
    <text x="98" y="67" text-anchor="middle" fill="#7FA4D8" font-family="{FONT_MONO}" font-size="13">2</text>
    <text x="256" y="67" text-anchor="middle" fill="#BAE6FD" font-family="{FONT_MONO}" font-size="14" font-weight="bold">cachyos · hyprland</text>
    <circle cx="446" cy="62" r="6" fill="#22C55E"/>
    <!-- Left Tiling Pane: Arch/CachyOS crystal + fastfetch -->
    <rect x="44" y="94" width="194" height="248" rx="18" fill="#0B1424" stroke="#38BDF8" stroke-width="3.5"/>
    <!-- Crisp geometric Arch-inspired crystal logo -->
    <path d="M141 118 L186 218 L161 218 L149 188 L133 188 L121 218 L96 218 Z" fill="url(#archPrism)"/>
    <polygon points="141,144 150,168 132,168" fill="#0B1424"/>
    <polygon points="141,118 164,168 141,158" fill="#A5F3FC" opacity="0.45"/>
    <!-- Mini fastfetch lines & palette dots -->
    <text x="64" y="254" fill="#38BDF8" font-family="{FONT_MONO}" font-size="14" font-weight="bold">os</text>
    <text x="98" y="254" fill="#E2E8F0" font-family="{FONT_MONO}" font-size="14">cachyos</text>
    <text x="64" y="278" fill="#38BDF8" font-family="{FONT_MONO}" font-size="14" font-weight="bold">wm</text>
    <text x="98" y="278" fill="#E2E8F0" font-family="{FONT_MONO}" font-size="14">hyprland</text>
    <!-- Fastfetch color swatches -->
    <circle cx="72" cy="312" r="7.5" fill="#EF4444"/>
    <circle cx="96" cy="312" r="7.5" fill="#F59E0B"/>
    <circle cx="120" cy="312" r="7.5" fill="#22C55E"/>
    <circle cx="144" cy="312" r="7.5" fill="#06B6D4"/>
    <circle cx="168" cy="312" r="7.5" fill="#3B82F6"/>
    <circle cx="192" cy="312" r="7.5" fill="#A855F7"/>
    <!-- Right Top Tiling Pane: hyprland.conf -->
    <rect x="252" y="94" width="216" height="128" rx="18" fill="#0B1424" stroke="#2563EB" stroke-width="3"/>
    <text x="270" y="122" fill="#7DD3FC" font-family="{FONT_MONO}" font-size="14" font-weight="bold">hyprland.conf</text>
    <line x1="252" y1="134" x2="468" y2="134" stroke="#1B2E4E" stroke-width="2"/>
    <text x="270" y="160" fill="#F87171" font-family="{FONT_MONO}" font-size="14">- font_size = 11</text>
    <text x="270" y="184" fill="#4ADE80" font-family="{FONT_MONO}" font-size="14">+ font_size = 12</text>
    <text x="287" y="208" fill="#93C5FD" font-family="{FONT_MONO}" font-size="14">blur = true</text>
    <!-- Right Bottom Tiling Pane: error toast -->
    <rect x="252" y="236" width="216" height="106" rx="18" fill="#1F1119" stroke="#EF4444" stroke-width="3"/>
    <text x="270" y="268" fill="#F87171" font-family="{FONT_MONO}" font-size="15" font-weight="bold">ERR: reload fail</text>
    <text x="270" y="294" fill="#FCA5A5" font-family="{FONT_MONO}" font-size="14">kernel panic (1px)</text>
    <text x="270" y="320" fill="#94A3B8" font-family="{FONT_MONO}" font-size="13.5">&gt; pacman -Syu...</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#0C1526" stroke="#1E4B7A" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F0F9FF" font-family="{FONT_SANS}" font-size="27" font-weight="bold">CONFIG BROKE</text>
    <text x="256" y="437" text-anchor="middle" fill="#38BDF8" font-family="{FONT_MONO}" font-size="15.5">1px font tweak -&gt; rebuild kernel</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#255D96" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 14. GAMING (NEW) — 512x512
    # ------------------------------------------------------------------
    "gaming": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#221133"/>
      <stop offset="100%" stop-color="#0B0B17"/>
    </linearGradient>
    <radialGradient id="glowMagenta" cx="0.24" cy="0.34" r="0.50">
      <stop offset="0%" stop-color="#EC4899" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#EC4899" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowCyan" cx="0.78" cy="0.40" r="0.48">
      <stop offset="0%" stop-color="#06B6D4" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="monitorGlow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#EC4899"/>
      <stop offset="50%" stop-color="#8B5CF6"/>
      <stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient>
    <linearGradient id="padFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#292B4D"/>
      <stop offset="100%" stop-color="#14162B"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#glowMagenta)"/>
    <rect width="512" height="512" fill="url(#glowCyan)"/>
    <!-- Ambient monitor rim glow along top -->
    <rect x="64" y="42" width="384" height="10" rx="5" fill="url(#monitorGlow)" opacity="0.85"/>
    <!-- 04:40 late-night clock badge -->
    <rect x="46" y="72" width="160" height="58" rx="17" fill="#1B1026" stroke="#F43F5E" stroke-width="3.5"/>
    <text x="126" y="112" text-anchor="middle" fill="#FDA4AF" font-family="{FONT_MONO}" font-size="31" font-weight="bold">04:40</text>
    <!-- Ranked queue chip -->
    <rect x="330" y="72" width="136" height="58" rx="17" fill="#131B33" stroke="#22D3EE" stroke-width="3"/>
    <text x="398" y="109" text-anchor="middle" fill="#67E8F9" font-family="{FONT_MONO}" font-size="22" font-weight="bold">RANKED</text>
    <!-- Hero Modern Game Controller -->
    <path d="M168 176 L344 176 C378 176 404 202 414 238 L428 294 C434 318 416 338 394 334 C374 330 356 308 336 286 L176 286 C156 308 138 330 118 334 C96 338 78 318 84 294 L98 238 C108 202 134 176 168 176 Z"
          fill="url(#padFill)" stroke="url(#monitorGlow)" stroke-width="5" stroke-linejoin="round"/>
    <!-- Center glowing LED bar -->
    <rect x="224" y="192" width="64" height="8" rx="4" fill="url(#monitorGlow)"/>
    <!-- Left cyan D-pad -->
    <rect x="148" y="212" width="16" height="48" rx="5" fill="#22D3EE"/>
    <rect x="132" y="228" width="48" height="16" rx="5" fill="#22D3EE"/>
    <!-- Right neon action buttons -->
    <circle cx="356" cy="216" r="10" fill="#4ADE80"/>
    <circle cx="380" cy="236" r="10" fill="#F43F5E"/>
    <circle cx="356" cy="256" r="10" fill="#38BDF8"/>
    <circle cx="332" cy="236" r="10" fill="#C084FC"/>
    <!-- Twin thumbsticks -->
    <circle cx="212" cy="260" r="18" fill="#0E1020" stroke="#64748B" stroke-width="3.5"/>
    <circle cx="212" cy="260" r="8" fill="#38BDF8" opacity="0.6"/>
    <circle cx="300" cy="260" r="18" fill="#0E1020" stroke="#64748B" stroke-width="3.5"/>
    <circle cx="300" cy="260" r="8" fill="#EC4899" opacity="0.6"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#151026" stroke="#53256B" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF1F2" font-family="{FONT_SANS}" font-size="28" font-weight="bold">1 MORE WIN</text>
    <text x="256" y="437" text-anchor="middle" fill="#F9A8D4" font-family="{FONT_MONO}" font-size="16">04:40 · since 22:00 · party 1/5</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#632B80" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 15. LIMIT_BUG (v2.1 HERO PRESET «Жук-лимитоед») — 512x512
    # ------------------------------------------------------------------
    "limit_bug": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#281024"/>
      <stop offset="55%" stop-color="#150B1C"/>
      <stop offset="100%" stop-color="#090812"/>
    </linearGradient>
    <radialGradient id="warnGlow" cx="0.58" cy="0.42" r="0.52">
      <stop offset="0%" stop-color="#F43F5E" stop-opacity="0.44"/>
      <stop offset="55%" stop-color="#F97316" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#F43F5E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="shieldGlow" cx="0.20" cy="0.48" r="0.34">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cyberShell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FB7185"/>
      <stop offset="45%" stop-color="#E11D48"/>
      <stop offset="100%" stop-color="#7E22CE"/>
    </linearGradient>
    <linearGradient id="quotaSliver" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#EF4444"/>
      <stop offset="100%" stop-color="#FDE047"/>
    </linearGradient>
    <linearGradient id="shieldRim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#67E8F9"/>
      <stop offset="100%" stop-color="#3B82F6"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#warnGlow)"/>
    <rect width="512" height="512" fill="url(#shieldGlow)"/>
    <!-- QUOTA: 3% Energy Bar Panel -->
    <rect x="44" y="44" width="424" height="100" rx="22" fill="#160D1E" stroke="#F43F5E" stroke-width="3.5"/>
    <circle cx="74" cy="73" r="8" fill="#EF4444"/>
    <text x="94" y="81" fill="#FFF1F2" font-family="{FONT_MONO}" font-size="23" font-weight="bold">QUOTA: 3%</text>
    <rect x="336" y="57" width="112" height="30" rx="10" fill="#3B0D1E" stroke="#FB7185" stroke-width="2"/>
    <text x="392" y="77" text-anchor="middle" fill="#FDE047" font-family="{FONT_MONO}" font-size="14.5" font-weight="bold">CRITICAL!</text>
    <!-- Energy Meter Track -->
    <rect x="66" y="98" width="380" height="28" rx="10" fill="#0B0712" stroke="#4C1D3D" stroke-width="2.5"/>
    <!-- Remaining 3% glowing sliver -->
    <rect x="71" y="103" width="26" height="18" rx="6" fill="url(#quotaSliver)"/>
    <!-- Depleted ghost segments -->
    <rect x="105" y="104" width="38" height="16" rx="4" fill="#23142E"/>
    <rect x="151" y="104" width="38" height="16" rx="4" fill="#23142E"/>
    <rect x="197" y="104" width="38" height="16" rx="4" fill="#23142E"/>
    <!-- Chomped bite mark crater from below on the energy bar -->
    <path d="M234 132 L248 107 L262 118 L276 103 L292 116 L305 106 L318 132 Z" fill="#160D1E"/>
    <path d="M236 126 L248 107 L262 118 L276 103 L292 116 L305 106 L316 126" fill="none" stroke="#FACC15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Flying chomped token crumbs / sparks -->
    <rect x="222" y="132" width="10" height="10" rx="2.5" fill="#FDE047" transform="rotate(18 227 137)"/>
    <rect x="320" y="128" width="9" height="9" rx="2" fill="#22D3EE" transform="rotate(-24 324 132)"/>
    <path d="{star4_path(212, 120, 11, 2.8)}" fill="#FDE047"/>
    <!-- Tiny Protective Cyber-Shield guarding the last 3% -->
    <path d="M104 182 L148 198 L148 234 C148 264 127 283 104 294 C81 283 60 264 60 234 L60 198 Z"
          fill="#0E223A" stroke="url(#shieldRim)" stroke-width="4.5" stroke-linejoin="round"/>
    <!-- Shield inner emblem (lock/stop bolt) + deflection arc -->
    <path d="M104 204 L104 242" stroke="#67E8F9" stroke-width="9" stroke-linecap="round"/>
    <circle cx="104" cy="260" r="5.5" fill="#67E8F9"/>
    <path d="M164 188 Q182 238 164 288" fill="none" stroke="#38BDF8" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/>
    <!-- Stylized Glowing Neon Cyber-Beetle chomping the bar -->
    <g transform="translate(314, 242) rotate(-22)">
      <!-- Cyber-antennae -->
      <path d="M-18 -76 Q-46 -110 -70 -106 M18 -76 Q46 -110 70 -106" fill="none" stroke="#22D3EE" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="-70" cy="-106" r="6" fill="#67E8F9"/>
      <circle cx="70" cy="-106" r="6" fill="#67E8F9"/>
      <!-- Mechanical jointed legs -->
      <path d="M-58 -24 L-96 -42 L-112 -24 M-64 12 L-110 12 M-56 46 L-90 62 L-100 76" fill="none" stroke="#FB7185" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M58 -24 L96 -42 L112 -24 M64 12 L110 12 M56 46 L90 62 L100 76" fill="none" stroke="#FB7185" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Glowing neon mandibles chomping a quota energy cube -->
      <rect x="-13" y="-122" width="26" height="18" rx="5" fill="#FDE047" stroke="#EF4444" stroke-width="2.5"/>
      <path d="M-15 -74 C-44 -94 -40 -126 -10 -134 C-18 -114 -16 -98 -6 -80 Z" fill="#FACC15" stroke="#FEF08A" stroke-width="2.5"/>
      <path d="M15 -74 C44 -94 40 -126 10 -134 C18 -114 16 -98 6 -80 Z" fill="#FACC15" stroke="#FEF08A" stroke-width="2.5"/>
      <!-- Beetle armored head + fierce glowing eyes -->
      <ellipse cx="0" cy="-60" rx="35" ry="25" fill="#2A1033" stroke="#FB7185" stroke-width="4"/>
      <ellipse cx="-15" cy="-66" rx="9" ry="5.5" fill="#FDE047"/>
      <ellipse cx="15" cy="-66" rx="9" ry="5.5" fill="#FDE047"/>
      <!-- Iridescent cyber-carapace -->
      <ellipse cx="0" cy="12" rx="64" ry="74" fill="url(#cyberShell)" stroke="#FDA4AF" stroke-width="4.5"/>
      <line x1="0" y1="-42" x2="0" y2="84" stroke="#1A0921" stroke-width="6" stroke-linecap="round"/>
      <!-- Glowing neon cyan circuit traces on elytra -->
      <path d="M-20 -18 L-38 -2 L-38 30 L-22 46" fill="none" stroke="#67E8F9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="-20" cy="-18" r="4.5" fill="#FDE047"/>
      <circle cx="-22" cy="46" r="4.5" fill="#67E8F9"/>
      <path d="M20 -18 L38 -2 L38 30 L22 46" fill="none" stroke="#67E8F9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="20" cy="-18" r="4.5" fill="#FDE047"/>
      <circle cx="22" cy="46" r="4.5" fill="#67E8F9"/>
    </g>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#170E20" stroke="#7A2048" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF1F2" font-family="{FONT_SANS}" font-size="27" font-weight="bold">НЕ ЕШЬ ЛИМИТЫ</text>
    <text x="256" y="437" text-anchor="middle" fill="#FDE047" font-family="{FONT_MONO}" font-size="15.5">QUOTA: 3% · жук-лимитоед рядом</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#88234E" stroke-width="3" opacity="0.7"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 16. SWARM_AGENTS («Рой агентов (/swarm)») — 512x512
    # ------------------------------------------------------------------
    "swarm_agents": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111938"/>
      <stop offset="100%" stop-color="#080B16"/>
    </linearGradient>
    <radialGradient id="hubGlow" cx="0.50" cy="0.46" r="0.46">
      <stop offset="0%" stop-color="#6366F1" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#22D3EE" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#hubGlow)"/>
    <!-- Top left /swarm badge -->
    <rect x="44" y="42" width="166" height="44" rx="14" fill="#121A36" stroke="#6366F1" stroke-width="3"/>
    <text x="127" y="70" text-anchor="middle" fill="#C7D2FE" font-family="{FONT_MONO}" font-size="17" font-weight="bold">/swarm · 5/5</text>
    <!-- Top right status pill: В ДУШЕ · AFK -->
    <rect x="224" y="42" width="244" height="44" rx="14" fill="#0E2338" stroke="#22D3EE" stroke-width="3"/>
    <path d="M250 54 C256 62 259 66 259 70 A9 9 0 1 1 241 70 C241 66 244 62 250 54 Z" fill="#38BDF8"/>
    <text x="358" y="71" text-anchor="middle" fill="#E0F2FE" font-family="{FONT_SANS}" font-size="19" font-weight="bold">В ДУШЕ · AFK</text>
    <!-- Outer neural mesh ring -->
    <polygon points="256,122 414,158 404,304 108,304 98,158" fill="none" stroke="#334882" stroke-width="2.5" stroke-dasharray="7 6"/>
    <!-- High-speed beams from 5 nodes to Central Board -->
    <line x1="256" y1="122" x2="256" y2="188" stroke="#818CF8" stroke-width="4"/>
    <line x1="98" y1="158" x2="176" y2="212" stroke="#C084FC" stroke-width="4"/>
    <line x1="414" y1="158" x2="336" y2="212" stroke="#FB923C" stroke-width="4"/>
    <line x1="108" y1="304" x2="176" y2="262" stroke="#34D399" stroke-width="4"/>
    <line x1="404" y1="304" x2="336" y2="262" stroke="#FACC15" stroke-width="4"/>
    <!-- Traveling packet pulses -->
    <circle cx="142" cy="188" r="5" fill="#F5D0FE"/>
    <circle cx="370" cy="188" r="5" fill="#FED7AA"/>
    <circle cx="146" cy="280" r="5" fill="#A7F3D0"/>
    <circle cx="366" cy="280" r="5" fill="#FEF08A"/>
    <!-- Central Shared Message Board -->
    <rect x="176" y="186" width="160" height="100" rx="18" fill="#101833" stroke="#818CF8" stroke-width="4"/>
    <text x="196" y="213" fill="#A5B4FC" font-family="{FONT_MONO}" font-size="13.5" font-weight="bold">BOARD · LIVE</text>
    <circle cx="314" cy="208" r="5.5" fill="#22C55E"/>
    <line x1="176" y1="224" x2="336" y2="224" stroke="#263566" stroke-width="2"/>
    <rect x="196" y="236" width="104" height="10" rx="5" fill="#38BDF8"/>
    <rect x="196" y="253" width="120" height="10" rx="5" fill="#C084FC"/>
    <rect x="196" y="270" width="84" height="9" rx="4.5" fill="#34D399"/>
    <!-- 5 Glowing AI Agent Nodes working furiously -->
    <!-- Node 1: Top Center (Coordinator/Arch) -->
    <circle cx="256" cy="122" r="28" fill="#17234D" stroke="#60A5FA" stroke-width="4"/>
    <path d="{star4_path(256, 122, 16, 4)}" fill="#93C5FD"/>
    <!-- Node 2: Top Left (UI/Art) -->
    <circle cx="98" cy="158" r="28" fill="#26153D" stroke="#C084FC" stroke-width="4"/>
    <path d="{star4_path(98, 158, 15, 3.8)}" fill="#E9D5FF"/>
    <path d="{star4_path(62, 134, 9, 2.5)}" fill="#C084FC"/>
    <!-- Node 3: Top Right (Rust Core) -->
    <circle cx="414" cy="158" r="28" fill="#331A12" stroke="#FB923C" stroke-width="4"/>
    <path d="{star4_path(414, 158, 15, 3.8)}" fill="#FED7AA"/>
    <path d="{star4_path(450, 134, 9, 2.5)}" fill="#FB923C"/>
    <!-- Node 4: Bottom Left (QA Verifier) -->
    <circle cx="108" cy="304" r="28" fill="#0F2B24" stroke="#34D399" stroke-width="4"/>
    <path d="M97 304 L105 312 L120 295" fill="none" stroke="#A7F3D0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Node 5: Bottom Right (Docs/Web) -->
    <circle cx="404" cy="304" r="28" fill="#30240E" stroke="#FACC15" stroke-width="4"/>
    <path d="{star4_path(404, 304, 15, 3.8)}" fill="#FEF08A"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#10162D" stroke="#2F4278" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F5F8FF" font-family="{FONT_SANS}" font-size="26" font-weight="bold">РОЙ АГЕНТОВ (/SWARM)</text>
    <text x="256" y="437" text-anchor="middle" fill="#7DD3FC" font-family="{FONT_MONO}" font-size="15.5">5 нейросетей спорят · я в душе</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#3A5091" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 17. TOKENS_BURN («Сжигаю токены») — 512x512
    # ------------------------------------------------------------------
    "tokens_burn": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#261224"/>
      <stop offset="55%" stop-color="#170D19"/>
      <stop offset="100%" stop-color="#0B0910"/>
    </linearGradient>
    <radialGradient id="fireHalo" cx="0.50" cy="0.48" r="0.48">
      <stop offset="0%" stop-color="#F97316" stop-opacity="0.44"/>
      <stop offset="55%" stop-color="#A855F7" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="outerFlame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FDBA74"/>
      <stop offset="45%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#DC2626"/>
    </linearGradient>
    <linearGradient id="violetFlame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E879F9"/>
      <stop offset="100%" stop-color="#7E22CE"/>
    </linearGradient>
    <linearGradient id="ctxFill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#A855F7"/>
      <stop offset="55%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#FDE047"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#fireHalo)"/>
    <!-- Top 2M TOKENS badge -->
    <rect x="132" y="42" width="248" height="54" rx="17" fill="#211124" stroke="#F97316" stroke-width="3.5"/>
    <text x="256" y="78" text-anchor="middle" fill="#FDE68A" font-family="{FONT_MONO}" font-size="27" font-weight="bold">2M TOKENS</text>
    <!-- Violet AI plasma side tongues -->
    <path d="M188 292 C148 256 152 198 184 162 C180 194 196 212 212 222 Z" fill="url(#violetFlame)" opacity="0.82"/>
    <path d="M324 292 C364 256 360 198 328 162 C332 194 316 212 300 222 Z" fill="url(#violetFlame)" opacity="0.82"/>
    <!-- Roaring Main Bonfire Flame -->
    <path d="M256 106 C296 154 342 188 338 244 C335 282 302 308 256 308 C210 308 177 282 174 244 C170 202 198 172 218 144 C218 170 228 182 238 184 C232 152 242 128 256 106 Z"
          fill="url(#outerFlame)"/>
    <!-- Bright Golden-White Inner Core Flame -->
    <path d="M256 176 C279 204 298 224 296 256 C295 280 278 298 256 298 C234 298 217 280 216 256 C215 228 236 206 256 176 Z"
          fill="#FEF08A"/>
    <ellipse cx="256" cy="272" rx="22" ry="26" fill="#FFFBEB"/>
    <!-- Warm Amber & Violet Digital Sparks -->
    <path d="{star4_path(134, 152, 16, 4)}" fill="#C084FC"/>
    <path d="{star4_path(382, 144, 18, 4.5)}" fill="#FDE047"/>
    <path d="{star4_path(162, 114, 10, 2.5)}" fill="#FDBA74"/>
    <path d="{star4_path(346, 112, 11, 2.8)}" fill="#E879F9"/>
    <rect x="108" y="206" width="12" height="12" rx="3" fill="#F97316" transform="rotate(24 114 212)"/>
    <rect x="392" y="198" width="12" height="12" rx="3" fill="#A855F7" transform="rotate(-18 398 204)"/>
    <!-- Crisscrossed Context Bar "Logs" at base of bonfire -->
    <g transform="translate(256, 304) rotate(-11)">
      <rect x="-152" y="-16" width="304" height="32" rx="11" fill="#1D1228" stroke="#A855F7" stroke-width="3"/>
      <rect x="-142" y="-8" width="216" height="16" rx="6" fill="url(#ctxFill)"/>
    </g>
    <g transform="translate(256, 308) rotate(11)">
      <rect x="-152" y="-16" width="304" height="32" rx="11" fill="#24131A" stroke="#F97316" stroke-width="3"/>
      <rect x="-142" y="-8" width="248" height="16" rx="6" fill="url(#ctxFill)"/>
    </g>
    <!-- Front Glowing Context Meter Pill -->
    <rect x="138" y="298" width="236" height="36" rx="12" fill="#1B101E" stroke="#FDE047" stroke-width="3"/>
    <text x="256" y="322" text-anchor="middle" fill="#FEF9C3" font-family="{FONT_MONO}" font-size="16" font-weight="bold">error.log · 1,998,400</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#1A101D" stroke="#6E3249" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF7ED" font-family="{FONT_SANS}" font-size="27" font-weight="bold">СЖИГАЮ ТОКЕНЫ</text>
    <text x="256" y="437" text-anchor="middle" fill="#FDBA74" font-family="{FONT_MONO}" font-size="15.5">2M TOKENS · полет дорогой</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#7C3852" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 18. DUCT_TAPE («Работает — не трогай») — 512x512
    # ------------------------------------------------------------------
    "duct_tape": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#172030"/>
      <stop offset="100%" stop-color="#0A0D14"/>
    </linearGradient>
    <radialGradient id="crackGlow" cx="0.50" cy="0.44" r="0.38">
      <stop offset="0%" stop-color="#F97316" stop-opacity="0.42"/>
      <stop offset="60%" stop-color="#EF4444" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#EF4444" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tapeSilver1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="48%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#94A3B8"/>
    </linearGradient>
    <linearGradient id="tapeSilver2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="50%" stop-color="#B8C4D4"/>
      <stop offset="100%" stop-color="#7E8C9F"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#crackGlow)"/>
    <!-- Top legacy warning tag: КОСТЫЛЬ 2019 -->
    <rect x="128" y="42" width="256" height="50" rx="15" fill="#231910" stroke="#F59E0B" stroke-width="3.5"/>
    <text x="256" y="75" text-anchor="middle" fill="#FDE047" font-family="{FONT_MONO}" font-size="22" font-weight="bold">КОСТЫЛЬ 2019</text>
    <!-- Left Glowing Server Block -->
    <g transform="translate(150, 224) rotate(-3)">
      <rect x="-98" y="-106" width="192" height="212" rx="20" fill="#121A2A" stroke="#38BDF8" stroke-width="3.5"/>
      <rect x="-76" y="-80" width="148" height="28" rx="8" fill="#1A263D"/>
      <circle cx="-56" cy="-66" r="6" fill="#22C55E"/>
      <circle cx="-36" cy="-66" r="6" fill="#38BDF8"/>
      <rect x="-76" y="-36" width="148" height="28" rx="8" fill="#1A263D"/>
      <circle cx="-56" cy="-22" r="6" fill="#22C55E"/>
      <circle cx="-36" cy="-22" r="6" fill="#F59E0B"/>
      <rect x="-76" y="8" width="148" height="28" rx="8" fill="#1A263D"/>
      <text x="-4" y="84" text-anchor="middle" fill="#93C5FD" font-family="{FONT_MONO}" font-size="18" font-weight="bold">AUTH-SRV</text>
    </g>
    <!-- Right Glowing Server Block -->
    <g transform="translate(362, 224) rotate(3)">
      <rect x="-94" y="-106" width="192" height="212" rx="20" fill="#121A2A" stroke="#38BDF8" stroke-width="3.5"/>
      <rect x="-72" y="-80" width="148" height="28" rx="8" fill="#1A263D"/>
      <circle cx="52" cy="-66" r="6" fill="#22C55E"/>
      <circle cx="32" cy="-66" r="6" fill="#38BDF8"/>
      <rect x="-72" y="-36" width="148" height="28" rx="8" fill="#1A263D"/>
      <circle cx="52" cy="-22" r="6" fill="#EF4444"/>
      <circle cx="32" cy="-22" r="6" fill="#F59E0B"/>
      <rect x="-72" y="8" width="148" height="28" rx="8" fill="#1A263D"/>
      <text x="4" y="84" text-anchor="middle" fill="#93C5FD" font-family="{FONT_MONO}" font-size="18" font-weight="bold">PROD-DB</text>
    </g>
    <!-- Glowing red/amber crisis fracture & sparks between blocks -->
    <path d="M256 122 L248 168 L264 214 L247 268 L258 326" fill="none" stroke="#FDE047" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="{star4_path(256, 146, 13, 3.5)}" fill="#FB923C"/>
    <path d="{star4_path(254, 304, 13, 3.5)}" fill="#FDE047"/>
    <!-- Silver Criss-Cross Duct Tape Strip #1 -->
    <g transform="translate(256, 218) rotate(-23)">
      <path d="M-116 -22 L116 -22 L110 -11 L118 0 L110 11 L116 22 L-116 22 L-110 11 L-118 0 L-110 -11 Z"
            fill="url(#tapeSilver2)" stroke="#475569" stroke-width="2.5"/>
      <line x1="-102" y1="-8" x2="102" y2="-8" stroke="#F8FAFC" stroke-width="2" opacity="0.65"/>
      <line x1="-102" y1="7" x2="102" y2="7" stroke="#64748B" stroke-width="1.5" opacity="0.45"/>
    </g>
    <!-- Silver Criss-Cross Duct Tape Strip #2 -->
    <g transform="translate(256, 224) rotate(22)">
      <path d="M-116 -22 L116 -22 L110 -11 L118 0 L110 11 L116 22 L-116 22 L-110 11 L-118 0 L-110 -11 Z"
            fill="url(#tapeSilver1)" stroke="#334155" stroke-width="2.5"/>
      <line x1="-102" y1="-9" x2="102" y2="-9" stroke="#FFFFFF" stroke-width="2.5" opacity="0.75"/>
      <line x1="-102" y1="6" x2="102" y2="6" stroke="#64748B" stroke-width="1.5" opacity="0.45"/>
    </g>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#121824" stroke="#364863" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F8FAFC" font-family="{FONT_SANS}" font-size="25" font-weight="bold">РАБОТАЕТ — НЕ ТРОГАЙ</text>
    <text x="256" y="437" text-anchor="middle" fill="#FCD34D" font-family="{FONT_MONO}" font-size="15.5">КОСТЫЛЬ 2019 · держится на скотче</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#3E5270" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 19. GIT_BLAME («git blame — это я») — 512x512
    # ------------------------------------------------------------------
    "git_blame": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <clipPath id="mirrorClip"><circle cx="372" cy="182" r="68"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A162B"/>
      <stop offset="100%" stop-color="#0A0C14"/>
    </linearGradient>
    <linearGradient id="spotBeam" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0%" stop-color="#FDE047" stop-opacity="0.48"/>
      <stop offset="65%" stop-color="#F59E0B" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#FDE047" stop-opacity="0.06"/>
    </linearGradient>
    <radialGradient id="mirrorHalo" cx="0.73" cy="0.36" r="0.34">
      <stop offset="0%" stop-color="#F43F5E" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#F43F5E" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#mirrorHalo)"/>
    <!-- Left Code Diff Panel -->
    <rect x="42" y="52" width="196" height="278" rx="20" fill="#101524" stroke="#334155" stroke-width="3.5"/>
    <circle cx="68" cy="80" r="6.5" fill="#EF4444"/>
    <circle cx="88" cy="80" r="6.5" fill="#F59E0B"/>
    <circle cx="108" cy="80" r="6.5" fill="#22C55E"/>
    <text x="128" y="85" fill="#94A3B8" font-family="{FONT_MONO}" font-size="13.5" font-weight="bold">git blame</text>
    <line x1="42" y1="100" x2="238" y2="100" stroke="#1E293B" stroke-width="2"/>
    <text x="58" y="130" fill="#64748B" font-family="{FONT_MONO}" font-size="13.5">41 fn auth() &#123;</text>
    <!-- Highlighted Broken Blame Diff Line -->
    <rect x="52" y="148" width="176" height="58" rx="11" fill="#3B1222" stroke="#FACC15" stroke-width="3"/>
    <text x="62" y="172" fill="#FDA4AF" font-family="{FONT_MONO}" font-size="13.5" font-weight="bold">- // TODO: ужас</text>
    <text x="62" y="194" fill="#FDE047" font-family="{FONT_MONO}" font-size="13.5" font-weight="bold">- return true;</text>
    <text x="58" y="236" fill="#64748B" font-family="{FONT_MONO}" font-size="13.5">44 &#125; // WTF?!</text>
    <rect x="58" y="262" width="132" height="10" rx="5" fill="#1E293B"/>
    <rect x="58" y="284" width="102" height="10" rx="5" fill="#1E293B"/>
    <!-- Dramatic Spotlight Beam pointing from diff right at the mirror -->
    <polygon points="228,158 372,106 372,258 228,196" fill="url(#spotBeam)"/>
    <!-- Shocked Mirror Avatar -->
    <circle cx="372" cy="182" r="72" fill="#19233C" stroke="#FDE047" stroke-width="5.5"/>
    <g clip-path="url(#mirrorClip)">
      <!-- Subtle mirror glass reflection sheen -->
      <polygon points="310,110 342,110 416,254 384,254" fill="#FFFFFF" opacity="0.07"/>
      <!-- Hoodie shoulders -->
      <ellipse cx="372" cy="248" rx="56" ry="34" fill="#4F46E5"/>
      <!-- Avatar head -->
      <circle cx="372" cy="178" r="38" fill="#FDBA74"/>
      <!-- Stylized hair tuft -->
      <path d="M336 164 C340 134 404 134 408 164 C394 148 352 148 336 164 Z" fill="#1E1B4B"/>
      <!-- Wide shocked eyes staring back at git blame -->
      <circle cx="356" cy="176" r="11.5" fill="#FFFFFF"/>
      <circle cx="388" cy="176" r="11.5" fill="#FFFFFF"/>
      <circle cx="353" cy="176" r="4.5" fill="#0F172A"/>
      <circle cx="385" cy="176" r="4.5" fill="#0F172A"/>
      <!-- Raised shocked eyebrows -->
      <path d="M344 159 Q356 152 366 159 M378 159 Q388 152 400 159" fill="none" stroke="#1E1B4B" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Shocked gasped mouth -->
      <ellipse cx="372" cy="200" rx="7.5" ry="9.5" fill="#1E1B4B"/>
      <!-- Cold sweat droplet -->
      <path d="M416 156 C421 164 423 168 423 172 A7 7 0 1 1 409 172 C409 168 411 164 416 156 Z" fill="#38BDF8"/>
    </g>
    <!-- AUTHOR: YOU nameplate -->
    <rect x="272" y="274" width="196" height="54" rx="16" fill="#2B121E" stroke="#F43F5E" stroke-width="3.5"/>
    <text x="370" y="309" text-anchor="middle" fill="#FFE4E6" font-family="{FONT_MONO}" font-size="21" font-weight="bold">AUTHOR: YOU</text>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#131526" stroke="#4D2942" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F8FAFC" font-family="{FONT_SANS}" font-size="27" font-weight="bold">GIT BLAME — ЭТО Я</text>
    <text x="256" y="437" text-anchor="middle" fill="#FDA4AF" font-family="{FONT_MONO}" font-size="16">AUTHOR: YOU · месяц назад</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#5E304C" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 20. COPYPASTE («Сеньор Копипастер») — 512x512
    # ------------------------------------------------------------------
    "copypaste": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#271A0C"/>
      <stop offset="100%" stop-color="#0D0B12"/>
    </linearGradient>
    <radialGradient id="goldHalo" cx="0.50" cy="0.44" r="0.50">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.40"/>
      <stop offset="60%" stop-color="#D97706" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldSkirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#D97706"/>
      <stop offset="100%" stop-color="#78350F"/>
    </linearGradient>
    <linearGradient id="goldFace" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4A2C0D"/>
      <stop offset="50%" stop-color="#2E1A08"/>
      <stop offset="100%" stop-color="#1E1106"/>
    </linearGradient>
    <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF08A"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#goldHalo)"/>
    <!-- Top Stack Overflow accepted chip -->
    <rect x="122" y="44" width="268" height="46" rx="14" fill="#23170B" stroke="#F59E0B" stroke-width="3"/>
    <circle cx="150" cy="67" r="8" fill="#22C55E"/>
    <text x="268" y="73" text-anchor="middle" fill="#FDE68A" font-family="{FONT_MONO}" font-size="16.5" font-weight="bold">ACCEPTED · +1420</text>
    <!-- High-Voltage Lightning Arc bridging Ctrl+C and Ctrl+V -->
    <path d="M142 182 L180 134 L208 148 L256 108 L304 148 L332 134 L370 182"
          fill="none" stroke="#F59E0B" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"/>
    <path d="M142 182 L180 134 L208 148 L256 108 L304 148 L332 134 L370 182"
          fill="none" stroke="#FEF08A" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M164 158 L214 128 L256 140 L298 124 L348 158"
          fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <path d="{star4_path(256, 108, 15, 3.8)}" fill="#FFFBEB"/>
    <path d="{star4_path(112, 146, 13, 3.2)}" fill="#FDE047"/>
    <path d="{star4_path(400, 146, 13, 3.2)}" fill="#FDE047"/>
    <!-- Left 3D Golden Mechanical Keycap: Ctrl+C -->
    <rect x="46" y="196" width="190" height="126" rx="24" fill="url(#goldSkirt)" stroke="#92400E" stroke-width="3"/>
    <rect x="46" y="180" width="190" height="118" rx="24" fill="url(#goldFace)" stroke="url(#goldRim)" stroke-width="5"/>
    <rect x="62" y="194" width="158" height="90" rx="16" fill="none" stroke="#FDE68A" stroke-width="1.8" opacity="0.38"/>
    <text x="141" y="251" text-anchor="middle" fill="#FEF9C3" font-family="{FONT_SANS}" font-size="35" font-weight="bold">Ctrl+C</text>
    <!-- Right 3D Golden Mechanical Keycap: Ctrl+V -->
    <rect x="276" y="196" width="190" height="126" rx="24" fill="url(#goldSkirt)" stroke="#92400E" stroke-width="3"/>
    <rect x="276" y="180" width="190" height="118" rx="24" fill="url(#goldFace)" stroke="url(#goldRim)" stroke-width="5"/>
    <rect x="292" y="194" width="158" height="90" rx="16" fill="none" stroke="#FDE68A" stroke-width="1.8" opacity="0.38"/>
    <text x="371" y="251" text-anchor="middle" fill="#FEF9C3" font-family="{FONT_SANS}" font-size="35" font-weight="bold">Ctrl+V</text>
    <!-- Center Lightning Bolt Emblem -->
    <polygon points="262,218 242,248 256,248 250,276 270,244 256,244" fill="#FDE047"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#1A130D" stroke="#6B4417" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFFBEB" font-family="{FONT_SANS}" font-size="26" font-weight="bold">СЕНЬОР КОПИПАСТЕР</text>
    <text x="256" y="437" text-anchor="middle" fill="#FCD34D" font-family="{FONT_MONO}" font-size="16">Ctrl+C -&gt; Ctrl+V -&gt; тесты зеленые</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#7D501B" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 21. SHOWER_DEBUG («Дебажу в душе») — 512x512
    # ------------------------------------------------------------------
    "shower_debug": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0C2238"/>
      <stop offset="100%" stop-color="#070E1A"/>
    </linearGradient>
    <radialGradient id="eurekaHalo" cx="0.54" cy="0.44" r="0.38">
      <stop offset="0%" stop-color="#FACC15" stop-opacity="0.44"/>
      <stop offset="60%" stop-color="#F59E0B" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#FACC15" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="waterGlow" cx="0.24" cy="0.28" r="0.48">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bulbGlass" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#FEF9C3"/>
      <stop offset="50%" stop-color="#FACC15"/>
      <stop offset="100%" stop-color="#EA580C"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#waterGlow)"/>
    <rect width="512" height="512" fill="url(#eurekaHalo)"/>
    <!-- Sleek chrome showerhead top-left -->
    <path d="M44 62 L102 62 L126 86" fill="none" stroke="#94A3B8" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(132, 92) rotate(38)">
      <path d="M-28 0 C-22 -18 22 -18 28 0 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="2.5"/>
      <rect x="-30" y="0" width="60" height="8" rx="4" fill="#38BDF8"/>
    </g>
    <!-- Cool Cyan Water Droplets cascading -->
    <path d="M92 146 C99 157 102 163 102 169 A10 10 0 1 1 82 169 C82 163 85 157 92 146 Z" fill="#67E8F9"/>
    <path d="M144 134 C150 144 152 149 152 154 A8 8 0 1 1 136 154 C136 149 138 144 144 134 Z" fill="#38BDF8"/>
    <path d="M74 228 C81 239 84 245 84 251 A10 10 0 1 1 64 251 C64 245 67 239 74 228 Z" fill="#38BDF8"/>
    <path d="M132 214 C138 224 140 229 140 234 A8 8 0 1 1 124 234 C124 229 126 224 132 214 Z" fill="#BAE6FD"/>
    <path d="M108 292 C114 302 116 307 116 312 A8 8 0 1 1 100 312 C100 307 102 302 108 292 Z" fill="#67E8F9"/>
    <path d="M416 176 C422 186 424 191 424 196 A8 8 0 1 1 408 196 C408 191 410 186 416 176 Z" fill="#38BDF8" opacity="0.85"/>
    <path d="M438 264 C445 275 448 281 448 287 A10 10 0 1 1 428 287 C428 281 431 275 438 264 Z" fill="#67E8F9"/>
    <!-- Top-right BUG FOUND! Eureka chip -->
    <rect x="252" y="46" width="216" height="54" rx="16" fill="#0F2922" stroke="#4ADE80" stroke-width="3.5"/>
    <text x="360" y="81" text-anchor="middle" fill="#86EFAC" font-family="{FONT_MONO}" font-size="23" font-weight="bold">BUG FOUND!</text>
    <!-- Eureka Radiating Light Rays -->
    <g stroke="#FDE047" stroke-width="6" stroke-linecap="round">
      <line x1="274" y1="112" x2="274" y2="126"/>
      <line x1="186" y1="154" x2="198" y2="164"/>
      <line x1="362" y1="154" x2="350" y2="164"/>
      <line x1="168" y1="214" x2="184" y2="214"/>
      <line x1="380" y1="214" x2="364" y2="214"/>
    </g>
    <!-- Glowing Eureka Lightbulb -->
    <path d="M274 138 C318 138 346 168 346 206 C346 232 327 250 315 270 L233 270 C221 250 202 232 202 206 C202 168 230 138 274 138 Z"
          fill="url(#bulbGlass)" stroke="#FEF08A" stroke-width="4"/>
    <!-- Specular bulb sheen & glowing checkmark filament -->
    <path d="M222 198 A50 50 0 0 1 258 154" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
    <path d="M250 212 L267 229 L302 192" fill="none" stroke="#FFFBEB" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Lightbulb metallic screw base -->
    <rect x="238" y="274" width="72" height="14" rx="7" fill="#CBD5E1"/>
    <rect x="242" y="291" width="64" height="13" rx="6.5" fill="#94A3B8"/>
    <path d="M256 306 C256 320 292 320 292 306 Z" fill="#64748B"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#0B192B" stroke="#1E4E6E" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#F0F9FF" font-family="{FONT_SANS}" font-size="27" font-weight="bold">ДЕБАЖУ В ДУШЕ</text>
    <text x="256" y="437" text-anchor="middle" fill="#67E8F9" font-family="{FONT_MONO}" font-size="15.5">5 минут под водой -&gt; BUG FOUND!</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#226089" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # 22. TEA_AFK («Ушел за чаем») — 512x512
    # ------------------------------------------------------------------
    "tea_afk": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="cardClip"><rect width="512" height="512" rx="64"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#241914"/>
      <stop offset="100%" stop-color="#0C0D14"/>
    </linearGradient>
    <radialGradient id="teaGlow" cx="0.48" cy="0.52" r="0.46">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.34"/>
      <stop offset="65%" stop-color="#D97706" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mugBody" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF7ED"/>
      <stop offset="55%" stop-color="#FED7AA"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#teaGlow)"/>
    <!-- Top Timer Card: 5 MIN -> 2 HOURS -->
    <rect x="46" y="46" width="420" height="72" rx="20" fill="#1A1312" stroke="#F59E0B" stroke-width="3.5"/>
    <circle cx="88" cy="82" r="19" fill="#291D18" stroke="#FBBF24" stroke-width="3.5"/>
    <path d="M88 71 L88 82 L97 87" fill="none" stroke="#FDE68A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="278" y="91" text-anchor="middle" fill="#FDE68A" font-family="{FONT_MONO}" font-size="25" font-weight="bold">5 MIN -&gt; 2 HOURS</text>
    <!-- Cozy Curling Steam Wisps -->
    <path d="M206 188 C196 168 218 156 208 136" fill="none" stroke="#FDE68A" stroke-width="7" stroke-linecap="round" opacity="0.82"/>
    <path d="M242 184 C232 162 256 148 244 126" fill="none" stroke="#FFFBEB" stroke-width="8" stroke-linecap="round" opacity="0.9"/>
    <path d="M278 188 C268 168 290 156 280 136" fill="none" stroke="#FDBA74" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
    <path d="{star4_path(150, 166, 12, 3)}" fill="#FDE68A"/>
    <path d="{star4_path(346, 162, 14, 3.5)}" fill="#FBBF24"/>
    <!-- Dark Wooden Desk Surface & Ceramic Saucer -->
    <rect x="44" y="324" width="424" height="14" rx="7" fill="#3E2723"/>
    <ellipse cx="242" cy="322" rx="112" ry="12" fill="#92400E" stroke="#F59E0B" stroke-width="2"/>
    <!-- Cozy Mug Handle -->
    <path d="M314 228 C358 228 358 292 314 292" fill="none" stroke="#FED7AA" stroke-width="16" stroke-linecap="round"/>
    <!-- Cozy Ceramic Mug Body -->
    <rect x="164" y="202" width="156" height="116" rx="28" fill="url(#mugBody)" stroke="#FFFBEB" stroke-width="3"/>
    <!-- Glowing Amber Tea Surface inside rim -->
    <ellipse cx="242" cy="208" rx="68" ry="12" fill="#B45309" stroke="#FEF3C7" stroke-width="2"/>
    <!-- Herbal Tea Bag String & Emerald Tag -->
    <path d="M210 212 Q192 232 192 256" fill="none" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
    <rect x="177" y="254" width="30" height="36" rx="7" fill="#10B981" stroke="#ECFDF5" stroke-width="2.5"/>
    <!-- Bottom caption bar -->
    <rect x="44" y="362" width="424" height="98" rx="22" fill="#171214" stroke="#5C3D28" stroke-width="3.5"/>
    <text x="256" y="405" text-anchor="middle" fill="#FFF7ED" font-family="{FONT_SANS}" font-size="27" font-weight="bold">УШЕЛ ЗА ЧАЕМ</text>
    <text x="256" y="437" text-anchor="middle" fill="#FCD34D" font-family="{FONT_MONO}" font-size="16">AFK · 5 MIN -&gt; 2 HOURS</text>
  </g>
  <rect x="2" y="2" width="508" height="508" rx="62" fill="none" stroke="#6E472B" stroke-width="3" opacity="0.65"/>
</svg>""",
        512,
    ),
    # ------------------------------------------------------------------
    # CORNER BADGES (256x256 circular)
    # ------------------------------------------------------------------
    "badge_fire": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0%" stop-color="#2E1818"/>
      <stop offset="100%" stop-color="#140D12"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFB347"/>
      <stop offset="100%" stop-color="#F24E29"/>
    </linearGradient>
    <linearGradient id="flameOut" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFA93A"/>
      <stop offset="65%" stop-color="#FF6B24"/>
      <stop offset="100%" stop-color="#E03131"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <path d="M128 42 C158 82 188 106 188 150 C188 186 161 210 128 210 C95 210 68 186 68 150 C68 118 89 96 102 76 C104 97 112 106 118 106 C112 79 120 60 128 42 Z" fill="url(#flameOut)"/>
  <path d="M128 112 C145 133 158 146 158 168 C158 187 145 200 128 200 C111 200 98 187 98 168 C98 147 113 133 128 112 Z" fill="#FFE67A"/>
</svg>""",
        256,
    ),
    "badge_skull": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0%" stop-color="#2D151D"/>
      <stop offset="100%" stop-color="#130D12"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF6B6E"/>
      <stop offset="100%" stop-color="#D92D32"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <path d="M72 118 C72 80 97 58 128 58 C159 58 184 80 184 118 C184 141 171 157 159 166 L159 190 C159 194 156 196 152 196 L104 196 C100 196 97 194 97 190 L97 166 C85 157 72 141 72 118 Z" fill="#F4F6FA"/>
  <circle cx="104" cy="118" r="17" fill="#171016"/>
  <circle cx="152" cy="118" r="17" fill="#171016"/>
  <polygon points="128,136 120,152 136,152" fill="#171016"/>
  <rect x="113" y="170" width="9" height="27" rx="3" fill="#171016"/>
  <rect x="134" y="170" width="9" height="27" rx="3" fill="#171016"/>
</svg>""",
        256,
    ),
    "badge_coffee": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0%" stop-color="#192A3D"/>
      <stop offset="100%" stop-color="#0E1520"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7DD3FC"/>
      <stop offset="100%" stop-color="#3B82F6"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <path d="M164 122 L185 122 C200 122 200 168 185 168 L164 168" fill="none" stroke="#F4F6FA" stroke-width="15" stroke-linecap="round"/>
  <rect x="66" y="106" width="98" height="84" rx="20" fill="#F4F6FA"/>
  <path d="M92 86 C92 72 103 72 103 58 M119 86 C119 72 130 72 130 58 M146 86 C146 72 157 72 157 58" fill="none" stroke="#7DD3FC" stroke-width="9" stroke-linecap="round"/>
</svg>""",
        256,
    ),
    "badge_ai": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0%" stop-color="#221D4D"/>
      <stop offset="100%" stop-color="#0D1024"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#818CF8"/>
      <stop offset="100%" stop-color="#C084FC"/>
    </linearGradient>
    <linearGradient id="spark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E0F2FE"/>
      <stop offset="45%" stop-color="#818CF8"/>
      <stop offset="100%" stop-color="#D946EF"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <!-- Neural node connectors -->
  <line x1="128" y1="128" x2="72" y2="82" stroke="#6366F1" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
  <line x1="128" y1="128" x2="188" y2="84" stroke="#38BDF8" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
  <line x1="128" y1="128" x2="178" y2="182" stroke="#C084FC" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
  <!-- Satellite nodes -->
  <circle cx="72" cy="82" r="12" fill="#818CF8" stroke="#E0E7FF" stroke-width="3"/>
  <circle cx="188" cy="84" r="11" fill="#38BDF8" stroke="#E0F2FE" stroke-width="3"/>
  <circle cx="178" cy="182" r="11" fill="#C084FC" stroke="#F5D0FE" stroke-width="3"/>
  <!-- Central AI 4-point sparkle -->
  <path d="{star4_path(126, 130, 62, 13)}" fill="url(#spark)"/>
  <path d="{star4_path(126, 130, 24, 5)}" fill="#FFFFFF" opacity="0.8"/>
</svg>""",
        256,
    ),
    "badge_moon": (
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.48" cy="0.46" r="0.6">
      <stop offset="0%" stop-color="#222548"/>
      <stop offset="100%" stop-color="#0E1022"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF08A"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </linearGradient>
    <linearGradient id="moon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF7CC"/>
      <stop offset="100%" stop-color="#F5B841"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <!-- Soft golden crescent moon -->
  <path d="M142 58 A68 68 0 1 0 198 160 A54 54 0 1 1 142 58 Z" fill="url(#moon)"/>
  <!-- Crisp twinkling stars -->
  <path d="{star4_path(176, 86, 19, 4.5)}" fill="#FEF08A"/>
  <path d="{star4_path(196, 124, 11, 2.8)}" fill="#C7D2FE"/>
</svg>""",
        256,
    ),
    "badge_linux": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0%" stop-color="#11243E"/>
      <stop offset="100%" stop-color="#080F1C"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#67E8F9"/>
      <stop offset="100%" stop-color="#2563EB"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <!-- Minimal crisp geometric terminal prompt >_ -->
  <path d="M68 84 L120 128 L68 172" fill="none" stroke="#F8FAFC" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="130" y="156" width="60" height="20" rx="10" fill="#38BDF8"/>
</svg>""",
        256,
    ),
    "badge_quota": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bBg" cx="0.5" cy="0.44" r="0.6">
      <stop offset="0%" stop-color="#331124"/>
      <stop offset="100%" stop-color="#120812"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="50%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#E11D48"/>
    </linearGradient>
    <linearGradient id="bugHead" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FB7185"/>
      <stop offset="100%" stop-color="#9333EA"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bBg)" stroke="url(#ring)" stroke-width="14"/>
  <!-- Glowing Low-Battery Capsule -->
  <rect x="52" y="112" width="136" height="78" rx="18" fill="#1B0D18" stroke="#FDE047" stroke-width="10"/>
  <rect x="190" y="133" width="15" height="36" rx="7" fill="#FDE047"/>
  <!-- Critical 3% Red Sliver + Warning Mark -->
  <rect x="68" y="126" width="28" height="50" rx="8" fill="#EF4444"/>
  <rect x="136" y="127" width="12" height="29" rx="6" fill="#FB7185"/>
  <circle cx="142" cy="169" r="6.5" fill="#FB7185"/>
  <!-- Glowing Cyber-Beetle Warning Crest & Fangs biting into battery -->
  <path d="M104 56 Q88 38 72 42 M152 56 Q168 38 184 42" fill="none" stroke="#22D3EE" stroke-width="6.5" stroke-linecap="round"/>
  <ellipse cx="128" cy="76" rx="38" ry="25" fill="url(#bugHead)" stroke="#FDA4AF" stroke-width="4.5"/>
  <circle cx="113" cy="73" r="5.5" fill="#FDE047"/>
  <circle cx="143" cy="73" r="5.5" fill="#FDE047"/>
  <path d="M102 94 L95 124 L117 104 Z" fill="#FDE047" stroke="#1B0D18" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M154 94 L161 124 L139 104 Z" fill="#FDE047" stroke="#1B0D18" stroke-width="3.5" stroke-linejoin="round"/>
</svg>""",
        256,
    ),
}


def verify_png(path: Path, expected_size: int) -> tuple[int, int, int]:
    """Validate PNG integrity via Pillow and return (width, height, byte_size)."""
    if not path.exists():
        raise RuntimeError(f"Missing generated file: {path}")
    byte_size = path.stat().st_size
    if byte_size == 0:
        raise RuntimeError(f"Generated file is empty: {path}")
    with Image.open(path) as img:
        img.verify()
    with Image.open(path) as img:
        w, h = img.size
        if (w, h) != (expected_size, expected_size):
            raise RuntimeError(f"Unexpected dimensions for {path}: {w}x{h} != {expected_size}x{expected_size}")
    return w, h, byte_size


def main() -> None:
    covers = [k for k, (_, sz) in PRESET_SVGS.items() if sz == 512]
    badges = [k for k, (_, sz) in PRESET_SVGS.items() if sz == 256]
    if len(covers) != 22 or len(badges) != 7:
        raise RuntimeError(f"Expected 22 covers + 7 badges (29 total), got {len(covers)} covers + {len(badges)} badges")

    # 1. Generate preset & badge PNGs into assets/presets/ and copy into public/presets/
    for name, (svg, size) in PRESET_SVGS.items():
        out_assets = ASSETS_DIR / f"{name}.png"
        out_public = PUBLIC_DIR / f"{name}.png"
        render_svg_to_png(svg, out_assets, size)
        shutil.copy2(out_assets, out_public)
        w, h, nbytes = verify_png(out_assets, size)
        verify_png(out_public, size)
        if out_assets.read_bytes() != out_public.read_bytes():
            raise RuntimeError(f"Mismatch between {out_assets} and {out_public}")
        print(f"Generated {out_assets.relative_to(ROOT)} & {out_public.relative_to(ROOT)} ({w}x{h}, {nbytes} bytes)")

    print(f"Verified {len(covers)} covers + {len(badges)} badges = {len(PRESET_SVGS)} PNGs in assets/presets/ & public/presets/")

    # 2. Generate Tauri icons
    master_icon = ICONS_DIR / "icon.png"
    icon_targets = [
        (master_icon, 512),
        (ICONS_DIR / "32x32.png", 32),
        (ICONS_DIR / "128x128.png", 128),
        (ICONS_DIR / "128x128@2x.png", 256),
    ]
    for path, size in icon_targets:
        render_svg_to_png(APP_ICON_SVG, path, size)
        verify_png(path, size)

    # Multi-resolution Windows ICO
    img = Image.open(master_icon).convert("RGBA")
    ico_path = ICONS_DIR / "icon.ico"
    img.save(
        ico_path,
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    with Image.open(ico_path) as ico_img:
        ico_img.verify()

    # macOS ICNS via Pillow
    icns_path = ICONS_DIR / "icon.icns"
    img.save(icns_path, format="ICNS")
    with Image.open(icns_path) as icns_img:
        icns_img.verify()

    print(f"Generated & verified Tauri icons in {ICONS_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
