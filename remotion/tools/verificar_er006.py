"""Verificación por código de los 4 puzles de «El expreso de medianoche» (Escape Room #6, E60ES-ER-006).

Uso: python tools/verificar_er006.py   → imprime TODO OK o sale con código 1.
Cada comprobación demuestra que la respuesta es la ÚNICA que cumple el enunciado tal y como lo dice la voz.
(Claude, 30/11/2026)
"""
import itertools, sys, unicodedata
from fractions import Fraction as Fr

fallos = []
def ok(cond, msg):
    print(("OK   " if cond else "FALLO") + " · " + msg)
    if not cond:
        fallos.append(msg)

# ---------------------------------------------------------------- P1 · La maleta sin etiqueta (anagrama_destino)
# Siete fichas de madera sobre la maleta: A · E · I · L · L · S · V. Regla: forman el destino usando TODAS las
# fichas, sin que sobre ni falte ninguna. Tablero de destinos del furgón: AVILÉS, VILLENA, SEVILLA, VALLS.
def letras(p):
    p = unicodedata.normalize("NFD", p.upper())
    return sorted(c for c in p if c.isalpha() and unicodedata.category(c) != "Mn")
FICHAS = list("SLAVIEL")
DESTINOS = ["AVILÉS", "VILLENA", "SEVILLA", "VALLS"]
validos = [d for d in DESTINOS if letras(d) == sorted(FICHAS)]
ok(validos == ["SEVILLA"], f"P1 único destino que usa las 7 fichas exactas: {validos}")
ok(len(letras("AVILÉS")) == 6 and len(letras("VILLENA")) == 7 and "N" in letras("VILLENA"),
   "P1 trampas: AVILÉS deja una L suelta; VILLENA tiene 7 letras pero pide una N que no está")

# ---------------------------------------------------------------- P2 · Las nueve taquillas (cuadrado_magico_3x3)
# Taquillas numeradas del 1 al 9, una vez cada número, en 3 × 3. Cada fila, cada columna y las dos diagonales
# suman lo mismo. Se ven dos: arriba a la izquierda el 2, arriba en el centro el 7. ¿Qué número tiene la de abajo a la derecha?
def magico(c):
    f = [c[0:3], c[3:6], c[6:9]]
    s = [sum(r) for r in f] + [sum(c[i::3]) for i in range(3)] + [c[0] + c[4] + c[8], c[2] + c[4] + c[6]]
    return len(set(s)) == 1
sols = [c for c in itertools.permutations(range(1, 10)) if magico(c) and c[0] == 2 and c[1] == 7]
ok(len(sols) == 1, f"P2 un único cuadrado con 2 y 7 arriba: {sols}")
ok(sols and sols[0][8] == 8, "P2 respuesta: la taquilla de abajo a la derecha es la 8")
ok(sum(range(1, 10)) // 3 == 15, "P2 suma mágica deducible: 45 / 3 = 15")
centros = {c[4] for c in itertools.permutations(range(1, 10)) if magico(c)}
ok(centros == {5}, "P2 lo que dice la voz: en todo cuadrado así el centro es el 5 (el número del medio)")
ok(sols and sols[0][2] == 6 and sols[0][0] + sols[0][4] + sols[0][8] == 15, "P2 la voz: arriba 2 + 7 + 6; diagonal 2 + 5 + 8 = 15")

# ---------------------------------------------------------------- P3 · Los tres interruptores (interruptores_calor)
# Pasillo: tres interruptores A, B, C. Uno solo enciende la lámpara de la despensa (puerta cerrada, sin rendija).
# La puerta se abre una sola vez. Antes puedes mover los interruptores como quieras y esperar. Dentro ves si la
# lámpara luce y la tocas (caliente si ha estado encendida unos minutos). ¿Cómo sabes cuál es con una sola visita?
# Se exploran todos los planes: cada interruptor pasa por una secuencia de estados en dos tramos (espera larga,
# luego el momento de entrar). Observación al entrar: (luce, caliente).
def observa(plan, k):
    largo, final = plan[k]
    luce = final == 1
    caliente = largo == 1  # ha estado encendida el tramo largo
    return (luce, caliente)
planes = list(itertools.product(itertools.product([0, 1], repeat=2), repeat=3))
buenos = [p for p in planes if len({observa(p, k) for k in range(3)}) == 3]
ok(len(buenos) > 0, f"P3 existen planes que distinguen los 3 interruptores en una visita ({len(buenos)} de {len(planes)})")
# la respuesta del puzle es la idea: TODA solución necesita el calor de la bombilla (con la luz sola hay 2 lecturas para 3 interruptores)
ok(all(len({observa(p, k)[1] for k in range(3)}) == 2 for p in buenos), "P3 todas las soluciones usan el calor: hay un interruptor que se distingue solo al tocar la bombilla")
sin_calor = [p for p in planes if len({observa(p, k)[0] for k in range(3)}) == 3]
ok(sin_calor == [], "P3 mirando solo la luz no se puede (dos estados para tres interruptores)")
plan_voz = ((1, 0), (1, 1), (0, 0))  # A diez minutos y apagar, B encendido al entrar, C sin tocar
ok(plan_voz in buenos, "P3 el plan de la voz (A diez minutos y apagado, B encendido, C sin tocar) funciona")
lectura = {observa(plan_voz, k): "ABC"[k] for k in range(3)}
ok(lectura == {(False, True): "A", (True, True): "B", (False, False): "C"}, f"P3 lectura: apagada y caliente → A · luce → B · apagada y fría → C")

# ---------------------------------------------------------------- P4 · El regulador de la locomotora (velocidad_media_armonica)
# El tren subió el puerto a 30 km/h y lo bajó, por la misma vía, a 90 km/h. ¿Velocidad media de todo el tramo?
for d in [Fr(1), Fr(15), Fr(90), Fr(137, 3)]:
    vm = 2 * d / (d / 30 + d / 90)
    ok(vm == 45, f"P4 con {d} km de puerto: media = {vm} km/h (no depende de la distancia)")
ok((30 + 90) / 2 == 60 and 60 != 45, "P4 la trampa (media de las velocidades) da 60, que es falso")
DIAL = [40, 45, 50, 60]
ok([v for v in DIAL if v == 45] == [45], f"P4 una sola marca del regulador es correcta: 45 de {DIAL}")

print("TODO OK" if not fallos else f"{len(fallos)} FALLOS")
sys.exit(1 if fallos else 0)
