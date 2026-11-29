"""Verificación por código de los 4 puzles de «La mina del silencio» (Escape Room #5, E60ES-ER-005).

Uso: python tools/verificar_er005.py   → imprime TODO OK o sale con código 1.
Cada comprobación demuestra que la respuesta es la ÚNICA que cumple el enunciado tal y como lo dice la voz.
(Claude, 29/11/2026)
"""
import itertools, sys

fallos = []
def ok(cond, msg):
    print(("OK   " if cond else "FALLO") + " · " + msg)
    if not cond:
        fallos.append(msg)

# ---------------------------------------------------------------- P1 · Las lámparas del capataz (codificacion_binaria)
# Cinco lámparas en fila. «La de la derecha vale uno; cada una vale el doble que la que tiene a su derecha.»
# Encendidas: 1.ª, 3.ª y 4.ª (contando desde la izquierda) → ● ○ ● ● ○.  Rueda de la taquilla: 1 a 31.
encendidas = [1, 0, 1, 1, 0]
valores = [2 ** (4 - i) for i in range(5)]          # 16 8 4 2 1, deducido solo de la regla
ok(valores == [16, 8, 4, 2, 1], "P1 valores deducidos de la regla: 16 · 8 · 4 · 2 · 1")
total = sum(v for v, e in zip(valores, encendidas) if e)
# unicidad: cada combinación de lámparas da un número distinto (representación binaria única) y cabe en la rueda
sumas = {sum(v for v, e in zip(valores, c) if e) for c in itertools.product([0, 1], repeat=5)}
ok(len(sumas) == 32, "P1 las 32 combinaciones de lámparas dan 32 números distintos (lectura única)")
ok(total == 22 and 1 <= total <= 31, f"P1 respuesta única: 16 + 4 + 2 = {total}")

# ---------------------------------------------------------------- P2 · El puente de la grieta (cruce_puente_linterna)
# Tú 1 min, Rosa 2, Bruno 5, Tomás 10. Tabla: máximo dos a la vez, al paso del más lento, siempre con el farol.
# El farol tiene aceite para 17 minutos. Pregunta: ¿quiénes tienen que cruzar juntos?
T = {"Tú": 1, "Rosa": 2, "Bruno": 5, "Tomás": 10}
todos = frozenset(T)
soluciones = []  # (tiempo, lista de viajes)
def explorar(lado_a, farol_en_a, t, viajes):
    if t > 17:
        return
    if not lado_a:
        soluciones.append((t, viajes))
        return
    if farol_en_a:
        for g in itertools.chain(itertools.combinations(sorted(lado_a), 2), itertools.combinations(sorted(lado_a), 1)):
            explorar(lado_a - set(g), False, t + max(T[x] for x in g), viajes + [("ida", g)])
    else:
        lado_b = todos - lado_a
        for g in itertools.chain(itertools.combinations(sorted(lado_b), 1), itertools.combinations(sorted(lado_b), 2)):
            explorar(lado_a | set(g), True, t + max(T[x] for x in g), viajes + [("vuelta", g)])
explorar(set(todos), True, 0, [])
minimo = min(s[0] for s in soluciones) if soluciones else None
ok(minimo == 17, f"P2 tiempo mínimo para cruzar los cuatro: {minimo} min (el farol da justo 17)")
juntos = all(any(d == "ida" and set(g) == {"Bruno", "Tomás"} for d, g in v) for _, v in soluciones)
ok(bool(soluciones) and juntos, f"P2 en TODAS las {len(soluciones)} maneras de cruzar en ≤ 17 min, Bruno y Tomás cruzan juntos")
# y la explicación de la voz es una de ellas
voz = [("ida", ("Rosa", "Tú")), ("vuelta", ("Tú",)), ("ida", ("Bruno", "Tomás")), ("vuelta", ("Rosa",)), ("ida", ("Rosa", "Tú"))]
t_voz = sum(max(T[x] for x in g) for _, g in voz)
ok(t_voz == 17, f"P2 el plan que explica la voz suma 2 + 1 + 10 + 2 + 2 = {t_voz} min")
# la idea ingenua (que tú acompañes a cada uno) no llega
ingenuo = 2 + 1 + 5 + 1 + 10
ok(ingenuo == 19 and ingenuo > 17, f"P2 la trampa (tú acompañas a cada uno) tarda {ingenuo} min: el farol se apaga")

# ---------------------------------------------------------------- P3 · El entibado (conteo_triangulos)
# Marco triangular: vértice V arriba; base con 4 puntos B0..B3 (dos postes interiores bajan de V a B1 y B2);
# un travesaño horizontal corta los cuatro… tres puntos internos y los dos lados: puntos M0..M3.
# Segmentos rectos (rectas completas): V-B0, V-B1, V-B2, V-B3, base B0-B3, travesaño M0-M3.
V = (0.0, 3.0)
B = [(-3.0, 0.0), (-1.0, 0.0), (1.0, 0.0), (3.0, 0.0)]
yM = 1.5
M = [(V[0] + (b[0] - V[0]) * (V[1] - yM) / (V[1] - b[1]), yM) for b in B]
puntos = {"V": V, **{f"B{i}": p for i, p in enumerate(B)}, **{f"M{i}": p for i, p in enumerate(M)}}
rectas = [{"V", f"M{i}", f"B{i}"} for i in range(4)] + [{"B0", "B1", "B2", "B3"}, {"M0", "M1", "M2", "M3"}]
def conectados(a, b):
    return any(a in r and b in r for r in rectas)
def colineales(a, b, c):
    (x1, y1), (x2, y2), (x3, y3) = puntos[a], puntos[b], puntos[c]
    return abs((x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1)) < 1e-9
tri = [t for t in itertools.combinations(sorted(puntos), 3)
       if conectados(t[0], t[1]) and conectados(t[1], t[2]) and conectados(t[0], t[2]) and not colineales(*t)]
ok(len(tri) == 12, f"P3 triángulos en el entibado: {len(tri)} (6 grandes hasta la base + 6 pequeños hasta el travesaño)")
grandes = [t for t in tri if "V" in t and sum(x.startswith("B") for x in t) == 2]
peques = [t for t in tri if "V" in t and sum(x.startswith("M") for x in t) == 2]
ok(len(grandes) == 6 and len(peques) == 6 and len(tri) == len(grandes) + len(peques), "P3 desglose de la voz: 6 + 6, y no hay ningún otro triángulo (los trapecios no cuentan)")

# ---------------------------------------------------------------- P4 · Los minerales a oscuras (principio_palomar)
# Saco: 5 de cuarzo, 4 de malaquita y 3 de pirita. A oscuras no se distinguen.
# ¿Cuántas piedras hay que sacar como mínimo para estar SEGURO de tener 2 piritas?
saco = {"cuarzo": 5, "malaquita": 4, "pirita": 3}
def seguro(n):
    # todas las extracciones posibles de n piedras (multiconjuntos alcanzables) contienen ≥ 2 piritas
    for c in range(saco["cuarzo"] + 1):
        for m in range(saco["malaquita"] + 1):
            p = n - c - m
            if 0 <= p <= saco["pirita"] and p < 2:
                return False
    return n <= sum(saco.values())
n_min = next(n for n in range(1, 13) if seguro(n))
ok(n_min == 11, f"P4 mínimo para asegurar dos piritas: {n_min} (5 de cuarzo + 4 de malaquita + 1 pirita = 10 sin asegurar)")
ok(not seguro(10) and all(seguro(n) for n in range(11, 13)), "P4 con 10 aún puede fallar; con 11 o 12, nunca")

print("TODO OK" if not fallos else f"{len(fallos)} FALLOS")
sys.exit(1 if fallos else 0)
