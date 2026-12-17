#!/usr/bin/env python3
"""Generate crisp SVG-rendered PNG preset illustrations and Tauri app icons for VibeCord."""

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


def render_svg_to_png(svg_markup: str, out_path: Path, size: int) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False, encoding="utf-8") as tmp:
        tmp.write(svg_markup)
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["rsvg-convert", "-w", str(size), "-h", str(size), str(tmp_path), "-o", str(out_path)],
            check=True,
        )
    finally:
        tmp_path.unlink(missing_ok=True)


APP_ICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E2436"/>
      <stop offset="100%" stop-color="#0E1118"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6E7BF8"/>
      <stop offset="100%" stop-color="#4752C4"/>
    </linearGradient>
  </defs>
  <rect x="24" y="24" width="464" height="464" rx="112" fill="url(#bg)" stroke="#313A54" stroke-width="10"/>
  <!-- Prompt terminal card -->
  <rect x="86" y="106" width="340" height="270" rx="34" fill="#161A24" stroke="#5865F2" stroke-width="8"/>
  <!-- Window dots -->
  <circle cx="130" cy="148" r="10" fill="#ED4245"/>
  <circle cx="164" cy="148" r="10" fill="#FEE75C"/>
  <circle cx="198" cy="148" r="10" fill="#23A55A"/>
  <!-- Bold V + prompt cursor glyph -->
  <path d="M148 214 L212 316 L276 214" fill="none" stroke="url(#accent)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="298" y="294" width="76" height="22" rx="11" fill="#F2F4F8"/>
  <!-- Sparkle -->
  <path d="M358 190 L368 218 L396 228 L368 238 L358 266 L348 238 L320 228 L348 218 Z" fill="#9AA5FF"/>
  <!-- Discord Online Status Dot -->
  <circle cx="408" cy="396" r="52" fill="#0E1118"/>
  <circle cx="408" cy="396" r="34" fill="#23A55A"/>
</svg>"""


PRESET_SVGS: dict[str, tuple[str, int]] = {
    "vibecode": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="vcBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#191F33"/>
      <stop offset="100%" stop-color="#0E111A"/>
    </linearGradient>
    <linearGradient id="vcGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5865F2"/>
      <stop offset="100%" stop-color="#8B96FF"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#vcBg)"/>
  <circle cx="410" cy="110" r="140" fill="#5865F2" opacity="0.16"/>
  <circle cx="90" cy="430" r="130" fill="#23A55A" opacity="0.12"/>
  <!-- Chat / Prompt window -->
  <rect x="48" y="64" width="416" height="270" rx="28" fill="#141824" stroke="#303850" stroke-width="5"/>
  <circle cx="88" cy="100" r="9" fill="#ED4245"/>
  <circle cx="118" cy="100" r="9" fill="#F0B232"/>
  <circle cx="148" cy="100" r="9" fill="#23A55A"/>
  <text x="190" y="106" fill="#7D87A3" font-family="DejaVu Sans Mono, monospace" font-size="18" font-weight="bold">vibe-prompt.ai</text>
  <!-- User prompt bubble -->
  <rect x="78" y="138" width="356" height="74" rx="18" fill="#22283C" stroke="#5865F2" stroke-width="3"/>
  <text x="102" y="184" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="bold">&gt; сделай красиво</text>
  <rect x="392" y="159" width="14" height="32" rx="4" fill="#8B96FF"/>
  <!-- AI Output bars -->
  <rect x="78" y="234" width="236" height="16" rx="8" fill="url(#vcGlow)"/>
  <rect x="78" y="266" width="318" height="14" rx="7" fill="#354060"/>
  <rect x="78" y="294" width="194" height="14" rx="7" fill="#23A55A"/>
  <!-- Sparkles -->
  <path d="M402 228 L412 254 L438 264 L412 274 L402 300 L392 274 L366 264 L392 254 Z" fill="#FFD166"/>
  <!-- Bottom status caption -->
  <rect x="48" y="364" width="416" height="92" rx="22" fill="#171B26" stroke="#283044" stroke-width="4"/>
  <circle cx="94" cy="410" r="14" fill="#23A55A"/>
  <text x="124" y="405" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="27" font-weight="bold">ВАЙБКОЖУ</text>
  <text x="124" y="435" fill="#9AA2B2" font-family="DejaVu Sans Mono, monospace" font-size="18">Ctrl+C  -&gt;  Ctrl+V  -&gt;  Prod</text>
</svg>""",
        512,
    ),
    "gemini": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="gmBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#101A36"/>
      <stop offset="100%" stop-color="#0B0F1C"/>
    </linearGradient>
    <linearGradient id="gmStar" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4E8CFF"/>
      <stop offset="55%" stop-color="#8B7BFF"/>
      <stop offset="100%" stop-color="#D47BFF"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#gmBg)"/>
  <circle cx="388" cy="118" r="150" fill="#4E8CFF" opacity="0.16"/>
  <circle cx="110" cy="410" r="130" fill="#A77BFF" opacity="0.14"/>
  <!-- Prompt window -->
  <rect x="48" y="56" width="416" height="278" rx="28" fill="#12182A" stroke="#2D3C66" stroke-width="5"/>
  <circle cx="88" cy="92" r="9" fill="#4E8CFF"/>
  <circle cx="118" cy="92" r="9" fill="#8B7BFF"/>
  <circle cx="148" cy="92" r="9" fill="#D47BFF"/>
  <text x="184" y="98" fill="#90A8E8" font-family="DejaVu Sans Mono, monospace" font-size="18" font-weight="bold">gemini-pro · 2M ctx</text>
  <!-- Big 4-point Gemini star -->
  <path d="M138 142 C148 188 164 204 210 214 C164 224 148 240 138 286 C128 240 112 224 66 214 C112 204 128 188 138 142 Z" fill="url(#gmStar)"/>
  <path d="M214 134 C218 152 224 158 242 162 C224 166 218 172 214 190 C210 172 204 166 186 162 C204 158 210 152 214 134 Z" fill="#9CC2FF"/>
  <!-- Context bars -->
  <rect x="234" y="180" width="196" height="50" rx="14" fill="#1C2645" stroke="#4E8CFF" stroke-width="3"/>
  <text x="332" y="213" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="bold">2M токенов</text>
  <rect x="234" y="248" width="196" height="16" rx="8" fill="url(#gmStar)"/>
  <rect x="234" y="278" width="144" height="14" rx="7" fill="#354A7A"/>
  <!-- Bottom bar -->
  <rect x="48" y="362" width="416" height="94" rx="22" fill="#13192B" stroke="#2B3A63" stroke-width="4"/>
  <text x="256" y="403" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="26" font-weight="bold">GEMINI VIBE</text>
  <text x="256" y="435" text-anchor="middle" fill="#9BB8FF" font-family="DejaVu Sans Mono, monospace" font-size="18">&gt; почини весь проект сам</text>
</svg>""",
        512,
    ),
    "claude": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="clBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#271C17"/>
      <stop offset="100%" stop-color="#130F0E"/>
    </linearGradient>
    <linearGradient id="clGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E8845E"/>
      <stop offset="100%" stop-color="#F2B880"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#clBg)"/>
  <circle cx="120" cy="140" r="145" fill="#E8845E" opacity="0.16"/>
  <circle cx="400" cy="400" r="130" fill="#F2B880" opacity="0.10"/>
  <!-- Prompt window -->
  <rect x="48" y="56" width="416" height="278" rx="28" fill="#1C1513" stroke="#4D352B" stroke-width="5"/>
  <circle cx="88" cy="92" r="9" fill="#E8845E"/>
  <circle cx="118" cy="92" r="9" fill="#F2B880"/>
  <circle cx="148" cy="92" r="9" fill="#7AC78B"/>
  <text x="184" y="98" fill="#D9A890" font-family="DejaVu Sans Mono, monospace" font-size="18" font-weight="bold">claude-code · opus</text>
  <!-- Stylized starburst -->
  <g transform="translate(138, 214)" stroke="url(#clGlow)" stroke-width="14" stroke-linecap="round">
    <line x1="0" y1="-58" x2="0" y2="58"/>
    <line x1="-58" y1="0" x2="58" y2="0"/>
    <line x1="-42" y1="-42" x2="42" y2="42"/>
    <line x1="42" y1="-42" x2="-42" y2="42"/>
  </g>
  <circle cx="138" cy="214" r="16" fill="#FFE0C2"/>
  <!-- Prompt box -->
  <rect x="226" y="162" width="204" height="56" rx="14" fill="#2A1E1A" stroke="#E8845E" stroke-width="3"/>
  <text x="328" y="198" text-anchor="middle" fill="#FFF3EB" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="bold">Zero-Shot</text>
  <rect x="226" y="236" width="204" height="16" rx="8" fill="url(#clGlow)"/>
  <rect x="226" y="266" width="156" height="14" rx="7" fill="#634538"/>
  <!-- Bottom bar -->
  <rect x="48" y="362" width="416" height="94" rx="22" fill="#1A1412" stroke="#4D352B" stroke-width="4"/>
  <text x="256" y="403" text-anchor="middle" fill="#FFF3EB" font-family="DejaVu Sans, sans-serif" font-size="26" font-weight="bold">CLAUDE VIBE</text>
  <text x="256" y="435" text-anchor="middle" fill="#F2B880" font-family="DejaVu Sans Mono, monospace" font-size="18">&gt; перепиши всё с нуля без багов</text>
</svg>""",
        512,
    ),
    "bugfix": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bfBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#27161C"/>
      <stop offset="100%" stop-color="#110E14"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#bfBg)"/>
  <circle cx="256" cy="210" r="150" fill="#ED4245" opacity="0.14"/>
  <!-- Central stylized bug -->
  <ellipse cx="256" cy="218" rx="66" ry="82" fill="#ED4245" stroke="#FF8A8C" stroke-width="5"/>
  <circle cx="256" cy="126" r="34" fill="#B82D30" stroke="#FF8A8C" stroke-width="5"/>
  <line x1="256" y1="140" x2="256" y2="296" stroke="#1A1015" stroke-width="7"/>
  <!-- Legs -->
  <path d="M192 178 L138 156 M190 218 L132 218 M194 258 L142 284" stroke="#FF8A8C" stroke-width="10" stroke-linecap="round"/>
  <path d="M320 178 L374 156 M322 218 L380 218 M318 258 L370 284" stroke="#FF8A8C" stroke-width="10" stroke-linecap="round"/>
  <!-- +14 counter badge -->
  <rect x="308" y="64" width="150" height="68" rx="20" fill="#F0B232" stroke="#181214" stroke-width="6"/>
  <text x="383" y="109" text-anchor="middle" fill="#181214" font-family="DejaVu Sans Mono, monospace" font-size="36" font-weight="bold">+14</text>
  <!-- Bottom bar -->
  <rect x="48" y="352" width="416" height="104" rx="22" fill="#19141C" stroke="#42242C" stroke-width="4"/>
  <text x="256" y="396" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="25" font-weight="bold">1 FIXED / 14 NEW</text>
  <text x="256" y="432" text-anchor="middle" fill="#FF9CA0" font-family="DejaVu Sans Mono, monospace" font-size="18">ERR: undefined is not a bug</text>
</svg>""",
        512,
    ),
    "deploy": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="dpBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#281812"/>
      <stop offset="100%" stop-color="#111018"/>
    </linearGradient>
    <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFE066"/>
      <stop offset="55%" stop-color="#FF7B29"/>
      <stop offset="100%" stop-color="#ED4245"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#dpBg)"/>
  <!-- Clock badge 23:59 -->
  <rect x="52" y="52" width="166" height="62" rx="18" fill="#1A151E" stroke="#FF7B29" stroke-width="4"/>
  <text x="135" y="94" text-anchor="middle" fill="#FFE066" font-family="DejaVu Sans Mono, monospace" font-size="32" font-weight="bold">23:59</text>
  <!-- Rocket -->
  <g transform="translate(268, 198) rotate(32)">
    <path d="M0 -110 C42 -58 46 20 34 74 L-34 74 C-46 20 -42 -58 0 -110 Z" fill="#F2F4F8" stroke="#31394F" stroke-width="5"/>
    <path d="M-34 32 L-72 86 L-28 74 Z" fill="#ED4245"/>
    <path d="M34 32 L72 86 L28 74 Z" fill="#ED4245"/>
    <circle cx="0" cy="-22" r="22" fill="#5865F2" stroke="#D8DEFF" stroke-width="5"/>
    <path d="M-22 76 L0 144 L22 76 Z" fill="url(#flame)"/>
  </g>
  <!-- Bottom bar -->
  <rect x="48" y="362" width="416" height="94" rx="22" fill="#18151D" stroke="#4D2A1E" stroke-width="4"/>
  <text x="256" y="403" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="26" font-weight="bold">FRIDAY PROD DEPLOY</text>
  <text x="256" y="435" text-anchor="middle" fill="#FFB37C" font-family="DejaVu Sans Mono, monospace" font-size="18">git push origin main --force</text>
</svg>""",
        512,
    ),
    "architect": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="arBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#132234"/>
      <stop offset="100%" stop-color="#0E131D"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#arBg)"/>
  <!-- Blueprint grid -->
  <g stroke="#254263" stroke-width="2" opacity="0.6">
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
  <!-- Architecture boxes & connectors -->
  <path d="M148 164 L256 238 L364 164 M256 238 L256 320" fill="none" stroke="#58B9FF" stroke-width="7" stroke-dasharray="10 8"/>
  <rect x="64" y="102" width="150" height="72" rx="16" fill="#172A40" stroke="#58B9FF" stroke-width="4"/>
  <text x="139" y="146" text-anchor="middle" fill="#E3F2FF" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="bold">TAB #1</text>
  <rect x="298" y="102" width="150" height="72" rx="16" fill="#172A40" stroke="#58B9FF" stroke-width="4"/>
  <text x="373" y="146" text-anchor="middle" fill="#E3F2FF" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="bold">TAB #47</text>
  <rect x="156" y="218" width="200" height="78" rx="18" fill="#1B3452" stroke="#85D1FF" stroke-width="5"/>
  <text x="256" y="266" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="25" font-weight="bold">SENIOR TEA</text>
  <rect x="48" y="362" width="416" height="94" rx="22" fill="#121D2B" stroke="#2D4F75" stroke-width="4"/>
  <text x="256" y="404" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="25" font-weight="bold">АРХИТЕКТУРА</text>
  <text x="256" y="436" text-anchor="middle" fill="#89C4F4" font-family="DejaVu Sans Mono, monospace" font-size="18">Smart Look Level: 100%</text>
</svg>""",
        512,
    ),
    "chill": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="chBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#191B2E"/>
      <stop offset="100%" stop-color="#0E1019"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#chBg)"/>
  <!-- Stars -->
  <circle cx="110" cy="112" r="5" fill="#C9D2FF"/>
  <circle cx="384" cy="96" r="6" fill="#FFE08A"/>
  <circle cx="418" cy="164" r="4" fill="#C9D2FF"/>
  <circle cx="96" cy="236" r="4" fill="#9AA5FF"/>
  <!-- Crescent Moon -->
  <path d="M278 104 A106 106 0 1 0 368 258 A82 82 0 1 1 278 104 Z" fill="#F5D37E"/>
  <!-- Zzz -->
  <text x="314" y="190" fill="#A5B0FF" font-family="DejaVu Sans, sans-serif" font-size="44" font-weight="bold">Z</text>
  <text x="358" y="152" fill="#7D8BF8" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="bold">z</text>
  <text x="390" y="124" fill="#5865F2" font-family="DejaVu Sans, sans-serif" font-size="26" font-weight="bold">z</text>
  <!-- Bottom bar -->
  <rect x="48" y="362" width="416" height="94" rx="22" fill="#151726" stroke="#2D3252" stroke-width="4"/>
  <text x="256" y="404" text-anchor="middle" fill="#F2F4F8" font-family="DejaVu Sans, sans-serif" font-size="25" font-weight="bold">AFK / ПОТОК</text>
  <text x="256" y="436" text-anchor="middle" fill="#A4B0CE" font-family="DejaVu Sans Mono, monospace" font-size="18">Do Not Ping Without Memes</text>
</svg>""",
        512,
    ),
    "vim": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="64" fill="#0F1713"/>
  <rect x="44" y="54" width="424" height="398" rx="26" fill="#131F19" stroke="#23A55A" stroke-width="6"/>
  <text x="74" y="116" fill="#23A55A" font-family="DejaVu Sans Mono, monospace" font-size="24">~</text>
  <text x="74" y="154" fill="#23A55A" font-family="DejaVu Sans Mono, monospace" font-size="24">~</text>
  <text x="74" y="192" fill="#23A55A" font-family="DejaVu Sans Mono, monospace" font-size="24">~</text>
  <text x="256" y="232" text-anchor="middle" fill="#E6F5EC" font-family="DejaVu Sans Mono, monospace" font-size="76" font-weight="bold">:q!</text>
  <rect x="334" y="176" width="24" height="62" rx="4" fill="#23A55A"/>
  <text x="256" y="302" text-anchor="middle" fill="#89B89D" font-family="DejaVu Sans Mono, monospace" font-size="21">E37: No write since last change</text>
  <rect x="64" y="366" width="384" height="58" rx="12" fill="#1D3326"/>
  <text x="86" y="403" fill="#23A55A" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="bold">-- INSERT (TRAPPED) --</text>
</svg>""",
        512,
    ),
    "badge_fire": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="120" fill="#1A1418" stroke="#FF7B29" stroke-width="12"/>
  <path d="M128 44 C156 84 186 106 186 148 C186 184 160 208 128 208 C96 208 70 184 70 148 C70 118 90 96 102 78 C104 98 112 106 118 106 C112 80 120 62 128 44 Z" fill="#FF7B29"/>
  <path d="M128 114 C144 134 156 146 156 168 C156 186 144 198 128 198 C112 198 100 186 100 168 C100 148 114 134 128 114 Z" fill="#FFE066"/>
</svg>""",
        256,
    ),
    "badge_skull": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="120" fill="#1A1318" stroke="#ED4245" stroke-width="12"/>
  <path d="M74 120 C74 82 98 62 128 62 C158 62 182 82 182 120 C182 142 170 158 158 166 L158 188 L98 188 L98 166 C86 158 74 142 74 120 Z" fill="#F2F4F8"/>
  <circle cx="106" cy="120" r="16" fill="#1A1318"/>
  <circle cx="150" cy="120" r="16" fill="#1A1318"/>
  <rect x="114" y="168" width="8" height="22" fill="#1A1318"/>
  <rect x="134" y="168" width="8" height="22" fill="#1A1318"/>
</svg>""",
        256,
    ),
    "badge_coffee": (
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="120" fill="#141C26" stroke="#58B9FF" stroke-width="12"/>
  <rect x="70" y="106" width="96" height="82" rx="18" fill="#F2F4F8"/>
  <path d="M166 122 L186 122 C198 122 198 166 186 166 L166 166" fill="none" stroke="#F2F4F8" stroke-width="14" stroke-linecap="round"/>
  <path d="M96 86 C96 72 106 72 106 58 M124 86 C124 72 134 72 134 58 M152 86 C152 72 162 72 162 58" fill="none" stroke="#85D1FF" stroke-width="8" stroke-linecap="round"/>
</svg>""",
        256,
    ),
}


def main() -> None:
    # 1. Generate preset PNGs into assets/presets/ and copy into public/presets/
    for name, (svg, size) in PRESET_SVGS.items():
        out_assets = ASSETS_DIR / f"{name}.png"
        render_svg_to_png(svg, out_assets, size)
        shutil.copy2(out_assets, PUBLIC_DIR / f"{name}.png")
        print(f"Generated {out_assets.relative_to(ROOT)} ({size}x{size})")

    # 2. Generate Tauri icons
    master_icon = ICONS_DIR / "icon.png"
    render_svg_to_png(APP_ICON_SVG, master_icon, 512)
    render_svg_to_png(APP_ICON_SVG, ICONS_DIR / "32x32.png", 32)
    render_svg_to_png(APP_ICON_SVG, ICONS_DIR / "128x128.png", 128)
    render_svg_to_png(APP_ICON_SVG, ICONS_DIR / "128x128@2x.png", 256)

    # Multi-resolution Windows ICO
    img = Image.open(master_icon).convert("RGBA")
    img.save(
        ICONS_DIR / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # macOS ICNS via Pillow (Pillow supports ICNS saving directly)
    img.save(ICONS_DIR / "icon.icns", format="ICNS")
    print(f"Generated Tauri icons in {ICONS_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
