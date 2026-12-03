"""ENIGMA 60 · Jue 3/12 · «Los seis vasos del tabernero» (familia vasos_alternos_un_toque).

Comprueba por código que la solución es ÚNICA:
- Seis vasos fijos en la barra (no se cambian de sitio): 1-3 llenos, 4-6 vacíos.
- Se puede tocar UN solo vaso UNA sola vez. Con él se puede: verterlo entero en otro vaso vacío
  (y devolverlo a su hueco) o vaciarlo (beberlo / tirarlo). No hay más vino en la sala.
- Objetivo: lleno, vacío, lleno, vacío, lleno, vacío (de izquierda a derecha, como se ve en la escena).
Se exploran todas las acciones de un toque y debe haber exactamente una que lo consiga: verter el 2 en el 5.
También se comprueba el patrón inverso (vacío, lleno, …) para descartar otra lectura del enunciado.
"""
import itertools, sys

INICIAL = (1, 1, 1, 0, 0, 0)
OBJETIVO = (1, 0, 1, 0, 1, 0)
INVERSO = (0, 1, 0, 1, 0, 1)

def acciones(estado):
    n = len(estado)
    for i in range(n):
        if estado[i]:
            # vaciar el vaso i (sin otro vaso)
            e = list(estado); e[i] = 0
            yield (f"vaciar {i+1}", tuple(e))
            for j in range(n):
                if j != i and not estado[j]:
                    e = list(estado); e[i] = 0; e[j] = 1
                    yield (f"verter {i+1} en {j+1}", tuple(e))
        # un vaso vacío tocado no cambia nada (no hay vino que añadir)
        else:
            yield (f"tocar {i+1} vacío", tuple(estado))

def main():
    sol = [a for a, e in acciones(INICIAL) if e == OBJETIVO]
    inv = [a for a, e in acciones(INICIAL) if e == INVERSO]
    total = sum(1 for _ in acciones(INICIAL))
    print(f"acciones de un toque exploradas: {total}")
    print("consiguen lleno-vacío alternado:", sol)
    print("consiguen el patrón inverso:", inv)
    # contraprueba: si se pudieran cambiar de sitio (intercambio de dos vasos), habría otra respuesta (2↔5)
    swaps = [f"intercambiar {i+1} y {j+1}" for i, j in itertools.combinations(range(6), 2)
             if tuple(INICIAL[j] if k == i else INICIAL[i] if k == j else INICIAL[k] for k in range(6)) == OBJETIVO]
    print("(si se permitiera cambiar de sitio:", swaps, "→ por eso la regla de vasos encajados)")
    ok = sol == ["verter 2 en 5"] and not inv
    print("TODO OK" if ok else "FALLO")
    sys.exit(0 if ok else 1)

if __name__ == "__main__":
    main()
