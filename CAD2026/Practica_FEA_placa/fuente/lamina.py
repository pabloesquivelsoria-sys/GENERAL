"""Genera la lámina de dibujo técnico de la placa (A4 horizontal, ISO, primer diedro).


Uso:  python3 fuente/lamina.py
Salida: Lamina_dibujo_tecnico_placa.pdf e img/lamina_6mm.png
"""
import math
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Polygon, Rectangle, Circle

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)

plt.rcParams["font.family"] = "Liberation Sans"
plt.rcParams["pdf.fonttype"] = 42

GRUESA = 1.4   # pt ~ 0.5 mm, aristas visibles
FINA = 0.6     # pt ~ 0.25 mm, cotas y auxiliares
TXT = 10       # tamaño de texto de cotas (pt)
NEGRO = "#111111"

ALUMNO = "Pablo Antonio Esquivel Soria"
CONTROL = "22110961"
PROFESOR = "Trejo Muñoz Jesús Dolores"
FECHA = "09/12/2026"

L, W = 100.0, 30.0            # longitud y ancho (mm)
RHO = 7800.0                  # kg/m3, acero al carbono no aleado (SOLIDWORKS)


def linea(ax, xs, ys, lw=FINA, **kw):
    ax.plot(xs, ys, color=NEGRO, lw=lw, solid_capstyle="butt", **kw)


def eje(ax, xs, ys):
    """Línea de centro / eje de simetría (fina, trazo y punto)."""
    ax.plot(xs, ys, color=NEGRO, lw=FINA * 0.9, dashes=(9, 2, 1.5, 2))


def flecha(ax, tip, direc, largo=3.0, ancho=1.0):
    dx, dy = direc
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    bx, by = tip[0] - dx * largo, tip[1] - dy * largo
    px, py = -dy * ancho / 2, dx * ancho / 2
    ax.add_patch(Polygon([tip, (bx + px, by + py), (bx - px, by - py)],
                         closed=True, color=NEGRO, lw=0))


def cota_h(ax, x1, x2, yf, yd, texto, dentro=True):
    """Cota horizontal entre x1 y x2; yf = altura de la arista, yd = línea de cota."""
    s = 1 if yd > yf else -1
    for x in (x1, x2):
        linea(ax, [x, x], [yf + s * 1.0, yd + s * 2.0])
    if dentro:
        linea(ax, [x1, x2], [yd, yd])
        flecha(ax, (x1, yd), (-1, 0))
        flecha(ax, (x2, yd), (1, 0))
    else:
        linea(ax, [x1 - 9, x2 + 9], [yd, yd])
        flecha(ax, (x1, yd), (1, 0))
        flecha(ax, (x2, yd), (-1, 0))
    ax.text((x1 + x2) / 2, yd + 0.8, texto, ha="center", va="bottom", fontsize=TXT)


def cota_v(ax, y1, y2, xf, xd, texto, dentro=True):
    """Cota vertical entre y1 y y2; xf = posición de la arista, xd = línea de cota."""
    s = 1 if xd > xf else -1
    for y in (y1, y2):
        linea(ax, [xf + s * 1.0, xd + s * 2.0], [y, y])
    if dentro:
        linea(ax, [xd, xd], [y1, y2])
        flecha(ax, (xd, y1), (0, -1))
        flecha(ax, (xd, y2), (0, 1))
        ax.text(xd - 0.8, (y1 + y2) / 2, texto, ha="right", va="center",
                rotation=90, fontsize=TXT)
    else:
        linea(ax, [xd, xd], [y1 - 9, y2 + 9])
        flecha(ax, (xd, y1), (0, 1))
        flecha(ax, (xd, y2), (0, -1))
        ax.text(xd - 0.8, (y1 + y2) / 2, texto, ha="right", va="center",
                rotation=90, fontsize=TXT)


def rect(ax, x, y, w, h, lw=GRUESA, fc="none"):
    ax.add_patch(Rectangle((x, y), w, h, fill=fc != "none", fc=fc, ec=NEGRO, lw=lw))


def etiqueta_vista(ax, x, y, texto, escala=None):
    ax.text(x, y, texto, ha="center", va="top", fontsize=8.5, fontweight="bold")
    if escala:
        ax.text(x, y - 4.2, escala, ha="center", va="top", fontsize=7.5)


def isometrica(ax, ox, oy, T, s):
    """Vista isométrica sombreada; arista oculta en la esquina (L, W, 0)."""
    c, sn = math.cos(math.radians(30)), math.sin(math.radians(30))

    def p(x, y, z):
        return (ox + (x - y) * c * s, oy + ((x + y) * sn + z) * s)

    sup = [p(0, 0, T), p(L, 0, T), p(L, W, T), p(0, W, T)]
    lat = [p(0, 0, 0), p(L, 0, 0), p(L, 0, T), p(0, 0, T)]   # cara y = 0 (100 x T)
    ext = [p(0, 0, 0), p(0, W, 0), p(0, W, T), p(0, 0, T)]   # cara x = 0 (30 x T)
    for cara, color in ((sup, "#e8eef5"), (lat, "#cdd8e4"), (ext, "#b7c6d6")):
        ax.add_patch(Polygon(cara, closed=True, fc=color, ec=NEGRO, lw=GRUESA,
                             joinstyle="round"))


def simbolo_primer_diedro(ax, cx, cy):
    """Símbolo ISO 5456-2 de proyección en primer diedro."""
    h1, h2, lg = 3.0, 1.6, 5.0
    x0 = cx - 7.5
    ax.add_patch(Polygon([(x0, cy - h2), (x0 + lg, cy - h1), (x0 + lg, cy + h1),
                          (x0, cy + h2)], closed=True, fill=False, ec=NEGRO, lw=FINA))
    xc = cx + 4.0
    ax.add_patch(Circle((xc, cy), h1, fill=False, ec=NEGRO, lw=FINA))
    ax.add_patch(Circle((xc, cy), h2, fill=False, ec=NEGRO, lw=FINA))
    eje(ax, [x0 - 1.2, xc + h1 + 1.2], [cy, cy])
    eje(ax, [xc, xc], [cy - h1 - 1.2, cy + h1 + 1.2])


def celda(ax, x, y, w, h, rotulo, valor, tam=8.5, negrita=False):
    rect(ax, x, y, w, h, lw=FINA)
    ax.text(x + 1.2, y + h - 1.0, rotulo, ha="left", va="top", fontsize=5.6,
            color="#444444")
    if valor:
        ax.text(x + 1.2, y + 1.6, valor, ha="left", va="bottom", fontsize=tam,
                fontweight="bold" if negrita else "normal")


def cuadro_datos(ax, T, masa, hoja, total, logo):
    x0, y0, w = 107.0, 10.0, 180.0
    rect(ax, x0, y0, w, 46, lw=GRUESA)
    # Encabezado con logo
    rect(ax, x0, y0 + 30, 42, 16, lw=FINA)
    ax.imshow(logo, extent=(x0 + 3, x0 + 39, y0 + 31.3, y0 + 44.7), zorder=3,
              interpolation="antialiased")
    rect(ax, x0 + 42, y0 + 38, w - 42, 8, lw=FINA)
    ax.text(x0 + 42 + (w - 42) / 2, y0 + 42, "INSTITUTO TECNOLÓGICO DE CIUDAD JUÁREZ",
            ha="center", va="center", fontsize=9.5, fontweight="bold")
    celda(ax, x0 + 42, y0 + 30, 98, 8, "NOMBRE DE LA PIEZA",
          f"PLACA RECTANGULAR {L:.0f} × {W:.0f} × {T:.0f} mm", tam=9.5, negrita=True)
    celda(ax, x0 + 140, y0 + 30, 40, 8, "MODELO / ARCHIVO", f"Placa_{T:.0f}mm")
    # Fila 2
    celda(ax, x0, y0 + 20, 62, 10, "DIBUJÓ", ALUMNO)
    celda(ax, x0 + 62, y0 + 20, 26, 10, "NO. DE CONTROL", CONTROL)
    celda(ax, x0 + 88, y0 + 20, 62, 10, "REVISÓ (PROFESOR)", PROFESOR, tam=7.6)
    celda(ax, x0 + 150, y0 + 20, 30, 10, "FECHA", FECHA)
    # Fila 3
    celda(ax, x0, y0 + 10, 88, 10, "MATERIAL", "Acero al carbono no aleado", negrita=True)
    celda(ax, x0 + 88, y0 + 10, 62, 10, "MASA", f"{masa:.3f} kg")
    celda(ax, x0 + 150, y0 + 10, 30, 10, "MATERIA", "CAD2026")
    # Fila 4
    celda(ax, x0, y0, 30, 10, "ESCALA", "1:1", negrita=True)
    celda(ax, x0 + 30, y0, 32, 10, "UNIDADES", "mm", negrita=True)
    celda(ax, x0 + 62, y0, 26, 10, "FORMATO", "A4")
    celda(ax, x0 + 88, y0, 30, 10, "PROYECCIÓN", None)
    simbolo_primer_diedro(ax, x0 + 103, y0 + 4.2)
    celda(ax, x0 + 118, y0, 32, 10, "NO. DE DIBUJO", f"CAD-FEA-0{hoja}", negrita=True)
    celda(ax, x0 + 150, y0, 30, 10, "HOJA", f"{hoja} de {total}", negrita=True)


def hoja(pdf, T, num, total, logo):
    fig = plt.figure(figsize=(297 / 25.4, 210 / 25.4))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 297)
    ax.set_ylim(0, 210)
    ax.set_aspect("equal")
    ax.axis("off")

    # Margen (ISO 5457: 20 mm a la izquierda para archivo, 10 mm en el resto)
    rect(ax, 20, 10, 267, 190, lw=GRUESA * 1.3)
    for x in (153.5,):
        linea(ax, [x, x], [200, 205], lw=GRUESA)
        linea(ax, [x, x], [5, 10], lw=GRUESA)
    for y in (105,):
        linea(ax, [15, 20], [y, y], lw=GRUESA)
        linea(ax, [287, 292], [y, y], lw=GRUESA)

    # --- Vista frontal (alzado): 100 x T
    fx, fy = 48.0, 160.0
    rect(ax, fx, fy, L, T)
    cota_h(ax, fx, fx + L, fy + T, fy + T + 12, f"{L:.0f}")
    cota_v(ax, fy, fy + T, fx, fx - 10, f"{T:.0f}", dentro=False)
    etiqueta_vista(ax, fx + L / 2, fy - 4, "VISTA FRONTAL")

    # --- Vista superior (planta), debajo de la frontal (primer diedro): 100 x 30
    tx, ty = fx, 98.0
    rect(ax, tx, ty, L, W)
    eje(ax, [tx - 4, tx + L + 4], [ty + W / 2, ty + W / 2])
    eje(ax, [tx + L / 2, tx + L / 2], [ty - 4, ty + W + 4])
    cota_v(ax, ty, ty + W, tx, tx - 10, f"{W:.0f}")
    etiqueta_vista(ax, tx + L / 2, ty - 7, "VISTA SUPERIOR")

    # --- Vista lateral izquierda, a la derecha de la frontal (primer diedro): 30 x T
    lx, ly = fx + L + 32, fy
    rect(ax, lx, ly, W, T)
    eje(ax, [lx + W / 2, lx + W / 2], [ly - 3, ly + T + 3])
    etiqueta_vista(ax, lx + W / 2, ly - 4, "VISTA LATERAL IZQUIERDA")

    # --- Vista isométrica
    s_iso = 0.8
    c30 = math.cos(math.radians(30))
    cx_iso = 236.0                                   # centro horizontal deseado
    ox_iso = cx_iso - (L - W) * c30 * s_iso / 2      # u va de -W*c*s a L*c*s
    isometrica(ax, ox_iso, 84.0, T, s_iso)
    etiqueta_vista(ax, cx_iso, 79.0, "VISTA ISOMÉTRICA", "(sin escala)")

    # --- Notas
    notas = [
        "NOTAS:",
        "1. Cotas en milímetros.",
        "2. Material: acero al carbono no aleado.",
        "3. Proyección ISO en primer diedro.",
    ]
    for i, t in enumerate(notas):
        ax.text(24, 50 - i * 5.2, t, ha="left", va="top", fontsize=7.6,
                fontweight="bold" if i == 0 else "normal")

    masa = L * W * T * 1e-9 * RHO
    cuadro_datos(ax, T, masa, num, total, logo)

    pdf.savefig(fig)
    fig.savefig(os.path.join(RAIZ, "img", f"lamina_{T:.0f}mm.png"), dpi=200)
    plt.close(fig)


def main():
    logo = plt.imread(os.path.join(RAIZ, "img", "logo_itcj.png"))
    salida = os.path.join(RAIZ, "Lamina_dibujo_tecnico_placa.pdf")
    with PdfPages(salida) as pdf:
        hoja(pdf, 6.0, 1, 1, logo)
        d = pdf.infodict()
        d["Title"] = "Lámina de dibujo técnico: placa rectangular 100 x 30 mm"
        d["Author"] = ALUMNO
        d["Subject"] = "CAD2026"
    print("Generado:", salida)


if __name__ == "__main__":
    main()
