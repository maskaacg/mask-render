"""Verificación por código de «Las dos mechas del pirotécnico» (E60ES-AC-20261201, familia mechas_tiempo).

Uso: python tools/verificar_mechas_20261201.py  → imprime TODO OK o sale con código 1.

Enunciado tal y como lo dice la voz: dos mechas iguales; cada una tarda exactamente 60 min en arder
entera, pero de forma irregular (no se puede medir por longitud). No se pueden cortar: solo se
pueden encender por sus puntas, en el momento inicial o cuando otra llama se apaga (los únicos
instantes que se pueden reconocer sin reloj). ¿Cómo se cuentan 45 min exactos desde que se enciende
la primera?

Se exploran TODAS las estrategias (qué puntas se encienden en cada instante reconocible) y se comprueba:
1. que 45 min se puede medir;
2. que todas las estrategias que lo miden son la misma salvo el nombre de las mechas: una por las
   dos puntas y la otra por una, y la otra punta de esta segunda al apagarse la primera;
3. que la mecha irregular de la animación cumple lo que se ve: la roja (dos puntas) se apaga a los
   30 min con las llamas cruzándose LEJOS del centro, y la azul se apaga a los 45 min.
(Claude, 30/11/2026)
"""
import itertools, math, sys
from fractions import Fraction as Fr

fallos = []
def ok(c, m):
    print(("OK   " if c else "FALLO") + " · " + m)
    if not c:
        fallos.append(m)

# estado de una mecha: (restante en minutos si ardiera por una punta, puntas encendidas 0/1/2)
# acciones en un instante: encender 0, 1 o 2 puntas más de cada mecha no consumida
def explorar():
    resultados = []  # (instantes de evento, plan)
    def paso(t, mechas, plan, eventos):
        # opciones de encendido en este instante
        opciones = []
        for i, (r, p) in enumerate(mechas):
            opciones.append([q for q in range(p, 3)] if r > 0 else [p])
        for elec in itertools.product(*opciones):
            nuevas = [(r, q) for (r, _), q in zip(mechas, elec)]
            cambio = [q - p for (_, p), q in zip(mechas, elec)]
            plan2 = plan + ([(t, tuple(cambio))] if any(cambio) else [])
            ardiendo = [(r / q, i) for i, (r, q) in enumerate(nuevas) if r > 0 and q > 0]
            if not ardiendo:
                resultados.append((eventos, plan2))
                continue
            dt = min(x for x, _ in ardiendo)
            t2 = t + dt
            sig = [(r - dt * q if q > 0 else r, q if r - dt * q > 0 else 0) for (r, q) in nuevas]
            sig = [(max(Fr(0), r), q) for r, q in sig]
            paso(t2, sig, plan2, eventos + [t2])
    paso(Fr(0), [(Fr(60), 0), (Fr(60), 0)], [], [])
    return resultados

res = explorar()
mide45 = [(ev, pl) for ev, pl in res if Fr(45) in ev]
ok(len(mide45) > 0, f"45 min se pueden medir ({len(res)} estrategias exploradas, {len(mide45)} lo consiguen)")
def normal(pl):
    # nombre de mecha irrelevante: ordena para que la «roja» sea la que se enciende por dos puntas al inicio
    for perm in [(0, 1), (1, 0)]:
        q = [(t, tuple(c[j] for j in perm)) for t, c in pl]
        if q and q[0][0] == 0 and q[0][1] == (2, 1):
            return tuple(q)
    return tuple(pl)
formas = {normal(pl) for _, pl in mide45}
esperada = ((Fr(0), (2, 1)), (Fr(30), (0, 1)))
ok(formas == {esperada}, f"única forma (salvo el nombre de las mechas): roja por 2 puntas + azul por 1 al empezar; otra punta de la azul a los 30 min → {sorted(formas)}")
eventos = sorted({float(e) for ev, _ in res for e in ev})
ok(eventos == [30.0, 45.0, 60.0, 90.0, 120.0], f"instantes reconocibles con dos mechas: {eventos} (45 es el único que no es múltiplo de 30)")

# --- mechas irregulares de la animación (PuzlesMechas3D.tsx): tiempo acumulado T(s), s ∈ [0,1]
def T(s, a, k):
    return 60 * (s + a * math.sin(2 * math.pi * k * s) / (2 * math.pi * k))
ROJA, AZUL = (0.9, 1.5), (-0.9, 2.5)
for nombre, (a, k) in (("roja", ROJA), ("azul", AZUL)):
    mono = all(1 + a * math.cos(2 * math.pi * k * s / 1000) > 0 for s in range(1001))
    ok(mono and abs(T(1, a, k) - 60) < 1e-9, f"mecha {nombre}: arde siempre hacia delante y tarda 60 min entera")
    ok(abs(T(0.5, a, k) - 30) > 3, f"mecha {nombre}: media mecha NO son 30 min (T(½) = {T(0.5, a, k):.1f} min)")
def cruce(a, k, objetivo):
    lo, hi = 0.0, 1.0
    for _ in range(60):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if T(m, a, k) < objetivo else (lo, m)
    return lo
s_roja = cruce(*ROJA, 30)
ok(abs(s_roja - 0.5) > 0.05, f"las llamas de la roja se cruzan en s = {s_roja:.3f} (lejos del centro) a los 30 min")
s_azul = cruce(*AZUL, 45)
ok(0 < s_azul < 1, f"las llamas de la azul se cruzan en s = {s_azul:.3f} a los 45 min")

print("TODO OK" if not fallos else f"{len(fallos)} FALLOS")
sys.exit(1 if fallos else 0)
