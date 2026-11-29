import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import type {Tiempos} from './PuzlesSemana3D';

// ENIGMA 60 · Mecanismos 3D de «La mina del silencio» (Escape Room #5, Claude, 29/11/2026).
// Cuatro puzles de familias nuevas, verificados en tools/verificar_er005.py:
//   lamparas (codificación binaria) · puente (cruce con farol) · entibado (conteo de triángulos) · minerales (palomar).
// Los tiempos salen de las líneas de voz: cada mecanismo usa nombres cortos (`sol`, `ayuda`, `v1`…) que la ficha
// traduce con `alias` (en el largo, en la sala; en el corto, dentro de `puzle.alias`). Geometría procedural de
// three.js (MIT) y texturas pintadas en canvas: sin recursos de terceros.
// Paleta única (PRODUCCION.md): la definen MINERAL_COLOR y LAMPARA_COLOR, y la usan escena y textos.
type V3 = [number, number, number];
type P = {p: Record<string, unknown>; tm: Tiempos};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.inOut(Easing.cubic);
const rampa = (t: number, a: number, b: number) => interpolate(t, [a, Math.max(a + 0.001, b)], [0, 1], {...clamp, easing: io});
const linea = (p: P['p'], tm: Tiempos, k: string) => tm.L[((p.alias as Record<string, string>) ?? {})[k] ?? k];
/** inicio de la solución: alias `sol`, o justo al acabar los segundos de pensar */
const iniSol = (p: P['p'], tm: Tiempos) => linea(p, tm, 'sol')?.inicio ?? (tm.F.pensar?.fin ?? 1e6) + 0.3;
const durante = (p: P['p'], tm: Tiempos, k: string) => {
	const l = linea(p, tm, k);
	if (!l) return 0;
	return interpolate(tm.t, [l.inicio - 0.2, l.inicio + 0.2, l.fin, l.fin + 0.4], [0, 1, 1, 0], clamp);
};

export const LAMPARA_COLOR = {encendida: '#ffd27a', apagada: '#2b2722'};
export const MINERAL_COLOR: Record<string, string> = {cuarzo: '#eef0f2', malaquita: '#2f8a4a', pirita: '#d8b040'};
const TURQ = '#3fd0c0';
const AMBAR = '#F0B955';

const lienzo = (w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void) => {
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	pinta(cv.getContext('2d')!);
	const t = new THREE.CanvasTexture(cv);
	t.anisotropy = 8;
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};
const Rotulo: React.FC<{txt: string; pos: V3; w: number; h: number; fondo?: string; tinta?: string; rot?: V3; op?: number}> = ({txt, pos, w, h, fondo = '#f1e3c2', tinta = '#1d150b', rot = [0, 0, 0], op = 1}) => {
	const H = Math.max(32, Math.round((256 * h) / w));
	const T = useMemo(
		() =>
			lienzo(256, H, (c) => {
				c.fillStyle = fondo;
				c.fillRect(0, 0, 256, H);
				c.fillStyle = tinta;
				c.textAlign = 'center';
				c.textBaseline = 'middle';
				let tam = Math.round(H * 0.72);
				c.font = `800 ${tam}px "Oswald", "DejaVu Sans", sans-serif`;
				while (c.measureText(txt).width > 240 && tam > 10) c.font = `800 ${--tam}px "Oswald", "DejaVu Sans", sans-serif`;
				c.fillText(txt, 128, H / 2 + 3);
			}),
		[txt, fondo, tinta, H],
	);
	return (
		<mesh position={pos} rotation={rot}>
			<planeGeometry args={[w, h]} />
			<meshBasicMaterial map={T} toneMapped={false} transparent opacity={op} />
		</mesh>
	);
};
const Caja: React.FC<{p: V3; s: V3; c: string; m?: number; r?: number; e?: string; ei?: number; rot?: V3}> = ({p, s, c, m = 0.1, r = 0.75, e, ei = 0, rot = [0, 0, 0]}) => (
	<mesh position={p} rotation={rot}>
		<boxGeometry args={s} />
		<meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} />
	</mesh>
);
/** viga recta entre dos puntos del plano XY (z fija) */
const Viga: React.FC<{a: [number, number]; b: [number, number]; z?: number; g?: number; c?: string; e?: string; ei?: number}> = ({a, b, z = 0, g = 0.05, c = '#6a4a2a', e, ei = 0}) => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const L = Math.hypot(dx, dy);
	return <Caja p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} s={[L + g, g, g]} c={c} rot={[0, 0, Math.atan2(dy, dx)]} e={e} ei={ei} r={0.9} />;
};

// ================================================================ P1 · Las lámparas del capataz
// Cinco lámparas en una tabla; las encendidas forman el número en binario. Al resolver aparecen los valores,
// se suman las encendidas y la rueda de la taquilla gira hasta el resultado.
const Lamparas: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const enc = (p.encendidas as number[]) ?? [1, 0, 1, 1, 0];
	const resp = Number(p.respuesta ?? 22);
	const s0 = iniSol(p, tm);
	const valoresO = Math.max(durante(p, tm, 'ayuda'), rampa(t, s0 + 0.3, s0 + 1.0));
	const suma = rampa(t, s0 + 1.2, s0 + 3.2);
	const abre = rampa(t, (linea(p, tm, 'abre')?.inicio ?? s0 + 6) + 0.3, (linea(p, tm, 'abre')?.inicio ?? s0 + 6) + 2.0);
	const rueda = Math.round(interpolate(suma, [0, 1], [1, resp]));
	const parpadeo = 0.92 + 0.08 * Math.sin(t * 9.3) * Math.sin(t * 3.1);
	// en vertical (avance 9:16) la taquilla va debajo de la tabla, un poco más atrás y más pequeña
	const vert = !!p.vertical;
	const posTabla: V3 = vert ? [0, 1.45, 0.05] : [-0.25, 1.25, 0];
	const posTaq: V3 = vert ? [0.05, 0, -0.35] : [0.95, 0, 0.05];
	return (
		<group position={[c[0], c[1], c[2] - 0.55]}>
			{/* tabla de las lámparas */}
			<group position={posTabla}>
				<Caja p={[0, 0, -0.04]} s={[1.5, 0.62, 0.05]} c="#3a2a1c" />
				<Rotulo txt="LÁMPARAS DEL CAPATAZ" pos={[0, 0.23, 0.0]} w={0.9} h={0.09} fondo="#1a1410" tinta="#f1e3c2" />
				{enc.map((e, i) => {
					const x = -0.56 + i * 0.28;
					const v = 2 ** (enc.length - 1 - i);
					const marca = e ? rampa(t, s0 + 1.2 + i * 0.25, s0 + 1.5 + i * 0.25) : 0;
					return (
						<group key={i} position={[x, 0, 0]}>
							<Caja p={[0, 0.0, -0.005]} s={[0.05, 0.16, 0.03]} c="#1e1712" m={0.5} />
							<mesh position={[0, -0.02, 0.05]}>
								<sphereGeometry args={[0.085, 20, 14]} />
								<meshStandardMaterial color={e ? LAMPARA_COLOR.encendida : LAMPARA_COLOR.apagada} emissive={e ? LAMPARA_COLOR.encendida : '#000'} emissiveIntensity={e ? 1.6 * parpadeo : 0} roughness={0.3} toneMapped={false} />
							</mesh>
							{e ? <pointLight position={[0, -0.02, 0.2]} color={LAMPARA_COLOR.encendida} intensity={0.35} distance={0.9} /> : null}
							<Rotulo txt={String(v)} pos={[0, -0.2, 0.01]} w={0.2} h={0.1} fondo={marca > 0.5 ? TURQ : '#f1e3c2'} op={valoresO} />
						</group>
					);
				})}
			</group>
			{/* taquilla con rueda 1-31 */}
			<group position={posTaq} scale={vert ? 0.72 : 1}>
				<Caja p={[0, 0.75, -0.12]} s={[0.5, 1.5, 0.36]} c="#4a4e52" m={0.6} r={0.45} />
				{/* la llave de la galería, dentro */}
				<Caja p={[0, 0.85, 0.02]} s={[0.04, 0.2, 0.015]} c="#8a8478" m={0.8} r={0.3} e={TURQ} ei={abre * 0.4} />
				<Rotulo txt="GALERÍA NORTE" pos={[0, 0.68, 0.03]} w={0.28} h={0.06} op={abre} />
				<group position={[-0.25, 0.75, 0.065]} rotation={[0, -abre * 1.6, 0]}>
					<Caja p={[0.25, 0, 0]} s={[0.48, 1.46, 0.03]} c="#5a6066" m={0.6} r={0.4} />
					<Rotulo txt="1 – 31" pos={[0.25, 0.42, 0.02]} w={0.24} h={0.07} fondo="#1a1410" tinta="#f1e3c2" />
					<mesh position={[0.25, 0.2, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
						<cylinderGeometry args={[0.1, 0.1, 0.03, 28]} />
						<meshStandardMaterial color="#2a2c2e" metalness={0.8} roughness={0.3} />
					</mesh>
					<Rotulo txt={String(rueda)} pos={[0.25, 0.2, 0.045]} w={0.14} h={0.1} fondo={suma > 0.99 ? TURQ : '#1a1410'} tinta={suma > 0.99 ? '#0b0806' : '#f1e3c2'} />
				</group>
			</group>
			<pointLight position={[-0.2, 1.4, 1.0]} color="#ffe6c0" intensity={1.6} distance={3.2} />
		</group>
	);
};

// ================================================================ P2 · El puente de la grieta
// Dos repisas de roca y una tabla. Cuatro mineros (nombre y minutos sobre la cabeza) y un farol.
// Viajes v1…v5 (alias de las líneas de la solución): Rosa+Tú · Tú · Bruno+Tomás · Rosa · Rosa+Tú.
const PERSONAS = [
	{n: 'TÚ', m: 1},
	{n: 'ROSA', m: 2},
	{n: 'BRUNO', m: 5},
	{n: 'TOMÁS', m: 10},
];
const VIAJES: number[][] = [[0, 1], [0], [2, 3], [1], [0, 1]];
const SLOT_A = [-1.45, -1.2, -0.95, -0.7];
const SLOT_B = [0.7, 0.95, 1.2, 1.45];
const Minero: React.FC<{x: number; y: number; n: string; m: number; foco: number; paso: number}> = ({x, y, n, m, foco, paso}) => (
	<group position={[x, y, 0]}>
		<group position={[0, Math.abs(Math.sin(paso * 9)) * 0.02, 0]}>
			<mesh position={[0, 0.2, 0]}>
				<cylinderGeometry args={[0.065, 0.08, 0.32, 14]} />
				<meshStandardMaterial color="#3e4a5a" roughness={0.85} emissive={TURQ} emissiveIntensity={foco * 0.35} />
			</mesh>
			<mesh position={[0, 0.43, 0]}>
				<sphereGeometry args={[0.065, 16, 12]} />
				<meshStandardMaterial color="#c99a78" roughness={0.8} />
			</mesh>
			<mesh position={[0, 0.48, 0]}>
				<sphereGeometry args={[0.072, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
				<meshStandardMaterial color="#d9c27a" roughness={0.5} />
			</mesh>
		</group>
		<Rotulo txt={n} pos={[0, 0.66, 0.02]} w={0.26} h={0.075} fondo={foco > 0.3 ? TURQ : '#f1e3c2'} />
		<Rotulo txt={`${m} min`} pos={[0, 0.58, 0.02]} w={0.2} h={0.06} fondo="#1a1410" tinta="#f1e3c2" />
	</group>
);
const Puente: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const ALTO = 0.42;
	// estado: lado (0 = izquierda, 1 = derecha) de cada persona y del farol tras cada viaje; posición animada
	const pasos = VIAJES.map((g, k) => {
		const l = linea(p, tm, `v${k + 1}`);
		const a = l ? l.inicio + 0.2 : 1e6;
		const b = l ? Math.min(l.fin, a + 2.6) : 1e6;
		return {g, a, b, k: rampa(t, a, b)};
	});
	const lado = [0, 0, 0, 0];
	const x = PERSONAS.map((_, i) => SLOT_A[i]);
	const andando = [0, 0, 0, 0];
	const foco = [0, 0, 0, 0];
	let farolX = SLOT_A[0] + 0.12;
	for (const s of pasos) {
		if (s.k <= 0) break;
		for (const i of s.g) {
			const desde = lado[i] === 0 ? SLOT_A[i] : SLOT_B[i];
			const hasta = lado[i] === 0 ? SLOT_B[i] : SLOT_A[i];
			x[i] = desde + (hasta - desde) * s.k;
			if (s.k < 1) andando[i] = t;
			if (t < s.b + 0.6) foco[i] = 1;
			if (s.k >= 1) lado[i] = 1 - lado[i];
		}
		farolX = x[s.g[0]] + 0.12; // el farol va con quien cruza
	}
	// altura: sobre la tabla y las repisas a la misma cota
	const sobre = (xx: number) => ALTO + (Math.abs(xx) < 0.5 ? -0.015 * Math.cos((xx / 0.5) * (Math.PI / 2)) : 0);
	const ayuda = durante(p, tm, 'ayuda');
	return (
		<group position={[c[0], c[1], c[2] - 0.45]}>
			{/* repisas y grieta */}
			<Caja p={[-1.15, ALTO / 2, 0]} s={[1.3, ALTO, 0.9]} c="#3a3028" r={0.95} />
			<Caja p={[1.15, ALTO / 2, 0]} s={[1.3, ALTO, 0.9]} c="#3a3028" r={0.95} />
			<Caja p={[0, 0.01, 0]} s={[1.0, 0.02, 0.9]} c="#050404" r={1} />
			{/* tabla */}
			<Caja p={[0, ALTO - 0.01, 0]} s={[1.2, 0.035, 0.22]} c="#7a5a34" r={0.85} e={TURQ} ei={ayuda * 0.25} />
			<Rotulo txt="MÁX. 2 PERSONAS" pos={[0, ALTO + 0.012, 0.0]} w={0.5} h={0.07} rot={[-Math.PI / 2, 0, 0]} fondo="#1a1410" tinta="#f1e3c2" />
			{PERSONAS.map((pp, i) => (
				<Minero key={pp.n} x={x[i]} y={sobre(x[i])} n={pp.n} m={pp.m} foco={foco[i]} paso={andando[i]} />
			))}
			{/* farol: viaja con el grupo que cruza */}
			<group position={[farolX + 0.04, ALTO + 0.22, 0.16]}>
				<Caja p={[0, 0.07, 0]} s={[0.06, 0.015, 0.06]} c="#2a221a" m={0.6} />
				<mesh>
					<sphereGeometry args={[0.04, 14, 10]} />
					<meshStandardMaterial color={LAMPARA_COLOR.encendida} emissive={LAMPARA_COLOR.encendida} emissiveIntensity={2} toneMapped={false} />
				</mesh>
				<pointLight color="#ffd8a0" intensity={1.2} distance={1.6} />
			</group>
			<pointLight position={[0, 1.6, 1.2]} color="#ffe6c0" intensity={1.4} distance={4} />
		</group>
	);
};

// ================================================================ P3 · El entibado
// Marco triangular de vigas: vértice arriba, dos postes interiores y un travesaño. Al resolver se iluminan
// los 6 triángulos grandes (hasta la base, en ámbar) y después los 6 pequeños (hasta el travesaño, en turquesa).
const Entibado: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const k = 0.3; // metros por unidad del dibujo del verificador
	const V: [number, number] = [0, 3 * k];
	const B: [number, number][] = [-3, -1, 1, 3].map((x) => [x * k, 0]);
	const yM = 1.5 * k;
	const M: [number, number][] = B.map((b) => [V[0] + (b[0] - V[0]) * ((V[1] - yM) / (V[1] - b[1])), yM]);
	const pares: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]];
	const lg = linea(p, tm, 'grandes');
	const lp = linea(p, tm, 'peques');
	const ilum = (l: {inicio: number; fin: number} | undefined, i: number) => {
		if (!l) return 0;
		const d = Math.max(0.4, (l.fin - l.inicio - 0.4) / 6);
		const a = l.inicio + 0.2 + i * d;
		return interpolate(t, [a, a + 0.15, a + d, a + d + 0.2], [0, 1, 1, 0], clamp);
	};
	const fin = lp ? rampa(t, lp.fin + 0.3, lp.fin + 1.0) : 0;
	const forma = (pts: [number, number][]) => {
		const s = new THREE.Shape();
		s.moveTo(pts[0][0], pts[0][1]);
		for (const q of pts.slice(1)) s.lineTo(q[0], q[1]);
		s.closePath();
		return s;
	};
	const triG = useMemo(() => pares.map(([a, b]) => new THREE.ShapeGeometry(forma([V, B[a], B[b]]))), []);
	const triP = useMemo(() => pares.map(([a, b]) => new THREE.ShapeGeometry(forma([V, M[a], M[b]]))), []);
	const madera = '#7a5432';
	return (
		<group position={[c[0] + 0.35, c[1] + 0.25, c[2] - 0.75]}>
			{/* tablero de fondo para que el marco se lea contra la roca */}
			<Caja p={[0, 0.45, -0.06]} s={[2.1, 1.15, 0.03]} c="#1c1814" r={1} />
			{triG.map((g, i) => (
				<mesh key={`g${i}`} geometry={g} position={[0, 0, -0.03 + i * 0.0005]}>
					<meshBasicMaterial color={AMBAR} transparent opacity={0.8 * ilum(lg, i)} toneMapped={false} />
				</mesh>
			))}
			{triP.map((g, i) => (
				<mesh key={`p${i}`} geometry={g} position={[0, 0, -0.02 + i * 0.0005]}>
					<meshBasicMaterial color={TURQ} transparent opacity={0.6 * ilum(lp, i)} toneMapped={false} />
				</mesh>
			))}
			{B.map((b, i) => (
				<Viga key={`v${i}`} a={V} b={b} c={madera} e={TURQ} ei={fin * 0.1} />
			))}
			<Viga a={B[0]} b={B[3]} c={madera} e={TURQ} ei={fin * 0.1} />
			<Viga a={M[0]} b={M[3]} c={madera} e={TURQ} ei={fin * 0.1} />
			{/* contador en la placa de la puerta */}
			<group position={[1.35, 0.55, 0.1]}>
				<Caja p={[0, 0, -0.02]} s={[0.42, 0.5, 0.04]} c="#3a3a3e" m={0.6} r={0.4} />
				<Rotulo txt="TRIÁNGULOS" pos={[0, 0.15, 0.005]} w={0.36} h={0.07} fondo="#1a1410" tinta="#f1e3c2" />
				<Rotulo txt={fin > 0.5 ? String(p.respuesta ?? 12) : '?'} pos={[0, -0.05, 0.005]} w={0.2} h={0.18} fondo={fin > 0.5 ? TURQ : '#1a1410'} tinta={fin > 0.5 ? '#0b0806' : '#f1e3c2'} />
			</group>
			<pointLight position={[0.2, 1.2, 1.2]} color="#ffe6c0" intensity={1.8} distance={3.5} />
		</group>
	);
};

// ================================================================ P4 · Los minerales a oscuras
// Saco con 5 de cuarzo, 4 de malaquita y 3 de pirita. En la pista se ven los tres montones; al resolver,
// las piedras salen en el peor orden posible (todo el cuarzo, toda la malaquita y después pirita) y se cuentan.
const Minerales: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const cant = (p.cantidades as Record<string, number>) ?? {cuarzo: 5, malaquita: 4, pirita: 3};
	const orden = (p.orden_peor as string[]) ?? ['cuarzo', 'cuarzo', 'cuarzo', 'cuarzo', 'cuarzo', 'malaquita', 'malaquita', 'malaquita', 'malaquita', 'pirita', 'pirita'];
	const muestra = Math.max(durante(p, tm, 'ayuda'), 0);
	const ls = linea(p, tm, 'saca');
	const a0 = ls ? ls.inicio + 0.3 : iniSol(p, tm) + 2;
	const d = ls ? Math.max(0.25, (ls.fin - ls.inicio - 0.6) / orden.length) : 0.5;
	const lu = linea(p, tm, 'ultima');
	const nAntes = lu ? orden.length - 1 : orden.length;
	const dd = ls ? Math.max(0.25, (ls.fin - ls.inicio - 0.6) / nAntes) : d;
	const sacadas = orden.map((_, i) => (lu && i === orden.length - 1 ? rampa(t, lu.inicio + 0.3, lu.inicio + 0.8) : rampa(t, a0 + i * dd, a0 + i * dd + dd * 0.9)));
	const n = sacadas.filter((s) => s > 0.5).length;
	const oscuro = interpolate(t, [(linea(p, tm, 'oscuro')?.inicio ?? 1e6), (linea(p, tm, 'oscuro')?.inicio ?? 1e6) + 1.2], [0, 1], clamp);
	const piedra = (tipo: string, pos: V3, i: number, s = 1) => (
		<mesh key={`${tipo}${i}`} position={pos} rotation={[i * 0.7, i * 1.3, 0]} scale={s}>
			<dodecahedronGeometry args={[0.055, 0]} />
			<meshStandardMaterial color={MINERAL_COLOR[tipo]} roughness={tipo === 'pirita' ? 0.3 : 0.6} metalness={tipo === 'pirita' ? 0.7 : 0.05} />
		</mesh>
	);
	const montones = ['cuarzo', 'malaquita', 'pirita'];
	return (
		<group position={[c[0] + 0.2, c[1], c[2] - 0.45]}>
			{/* mesa */}
			<Caja p={[0, 0.72, 0]} s={[2.1, 0.05, 0.7]} c="#5a4028" r={0.9} />
			{[-0.95, 0.95].map((x) => (
				<Caja key={x} p={[x, 0.36, 0]} s={[0.06, 0.72, 0.6]} c="#3a2818" />
			))}
			{/* saco */}
			<mesh position={[-0.7, 0.92, -0.05]} scale={[1, 1.15, 1]}>
				<sphereGeometry args={[0.2, 20, 14]} />
				<meshStandardMaterial color="#8a7050" roughness={1} />
			</mesh>
			<Rotulo txt="SACO" pos={[-0.7, 1.22, 0.1]} w={0.22} h={0.07} fondo="#1a1410" tinta="#f1e3c2" />
			{/* montones de muestra (pista) */}
			{montones.map((m, j) =>
				Array.from({length: cant[m]}, (_, i) => piedra(m, [-0.15 + j * 0.42 + (i % 3) * 0.09 - 0.09, 0.79 + Math.floor(i / 3) * 0.08, 0.18 - (i % 2) * 0.06], i, muestra > 0.05 ? 1 : 0.001)),
			)}
			{montones.map((m, j) => (
				<Rotulo key={m} txt={`${cant[m]} ${m.toUpperCase()}`} pos={[-0.15 + j * 0.42, 1.03, 0.2]} w={0.36} h={0.07} fondo="#1a1410" tinta={MINERAL_COLOR[m]} op={muestra} />
			))}
			{/* fila de piedras sacadas (peor caso) */}
			{orden.map((m, i) => (sacadas[i] > 0.01 ? piedra(m, [-0.45 + i * 0.12, 0.8 + (1 - sacadas[i]) * 0.25, 0.25], 100 + i, Math.max(0.001, sacadas[i])) : null))}
			<group position={[1.05, 1.15, -0.15]}>
				<Caja p={[0, 0, -0.02]} s={[0.4, 0.34, 0.03]} c="#1a1410" />
				<Rotulo txt="SACADAS" pos={[0, 0.09, 0.0]} w={0.32} h={0.07} fondo="#1a1410" tinta="#f1e3c2" />
				<Rotulo txt={String(n)} pos={[0, -0.05, 0.0]} w={0.18} h={0.14} fondo={n >= orden.length ? TURQ : '#1a1410'} tinta={n >= orden.length ? '#0b0806' : '#f1e3c2'} />
			</group>
			{/* ranuras del montacargas: solo pirita */}
			<group position={[1.05, 0.78, -0.2]}>
				{[-0.07, 0.07].map((x, i) => (
					<mesh key={i} position={[x, 0, 0]}>
						<cylinderGeometry args={[0.05, 0.05, 0.03, 18]} />
						<meshStandardMaterial color={n >= orden.length - (1 - i) ? MINERAL_COLOR.pirita : '#222'} emissive={n >= orden.length - (1 - i) ? MINERAL_COLOR.pirita : '#000'} emissiveIntensity={0.5} />
					</mesh>
				))}
			</group>
			<pointLight position={[0, 1.6, 1.0]} color="#ffe6c0" intensity={1.8 * (1 - 0.55 * oscuro)} distance={3.4} />
		</group>
	);
};

export const PUZLES_MINA: Record<string, {C: React.FC<P>; sombras?: boolean}> = {
	lamparas: {C: Lamparas},
	puente: {C: Puente},
	entibado: {C: Entibado},
	minerales: {C: Minerales},
};
