"""ENIGMA 60 · Dom 6/12 · «La polilla del encuadernador» (familia orientacion_paginas_estanteria).

Tres tomos (I, II, III) de pie en una estantería, en orden de izquierda a derecha, con el LOMO MIRANDO
AL ESPECTADOR. Cada tomo: 4 cm de páginas y dos tapas de 0,5 cm (5 cm en total).
Una polilla perfora en línea recta desde la PRIMERA página del tomo I hasta la ÚLTIMA del tomo III.

El script no da por buena la intuición «la portada queda a la derecha»: la deduce girando el libro.
Marco local del libro (leído de frente): +z_local = hacia el lector (portada delante), el lomo es la
cara -x_local (a la izquierda del lector, libros en español). Página 1 junto a la portada (z_local alto);
última página junto a la contraportada (z_local bajo).
En la estantería el lector mira desde +Z mundial; el lomo debe apuntar a +Z. Se busca la rotación
(alrededor del eje vertical) que lo consigue y se aplica a todo el libro.

Comprueba:
- que la rotación que deja el lomo hacia el lector es única (de las 4 posibles a 90°) y manda la
  portada a la DERECHA (+X);
- que el túnel mide 6 cm (0,5 + 5 + 0,5), en fracciones exactas;
- que las respuestas ingenuas (14 cm de la primera a la última hoja «por fuera», 15 cm los tres
  tomos enteros) son distintas: son la trampa que explica la voz;
- que con el lomo hacia la pared (lectura contraria) saldría 14: el enunciado debe decir «lomo hacia ti».
"""
import sys
from fractions import Fraction as Fr

PAG, TAPA = Fr(4), Fr(1, 2)
ANCHO = PAG + 2 * TAPA  # 5 cm


def rot_y(v, k):
    """gira el vector v (x, y, z) k·90° alrededor del eje vertical Y (regla de la mano derecha)."""
    x, y, z = v
    for _ in range(k % 4):
        x, z = z, -x
    return (x, y, z)


def orientacion_lomo_hacia_lector(sentido=+1):
    """devuelve las rotaciones que dejan el lomo (-x_local) apuntando a sentido·Z."""
    lomo = (-1, 0, 0)
    return [k for k in range(4) if rot_y(lomo, k) == (0, 0, sentido)]


def tunel(sentido=+1):
    ks = orientacion_lomo_hacia_lector(sentido)
    assert len(ks) == 1, ks
    k = ks[0]
    portada_x = rot_y((0, 0, 1), k)[0]  # +1: portada a la derecha; -1: a la izquierda
    # posiciones en la estantería (cm desde el borde izquierdo del tomo I)
    tramos = []
    for i in range(3):
        x0 = i * ANCHO
        pag_izq, pag_der = x0 + TAPA, x0 + TAPA + PAG
        if portada_x > 0:
            primera, ultima = pag_der, pag_izq  # página 1 junto a la portada (derecha)
        else:
            primera, ultima = pag_izq, pag_der
        tramos.append((primera, ultima))
    ini = tramos[0][0]
    fin = tramos[2][1]
    return portada_x, abs(fin - ini)


def main():
    px, d = tunel(+1)
    print("portada del tomo con el lomo hacia ti:", "DERECHA" if px > 0 else "IZQUIERDA")
    print("túnel de la 1.ª página del I a la última del III:", float(d), "cm")
    desglose = TAPA + ANCHO + TAPA
    print("desglose: tapa I + tomo II + tapa III =", float(TAPA), "+", float(ANCHO), "+", float(TAPA), "=", float(desglose))
    ingenua_hojas = PAG + TAPA + ANCHO + TAPA + PAG
    ingenua_total = 3 * ANCHO
    print("respuestas ingenuas:", float(ingenua_hojas), "y", float(ingenua_total))
    px2, d2 = tunel(-1)
    print("con el lomo hacia la pared saldría:", float(d2))
    ok = (
        px > 0
        and d == 6
        and desglose == 6
        and ingenua_hojas == 14
        and ingenua_total == 15
        and d not in (ingenua_hojas, ingenua_total)
        and px2 < 0
        and d2 == 14
        and len(orientacion_lomo_hacia_lector(+1)) == 1
    )
    print("TODO OK" if ok else "FALLO")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
