"""Gera as camadas transparentes da logo Larmonia e os ícones do Portal.

Uso (em codigo/, com Pillow):
  python3 tools/marca/gerar_marca.py public/logo-larmonia.jpg <pasta-de-saida>
Copiar marca-*.png para public/marca/ e favicon.ico, icon.png e apple-icon.png
para src/app/ (convenção de arquivos do Next).
"""
import sys
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
W, H = im.size
CORES = {"azul": (0x5F, 0x7F, 0xBA), "coral": (0xCD, 0x55, 0x56), "amarelo": (0xED, 0xCC, 0x5B)}

def alpha_para(px, alvo):
    # Quanto o pixel se afasta do branco na direção da cor-alvo (anti-serrilhado).
    num = sum((255 - c) * (255 - t) for c, t in zip(px, alvo))
    den = sum((255 - t) ** 2 for t in alvo)
    return max(0.0, min(1.0, num / den))

def mais_proxima(px):
    return min(CORES, key=lambda k: sum((a - b) ** 2 for a, b in zip(px, CORES[k])))

camadas = {k: Image.new("RGBA", (W, H), (0, 0, 0, 0)) for k in CORES}
dados = im.load()
pix = {k: camadas[k].load() for k in CORES}
for y in range(H):
    for x in range(W):
        p = dados[x, y]
        if min(p) > 248:
            continue
        # Cor que melhor explica o pixel como mistura de branco com ela.
        melhor = None
        for kk, alvo in CORES.items():
            aa = alpha_para(p, alvo)
            res = sum((c - (255 * (1 - aa) + t * aa)) ** 2 for c, t in zip(p, alvo))
            if melhor is None or res < melhor[0]:
                melhor = (res, kk, aa)
        _, k, a = melhor
        if a > 0.02:
            pix[k][x, y] = (*CORES[k], round(a * 255))

# Recorte quadrado comum, centrado no símbolo, com respiro.
completa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
for k in ("azul", "coral", "amarelo"):
    completa = Image.alpha_composite(completa, camadas[k])
x0, y0, x1, y1 = completa.getbbox()
lado = max(x1 - x0, y1 - y0) + 40
cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
caixa = (cx - lado // 2, cy - lado // 2, cx - lado // 2 + lado, cy - lado // 2 + lado)
print("bbox", (x0, y0, x1, y1), "caixa", caixa)

ALVO = 640
for k, nome in (("azul", "s"), ("coral", "pontos"), ("amarelo", "estrela")):
    camadas[k].crop(caixa).resize((ALVO, ALVO), Image.LANCZOS).save(f"{out}/marca-{nome}.png", optimize=True)
simbolo = completa.crop(caixa)
simbolo.resize((ALVO, ALVO), Image.LANCZOS).save(f"{out}/marca-simbolo.png", optimize=True)

# Ícones: símbolo nas cores da marca sobre placa branca arredondada
# (legível em abas claras e escuras).
def icone(tam, margem=0.12, raio=0.22, placa=True):
    base = Image.new("RGBA", (tam * 4, tam * 4), (0, 0, 0, 0))
    if placa:
        ImageDraw.Draw(base).rounded_rectangle((0, 0, tam * 4 - 1, tam * 4 - 1), radius=int(tam * 4 * raio), fill=(255, 255, 255, 255))
    m = int(tam * 4 * margem)
    s = simbolo.resize((tam * 4 - 2 * m, tam * 4 - 2 * m), Image.LANCZOS)
    base.alpha_composite(s, (m, m))
    return base.resize((tam, tam), Image.LANCZOS)

icone(512).save(f"{out}/icon.png", optimize=True)
# Apple: sem transparência (o iOS preenche de preto).
ap = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
ap.alpha_composite(icone(180, margem=0.14, placa=False))
ap.convert("RGB").save(f"{out}/apple-icon.png", optimize=True)
# favicon.ico com 16, 32 e 48 px (margem menor para ganhar leitura no 16 px).
icone(256, margem=0.04).save(f"{out}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
icone(64, margem=0.04).save(f"{out}/previa-64.png")
icone(16, margem=0.04).resize((64, 64), Image.NEAREST).save(f"{out}/previa-16.png")
