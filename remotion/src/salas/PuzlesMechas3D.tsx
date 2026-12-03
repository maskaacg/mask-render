import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import type {Tiempos} from './PuzlesSemana3D';

// ENIGMA 60 · Mar 1/12 · «Las dos mechas del pirotécnico» (familia mechas_tiempo, Claude, 30/11/2026).
// Dos mechas sobre un tablero vertical, encima de la mesa. Cada una tarda 60 min en arder entera, pero de
// forma IRREGULAR: el tiempo acumulado hasta la posición s es T(s) = 60·(s + a·sin(2πks)/(2πk)).
// Los parámetros (MECHA_COLOR, IRREGULAR) son los mismos que comprueba tools/verificar_mechas_20261201.py:
// la roja (dos puntas) se apaga a los 30 min con las llamas cruzándose lejos del centro; la azul, a los 45.
// Paleta única (PRODUCCION.md): MECHA_COLOR la usan la escena y los textos de la ficha (roja / azul).
// Geometría procedural de three.js (MIT) y texturas pintadas en canvas: sin recursos de terceros.
type V3 = [number, number, number];
type P = {p: Record<string, unknown>; tm: Tiempos};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.inOut(Easing.cubic);
const rampa = (t: number, a: number, b: number) => interpolate(t, [a, Math.max(a + 0.001, b)], [0, 1], {...clamp, easing: io});
const ini = (tm: Tiempos, id: string, d = 1e6) => tm.L[id]?.inicio ?? d;
const fin = (tm: Tiempos, id: string, d = 1e6) => tm.L[id]?.fin ?? d;
const durante = (tm: Tiempos, id: string) => interpolate(tm.t, [ini(tm, id) - 0.2, ini(tm, id) + 0.2, fin(tm, id), fin(tm, id) + 0.4], [0, 1, 1, 0], clamp);

export const MECHA_COLOR = {roja: '#d8352a', azul: '#2f6fe0', ceniza: '#2a2624', llama: '#ffb347'};
export const IRREGULAR = {roja: {a: 0.9, k: 1.5}, azul: {a: -0.9, k: 2.5}};
/** minutos acumulados hasta la posición s (0..1) de una mecha */
const T = (s: number, a: number, k: number) => 60 * (s + (a * Math.sin(2 * Math.PI * k * s)) / (2 * Math.PI * k));
/** posición a la que llega una llama que lleva `min` minutos ardiendo desde la izquierda */
const posIzq = (min: number, a: number, k: number) => {
	if (min <= 0) return 0;
	if (min >= 60) return 1;
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 40; i++) {
		const m = (lo + hi) / 2;
		if (T(m, a, k) < min) lo = m;
		else hi = m;
	}
	return lo;
};
/** desde la derecha: el tramo [s,1] tarda 60 - T(s) */
const posDer = (min: number, a: number, k: number) => (min <= 0 ? 1 : min >= 60 ? 0 : posIzq(60 - min, a, k));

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
const Rotulo: React.FC<{txt: string; pos: V3; w: number; h: number; fondo?: string; tinta?: string}> = ({txt, pos, w, h, fondo = '#f1e3c2', tinta = '#1d150b'}) => {
	const H = Math.max(32, Math.round((256 * h) / w));
	const tex = useMemo(
		() =>
			lienzo(256, H, (c) => {
				c.fillStyle = fondo;
				c.fillRect(0, 0, 256, H);
				c.fillStyle = tinta;
				c.textAlign = 'center';
				c.textBaseline = 'middle';
				let tam = Math.round(H * 0.72);
				c.font = `800 ${tam}px "Oswald", "DejaVu Sans", sans-serif`;
				while (c.measureText(txt).width > 236 && tam > 10) c.font = `800 ${--tam}px "Oswald", "DejaVu Sans", sans-serif`;
				c.fillText(txt, 128, H / 2 + 3);
			}),
		[txt, fondo, tinta, H],
	);
	return (
		<mesh position={pos}>
			<planeGeometry args={[w, h]} />
			<meshBasicMaterial map={tex} toneMapped={false} />
		</mesh>
	);
};
const Caja: React.FC<{p: V3; s: V3; c: string; m?: number; r?: number; e?: string; ei?: number}> = ({p, s, c, m = 0.1, r = 0.7, e, ei = 0}) => (
	<mesh position={p}>
		<boxGeometry args={s} />
		<meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} />
	</mesh>
);

const LARGO = 1.0; // metros de mecha en pantalla
/** tramo horizontal de cuerda entre s0 y s1 (0..1), centrado en x = 0 */
const Tramo: React.FC<{s0: number; s1: number; y: number; color: string; grosor: number; brillo?: number}> = ({s0, s1, y, color, grosor, brillo = 0}) => {
	if (s1 - s0 < 0.002) return null;
	const x0 = -LARGO / 2 + s0 * LARGO;
	const x1 = -LARGO / 2 + s1 * LARGO;
	return (
		<mesh position={[(x0 + x1) / 2, y, 0]} rotation={[0, 0, Math.PI / 2]}>
			<cylinderGeometry args={[grosor, grosor, x1 - x0, 12]} />
			<meshStandardMaterial color={color} roughness={0.85} emissive={color} emissiveIntensity={brillo} />
		</mesh>
	);
};
const Llama: React.FC<{s: number; y: number; t: number; semilla: number; v: number}> = ({s, y, t, semilla, v}) => {
	if (v <= 0.01) return null;
	const x = -LARGO / 2 + s * LARGO;
	const f = 1 + 0.18 * Math.sin(t * 23 + semilla * 3) + 0.1 * Math.sin(t * 37 + semilla);
	return (
		<group position={[x, y + 0.03 * f, 0.01]} scale={[v, v * f, v]}>
			<mesh>
				<coneGeometry args={[0.028, 0.1, 14]} />
				<meshBasicMaterial color={MECHA_COLOR.llama} toneMapped={false} transparent opacity={0.95} />
			</mesh>
			<mesh position={[0, -0.02, 0.005]}>
				<sphereGeometry args={[0.022, 12, 10]} />
				<meshBasicMaterial color="#fff1c4" toneMapped={false} />
			</mesh>
			<pointLight color="#ffb060" intensity={0.5 * v} distance={1.2} decay={2} />
		</group>
	);
};

/** una mecha completa: ceniza en los tramos quemados, cuerda de color en el tramo vivo y sus llamas */
const Mecha: React.FC<{y: number; color: string; izq: number | null; der: number | null; t: number; brillo: number; semilla: number; consumida?: boolean}> = ({y, color, izq, der, t, brillo, semilla, consumida}) => {
	const sI = izq ?? 0;
	const sD = der ?? 1;
	const viva = !consumida && sD - sI > 0.004;
	return (
		<group>
			{/* soportes de latón en los extremos */}
			{[-1, 1].map((l) => (
				<Caja key={l} p={[(l * LARGO) / 2 + l * 0.03, y, -0.02]} s={[0.03, 0.06, 0.04]} c="#b08a46" m={0.7} r={0.35} />
			))}
			<Tramo s0={0} s1={viva ? sI : 1} y={y} color={MECHA_COLOR.ceniza} grosor={0.007} />
			{viva && <Tramo s0={sD} s1={1} y={y} color={MECHA_COLOR.ceniza} grosor={0.007} />}
			{viva && <Tramo s0={sI} s1={sD} y={y} color={color} grosor={0.014} brillo={0.15 + 0.5 * brillo} />}
			{viva && izq !== null && <Llama s={sI} y={y} t={t} semilla={semilla} v={1} />}
			{viva && der !== null && <Llama s={sD} y={y} t={t} semilla={semilla + 5} v={1} />}
		</group>
	);
};

// ---------------------------------------------------------------- MAR 1/12 · Las dos mechas
const Mechas: React.FC<P> = ({tm}) => {
	const {t, c} = tm;
	// minutos simulados de la demostración (solo durante la solución):
	// l06 encender (0) · l07 la roja se consume (0→30) · l08 se enciende la otra punta de la azul (30) · l09 la azul se acaba (30→45)
	const a7 = ini(tm, 'l07');
	const b7 = Math.max(a7 + 4, fin(tm, 'l07'));
	const a9 = ini(tm, 'l09');
	const b9 = Math.max(a9 + 4, fin(tm, 'l09') - 1.2);
	const enciende = t >= ini(tm, 'l06') + 0.6;
	const otraPunta = t >= ini(tm, 'l08') + 0.8;
	const min = t < a7 ? 0 : t < b7 ? 30 * rampa(t, a7, b7) : t < a9 ? 30 : 30 + 15 * rampa(t, a9, b9);
	const {roja: R, azul: A} = IRREGULAR;
	// roja: dos puntas desde el minuto 0
	const rI = enciende ? posIzq(min, R.a, R.k) : null;
	const rD = enciende ? posDer(min, R.a, R.k) : null;
	// azul: una punta desde el 0; la otra desde el minuto 30
	const aI = enciende ? posIzq(min, A.a, A.k) : null;
	const aD = otraPunta ? posDer(min - 30, A.a, A.k) : null;
	const acabada = min >= 44.99;
	// la palanca del cierre baja al llegar a 45 y la puerta de la sala se abre (finSol)
	const palanca = rampa(t, b9 + 0.1, b9 + 0.9);
	// resaltes mientras la voz habla de las mechas (l03), de las puntas y las cerillas (l04)
	const brillo = durante(tm, 'l03');
	const cerillas = durante(tm, 'l04');
	const yR = 0.62;
	const yA = 0.36;
	return (
		<group position={[c[0], c[1], c[2] - 0.45]}>
			{/* tablero vertical de madera con dos raíles */}
			<Caja p={[0, 0.48, -0.06]} s={[1.3, 0.86, 0.04]} c="#4a3420" r={0.8} />
			<Caja p={[0, 0.05, 0.02]} s={[1.34, 0.1, 0.22]} c="#3a2816" r={0.8} />
			{/* rótulos de cada mecha, del mismo color que la cuerda */}
			<Rotulo txt="ROJA" pos={[-0.4, yR + 0.075, -0.035]} w={0.16} h={0.06} fondo={MECHA_COLOR.roja} tinta="#fff4e6" />
			<Rotulo txt="AZUL" pos={[-0.4, yA + 0.075, -0.035]} w={0.16} h={0.06} fondo={MECHA_COLOR.azul} tinta="#fff4e6" />
			<Mecha y={yR} color={MECHA_COLOR.roja} izq={rI} der={rD} t={t} brillo={brillo} semilla={1} />
			<Mecha y={yA} color={MECHA_COLOR.azul} izq={aI} der={aD} t={t} brillo={brillo} semilla={7} consumida={acabada} />
			{/* reloj de la demostración: minutos simulados */}
			{t > a7 - 0.4 && <Rotulo txt={`${Math.floor(min + 1e-6)} min`} pos={[0, 0.82, -0.035]} w={0.3} h={0.1} fondo="#121212" tinta={acabada ? '#3fd0c0' : '#ffd27a'} />}
			{/* caja de cerillas en la mesa, a la derecha */}
			<group position={[0.44, 0.02, 0.4]} rotation={[0, -0.4, 0]}>
				<Caja p={[0, 0.02, 0]} s={[0.16, 0.04, 0.1]} c="#c9a24a" e="#ffd27a" ei={0.35 * cerillas} />
				<Caja p={[0.0, 0.041, 0]} s={[0.12, 0.002, 0.07]} c="#7a1e18" />
				{[0, 1, 2].map((i) => (
					<group key={i} position={[-0.05 + i * 0.03, 0.046, 0.08 + i * 0.01]} rotation={[0, 0.3 * i, Math.PI / 2]}>
						<mesh>
							<cylinderGeometry args={[0.003, 0.003, 0.09, 6]} />
							<meshStandardMaterial color="#e7d3a6" />
						</mesh>
						<mesh position={[0, 0.047, 0]}>
							<sphereGeometry args={[0.006, 8, 6]} />
							<meshStandardMaterial color="#8a1a12" />
						</mesh>
					</group>
				))}
			</group>
			{/* cierre de tiempo con su palanca, a la izquierda */}
			<group position={[-0.44, 0.02, 0.4]}>
				<Caja p={[0, 0.08, 0]} s={[0.14, 0.16, 0.12]} c="#2a2f35" m={0.6} r={0.4} />
				<group position={[0, 0.17, 0]} rotation={[0.8 - palanca * 1.6, 0, 0]}>
					<Caja p={[0, 0.12, 0]} s={[0.02, 0.24, 0.02]} c="#c9c2b0" m={0.8} r={0.3} />
					<mesh position={[0, 0.25, 0]}>
						<sphereGeometry args={[0.03, 14, 10]} />
						<meshStandardMaterial color={palanca > 0.95 ? '#3fd0c0' : '#b3262b'} emissive={palanca > 0.95 ? '#3fd0c0' : '#b3262b'} emissiveIntensity={0.4} />
					</mesh>
				</group>
				<Rotulo txt="45:00" pos={[0, 0.1, 0.061]} w={0.12} h={0.05} fondo="#121212" tinta="#ffd27a" />
			</group>
		</group>
	);
};

export const PUZLES_MECHAS: Record<string, {C: React.FC<P>; sombras?: boolean}> = {
	mechas: {C: Mechas},
};
