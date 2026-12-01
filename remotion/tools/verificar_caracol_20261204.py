"""ENIGMA 60 · Vie 4/12 · «El caracol del invernadero» (familia avance_con_retroceso).

Tubo de 10 cm. El caracol empieza en el fondo (0 cm). Cada día sube 3 cm; cada noche resbala 2 cm.
Llega arriba en cuanto alcanza el borde (10 cm) y entonces ya no resbala.
Comprueba por simulación:
- que el día de llegada es ÚNICO y vale 8;
- la posición al final de cada noche (1, 2, …, 7 cm tras la 7.ª noche), que se enseña en la animación;
- que la respuesta ingenua (1 cm neto al día → 10) es distinta (es la trampa que explica la voz);
- que la llegada se produce justo al terminar la subida del día 8 (10 cm exactos, sin pasarse).
"""
import sys
from fractions import Fraction as Fr

ALTO, SUBE, BAJA = 10, 3, 2

def simula(alto=ALTO, sube=SUBE, baja=BAJA, max_dias=1000):
    pos, noches, recorrido = 0, [], []
    for dia in range(1, max_dias + 1):
        pos_dia = pos + sube
        recorrido.append((dia, pos, pos_dia))
        if pos_dia >= alto:
            return dia, pos_dia, noches, recorrido
        pos = pos_dia - baja
        noches.append(pos)
    return None, pos, noches, recorrido

def llega_continuo(alto=ALTO, sube=SUBE, baja=BAJA, pasos=600):
    """Versión fina: movimiento uniforme dentro de cada día (12 h) y cada noche; primer instante en el borde."""
    pos = Fr(0)
    for dia in range(1, 100):
        for k in range(1, pasos + 1):
            if pos + Fr(sube * k, pasos) >= alto:
                return dia
        pos = pos + sube - baja
    return None

def main():
    dia, cima, noches, rec = simula()
    print("posición al final de cada noche:", noches)
    for d, a, b in rec:
        print(f"  día {d}: de {a} a {b} cm")
    print("llega el día", dia, "a", cima, "cm")
    dc = llega_continuo()
    print("comprobación continua: día", dc)
    ingenua = ALTO // (SUBE - BAJA)
    print("respuesta ingenua (1 cm neto al día):", ingenua)
    ok = dia == 8 and dc == 8 and cima == 10 and noches[-1] == 7 and len(noches) == 7 and ingenua != dia
    print("TODO OK" if ok else "FALLO")
    sys.exit(0 if ok else 1)

if __name__ == "__main__":
    main()
