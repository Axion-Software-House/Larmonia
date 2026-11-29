# Compile a Stitch code.html offline: tailwind v3 with its inline config, local fonts.
import re, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
html = src.read_text()
m = re.search(r'<script id="tailwind-config">\s*tailwind\.config\s*=\s*(\{.*?\});?\s*</script>', html, re.S)
cfg = m.group(1)
(out/'tailwind.config.js').write_text(f"module.exports = Object.assign({cfg}, {{content: ['{out}/page.html']}});")
styles = ''.join(re.findall(r'<style[^>]*>(.*?)</style>', html, re.S))
(out/'in.css').write_text('@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' + styles)
body = html
body = re.sub(r'<script src="https://cdn.tailwindcss.com[^"]*"></script>', '', body)
body = re.sub(r'<script id="tailwind-config">.*?</script>', '', body, flags=re.S)
body = re.sub(r'<link href="https://fonts.googleapis.com[^>]*>', '', body)
fonts = """<link rel="stylesheet" href="/node_modules/@fontsource/nunito-sans/400.css"><link rel="stylesheet" href="/node_modules/@fontsource/nunito-sans/500.css"><link rel="stylesheet" href="/node_modules/@fontsource/nunito-sans/600.css"><link rel="stylesheet" href="/node_modules/@fontsource/nunito-sans/700.css"><link rel="stylesheet" href="/node_modules/@fontsource/material-symbols-outlined/400.css"><style>.material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-feature-settings:'liga';font-feature-settings:'liga';-webkit-font-smoothing:antialiased;font-size:24px}</style><link rel="stylesheet" href="out.css">"""
body = body.replace('</head>', fonts + '</head>', 1)
(out/'page.html').write_text(body)
