import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import type {Tiempos} from './PuzlesSemana3D';

// ENIGMA 60 · acertijos del jue 3/12 y vie 4/12/2026 (Claude, productor automático, 1/12/2026).
// - «Los seis vasos del tabernero» (familia vasos_alternos_un_toque): tools/verificar_vasos_20261203.py
// - «El caracol del invernadero» (familia avance_con_retroceso): tools/verificar_caracol_20261204.py
// - «La polilla del encuadernador» (dom 6/12, familia orientacion_paginas_estanteria): tools/verificar_polilla_20261206.py
// El puzle vive en la sala en 3D (PRODUCCION.md): lo que se ve es lo que se razona, y la animación sigue a la voz
// (`tm.L`). Paleta única: VINO_COLOR / CARACOL_COLOR los usan la escena y los paneles de la ficha.
// Geometría procedural de three.js (MIT) y texturas pintadas en canvas: sin recursos de terceros.
type V3 = [number, number, number];
type P = {p: Record<string, unknown>; tm: Tiempos};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.inOut(Easing.cubic);
const rampa = (t: number, a: number, b: number) => interpolate(t, [a, Math.max(a + 0.001, b)], [0, 1], {...clamp, easing: io});
const ini = (tm: Tiempos, id: string, d = 1e6) => tm.L[id]?.inicio ?? d;
const fin = (tm: Tiempos, id: string, d = 1e6) => tm.L[id]?.fin ?? d;
const durante = (tm: Tiempos, id: string) => interpolate(tm.t, [ini(tm, id) - 0.2, ini(tm, id) + 0.2, fin(tm, id), fin(tm, id) + 0.4], [0, 1, 1, 0], clamp);

export const VINO_COLOR = '#c4213f';
export const RESUELTO = '#3fd0c0';
export const CARACOL_COLOR = {concha: '#b8733a', espiral: '#5a3014', cuerpo: '#d9c79a', dia: '#ffd27a', noche: '#8fb4ff'};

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
const Rotulo: React.FC<{txt: string; pos: V3; w: number; h: number; fondo?: string; tinta?: string; rot?: V3}> = ({txt, pos, w, h, fondo = '#f1e3c2', tinta = '#1d150b', rot = [0, 0, 0]}) => {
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
		<mesh position={pos} rotation={rot}>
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

// ---------------------------------------------------------------- JUE 3/12 · Los seis vasos del tabernero
const VASO_R = 0.062;
const VASO_H = 0.21;
const PASO = 0.175;
const BARRA_Y = 0.22; // altura de la barra sobre la mesa
const xVaso = (i: number) => (i - 2.5) * PASO;

/** vaso de cristal con su nivel de vino (0..1); el anillo de luz bajo el vaso es neutro o turquesa */
const Vaso: React.FC<{nivel: number; luz: number; ok: number}> = ({nivel, luz, ok}) => (
	<group>
		{/* cristal */}
		<mesh position={[0, VASO_H / 2, 0]}>
			<cylinderGeometry args={[VASO_R, VASO_R * 0.82, VASO_H, 28, 1, true]} />
			<meshStandardMaterial color="#e8f1f4" transparent opacity={0.28} roughness={0.08} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
		</mesh>
		<mesh position={[0, 0.006, 0]}>
			<cylinderGeometry args={[VASO_R * 0.82, VASO_R * 0.82, 0.012, 28]} />
			<meshStandardMaterial color="#dfe9ec" transparent opacity={0.55} roughness={0.1} />
		</mesh>
		<mesh position={[0, VASO_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
			<torusGeometry args={[VASO_R, 0.0035, 8, 32]} />
			<meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.25} />
		</mesh>
		{/* vino */}
		{nivel > 0.01 && (
			<mesh position={[0, 0.012 + (VASO_H * 0.72 * nivel) / 2, 0]}>
				<cylinderGeometry args={[VASO_R * (0.84 + 0.12 * nivel) - 0.006, VASO_R * 0.8 - 0.004, VASO_H * 0.72 * nivel, 28]} />
				<meshStandardMaterial color={VINO_COLOR} roughness={0.25} emissive={VINO_COLOR} emissiveIntensity={0.18} />
			</mesh>
		)}
		{/* luz bajo el vaso mientras la voz lo nombra (blanca cálida) o al resolver (turquesa) */}
		{(luz > 0.01 || ok > 0.01) && (
			<mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<ringGeometry args={[VASO_R * 1.05, VASO_R * 1.45, 32]} />
				<meshBasicMaterial color={ok > 0.5 ? RESUELTO : '#fff1d0'} transparent opacity={Math.max(luz, ok) * 0.95} toneMapped={false} />
			</mesh>
		)}
	</group>
);

const Vasos: React.FC<P> = ({tm}) => {
	const {t, c} = tm;
	// l02: se nombran los tres llenos y luego los tres vacíos; l06: el segundo; l07: verterlo en el quinto
	const a2 = ini(tm, 'l02');
	const b2 = fin(tm, 'l02');
	const m2 = (a2 + b2) / 2;
	const llenos02 = interpolate(t, [a2, a2 + 0.3, m2, m2 + 0.3], [0, 1, 1, 0], clamp);
	const vacios02 = interpolate(t, [m2, m2 + 0.3, b2, b2 + 0.4], [0, 1, 1, 0], clamp);
	const a7 = ini(tm, 'l07');
	const b7 = Math.max(a7 + 4, fin(tm, 'l07'));
	const D = b7 - a7;
	const sube = rampa(t, ini(tm, 'l06') + 0.8, fin(tm, 'l06')); // se levanta el vaso 2
	const ir = rampa(t, a7, a7 + 0.3 * D); // viaja hasta encima del 5
	const inclina = interpolate(t, [a7 + 0.3 * D, a7 + 0.4 * D, a7 + 0.62 * D, a7 + 0.7 * D], [0, 1, 1, 0], clamp);
	const vierte = rampa(t, a7 + 0.36 * D, a7 + 0.64 * D); // vino que pasa del 2 al 5
	const vuelve = rampa(t, a7 + 0.72 * D, b7); // de vuelta a su hueco
	const enCurso = t > a7 + 0.36 * D && t < a7 + 0.64 * D;
	const ok = rampa(t, ini(tm, 'l08') + 0.2, ini(tm, 'l08') + 0.8);
	const niveles = [1, 1 - vierte, 1, 0, vierte, 0];
	// posición del vaso 2 (índice 1): sube, va a la izquierda del 5 y se inclina hacia él
	const x0 = xVaso(1);
	const xDest = xVaso(4) - VASO_R * 2.1;
	const x2 = x0 + (xDest - x0) * ir * (1 - vuelve);
	const y2 = BARRA_Y + (0.12 * sube + 0.2 * ir) * (1 - vuelve);
	const giro = -1.25 * inclina;
	// chorro de vino del borde del 2 a la boca del 5
	const bocaX = x2 + Math.sin(-giro) * VASO_H * 0.95;
	const bocaY = y2 + Math.cos(giro) * VASO_H * 0.95;
	const destY = BARRA_Y + VASO_H * 0.3;
	const luzN = (i: number) => (i < 3 ? llenos02 : vacios02) + (i === 1 ? durante(tm, 'l06') : 0) + (i === 4 ? durante(tm, 'l07') * (1 - vierte) : 0);
	return (
		<group position={[c[0], c[1], c[2] - 0.4]}>
			{/* barra de la taberna con un hueco tallado para cada vaso */}
			<Caja p={[0, BARRA_Y / 2, 0]} s={[1.22, BARRA_Y, 0.3]} c="#5a3a22" r={0.65} />
			<Caja p={[0, BARRA_Y - 0.008, 0]} s={[1.26, 0.016, 0.34]} c="#7a5232" r={0.5} />
			{Array.from({length: 6}, (_, i) => (
				<group key={i}>
					<mesh position={[xVaso(i), BARRA_Y + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
						<circleGeometry args={[VASO_R * 0.95, 28]} />
						<meshStandardMaterial color="#2a1a0e" roughness={0.9} />
					</mesh>
					<Rotulo txt={String(i + 1)} pos={[xVaso(i), BARRA_Y * 0.55, 0.151]} w={0.085} h={0.085} fondo="#f1e3c2" tinta="#1d150b" />
				</group>
			))}
			{/* vasos fijos (todos menos el 2, que se mueve) */}
			{[0, 2, 3, 4, 5].map((i) => (
				<group key={i} position={[xVaso(i), BARRA_Y, 0]}>
					<Vaso nivel={niveles[i]} luz={Math.min(1, luzN(i))} ok={i % 2 === 0 ? ok : 0} />
				</group>
			))}
			<group position={[x2, y2, 0]} rotation={[0, 0, giro]}>
				<Vaso nivel={niveles[1]} luz={Math.min(1, luzN(1))} ok={0} />
			</group>
			{enCurso && (
				<mesh position={[(bocaX + xVaso(4)) / 2, (bocaY + destY) / 2, 0]} rotation={[0, 0, Math.atan2(xVaso(4) - bocaX, bocaY - destY)]}>
					<cylinderGeometry args={[0.009, 0.006, Math.hypot(xVaso(4) - bocaX, bocaY - destY), 10]} />
					<meshStandardMaterial color={VINO_COLOR} emissive={VINO_COLOR} emissiveIntensity={0.25} />
				</mesh>
			)}
			{/* llave de la trastienda: aparece sobre la barra al resolver */}
			{ok > 0.01 && (
				<group position={[0.5, BARRA_Y + 0.02, 0.1]} rotation={[0, 0, 0.2]} scale={ok}>
					<mesh rotation={[Math.PI / 2, 0, 0]}>
						<torusGeometry args={[0.03, 0.008, 10, 24]} />
						<meshStandardMaterial color="#d8b04a" metalness={0.8} roughness={0.3} emissive="#d8b04a" emissiveIntensity={0.2} />
					</mesh>
					<Caja p={[0.07, 0, 0]} s={[0.09, 0.012, 0.012]} c="#d8b04a" m={0.8} r={0.3} />
					<Caja p={[0.1, 0, 0.012]} s={[0.012, 0.012, 0.025]} c="#d8b04a" m={0.8} r={0.3} />
				</group>
			)}
		</group>
	);
};

// ---------------------------------------------------------------- VIE 4/12 · El caracol del invernadero
const TUBO_ALTO = 0.8; // 10 cm del relato = 0,8 m en escena
const TUBO_Y0 = 0.08;
const CM = TUBO_ALTO / 10;
/** posición (cm) del caracol: subida de 3 cm por día y bajada de 2 cm por noche (verificar_caracol_20261204.py) */
const recorrido = (dias: number) => {
	// dias: tiempo continuo en «días» (0..8); cada día = medio ciclo de subida y medio de bajada
	if (dias <= 0) return {cm: 0, dia: 0, noche: false};
	const d = Math.min(Math.floor(dias), 7);
	const f = dias - d;
	if (d >= 7) {
		// día 8: desde 7 sube hasta 10 y ya no resbala
		const k = Math.min(1, f / 0.5);
		return {cm: 7 + 3 * k, dia: 8, noche: false};
	}
	const base = d; // al empezar el día d+1 está en d cm
	if (f < 0.5) return {cm: base + 3 * (f / 0.5), dia: d + 1, noche: false};
	return {cm: base + 3 - 2 * ((f - 0.5) / 0.5), dia: d + 1, noche: true};
};

const Caracol: React.FC<{t: number}> = ({t}) => (
	<group>
		{/* cuerpo pegado al cristal */}
		<mesh position={[0, -0.005, 0.03]} scale={[0.55, 1.6, 0.5]}>
			<sphereGeometry args={[0.028, 16, 12]} />
			<meshStandardMaterial color={CARACOL_COLOR.cuerpo} roughness={0.5} />
		</mesh>
		{/* antenas */}
		{[-1, 1].map((l) => (
			<mesh key={l} position={[l * 0.01, 0.05, 0.035]} rotation={[0, 0, l * (0.25 + 0.05 * Math.sin(t * 3 + l))]}>
				<cylinderGeometry args={[0.0025, 0.0025, 0.035, 6]} />
				<meshStandardMaterial color={CARACOL_COLOR.cuerpo} />
			</mesh>
		))}
		{/* concha con su espiral */}
		<mesh position={[0, -0.01, 0.05]} scale={[1, 1, 0.75]}>
			<sphereGeometry args={[0.03, 20, 16]} />
			<meshStandardMaterial color={CARACOL_COLOR.concha} roughness={0.45} />
		</mesh>
		<mesh position={[0, -0.01, 0.073]}>
			<torusGeometry args={[0.016, 0.004, 8, 24]} />
			<meshStandardMaterial color={CARACOL_COLOR.espiral} />
		</mesh>
	</group>
);

const CaracolTubo: React.FC<P> = ({tm}) => {
	const {t, c} = tm;
	const a7 = ini(tm, 'l07');
	const b7 = Math.max(a7 + 5, fin(tm, 'l07'));
	const a8 = ini(tm, 'l08');
	const b8 = Math.max(a8 + 2, fin(tm, 'l08') - 0.8);
	// días simulados: l07 recorre los días/noches 1-7; l08 la subida del día 8
	const dias = t < a7 ? 0 : t < b7 ? 7 * rampa(t, a7, b7) : t < a8 ? 7 : 7 + 0.5 * rampa(t, a8 + 0.6, b8);
	const R = recorrido(dias);
	const enSol = t >= a7 - 0.3;
	const arriba = R.cm >= 9.999;
	const candado = rampa(t, ini(tm, 'l09') + 0.3, ini(tm, 'l09') + 1.4);
	const resalteTubo = durante(tm, 'l02');
	const resalteSube = durante(tm, 'l03');
	const resalteCandado = durante(tm, 'l04');
	const xT = -0.12;
	return (
		<group position={[c[0], c[1], c[2] - 0.45]}>
			{/* peana de madera */}
			<Caja p={[xT, 0.035, 0]} s={[0.36, 0.07, 0.26]} c="#4a3420" r={0.8} />
			{/* tubo de cristal */}
			<mesh position={[xT, TUBO_Y0 + TUBO_ALTO / 2 + 0.02, 0]}>
				<cylinderGeometry args={[0.07, 0.07, TUBO_ALTO + 0.04, 32, 1, true]} />
				<meshStandardMaterial color="#f4fbff" transparent opacity={0.1 + 0.06 * resalteTubo} roughness={0.05} side={THREE.FrontSide} depthWrite={false} />
			</mesh>
			<mesh position={[xT, TUBO_Y0 + TUBO_ALTO + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[0.07, 0.006, 8, 32]} />
				<meshStandardMaterial color={arriba ? RESUELTO : '#ffffff'} emissive={arriba ? RESUELTO : '#ffffff'} emissiveIntensity={arriba ? 0.9 : 0.25} />
			</mesh>
			{/* regla de 0 a 10 cm a la izquierda del tubo */}
			<Caja p={[xT - 0.13, TUBO_Y0 + TUBO_ALTO / 2, -0.01]} s={[0.1, TUBO_ALTO + 0.08, 0.012]} c="#e9dcc0" r={0.8} />
			{Array.from({length: 11}, (_, i) => (
				<group key={i}>
					<Caja p={[xT - 0.098, TUBO_Y0 + i * CM, 0]} s={[0.04, 0.004, 0.004]} c="#1d150b" />
					<Rotulo txt={String(i)} pos={[xT - 0.15, TUBO_Y0 + i * CM, -0.003]} w={0.05} h={0.04} fondo="#e9dcc0" tinta={i === 10 ? '#7a1a12' : '#1d150b'} />
				</group>
			))}
			{/* flechas de la regla: +3 de día, −2 de noche (se iluminan mientras la voz las dice) */}
			<Rotulo txt="+3 DÍA" pos={[xT + 0.22, TUBO_Y0 + 0.62, 0]} w={0.2} h={0.062} fondo={resalteSube > 0.3 ? CARACOL_COLOR.dia : '#2a2622'} tinta={resalteSube > 0.3 ? '#1d150b' : CARACOL_COLOR.dia} />
			<Rotulo txt="−2 NOCHE" pos={[xT + 0.22, TUBO_Y0 + 0.54, 0]} w={0.2} h={0.062} fondo={resalteSube > 0.3 ? CARACOL_COLOR.noche : '#2a2622'} tinta={resalteSube > 0.3 ? '#1d150b' : CARACOL_COLOR.noche} />
			{/* caracol dentro del tubo, pegado al cristal delantero */}
			<group position={[xT, TUBO_Y0 + R.cm * CM + 0.02, 0.02]} scale={1.5}>
				<Caracol t={t} />
			</group>
			{/* contador de días de la demostración */}
			{enSol && (
				<Rotulo
					txt={R.dia === 0 ? 'DÍA 0' : `${R.noche ? 'NOCHE' : 'DÍA'} ${R.dia} · ${(Math.round(R.cm * 10) / 10).toString().replace('.', ',')} cm`}
					pos={[xT + 0.24, TUBO_Y0 + 0.78, 0]}
					w={0.3}
					h={0.07}
					fondo="#121212"
					tinta={arriba ? RESUELTO : R.noche ? CARACOL_COLOR.noche : CARACOL_COLOR.dia}
				/>
			)}
			{/* candado de un número, a la derecha */}
			<group position={[0.3, 0.02, 0.12]}>
				<Caja p={[0, 0.11, 0]} s={[0.17, 0.2, 0.07]} c="#b08a46" m={0.75} r={0.35} e="#ffd27a" ei={0.3 * resalteCandado} />
				{/* arco del candado: sube al abrirse */}
				<mesh position={[0, 0.21 + 0.06 * candado, 0]}>
					<torusGeometry args={[0.055, 0.012, 10, 24, Math.PI]} />
					<meshStandardMaterial color="#c9c2b0" metalness={0.85} roughness={0.25} />
				</mesh>
				<Rotulo txt={candado > 0.5 ? '8' : '?'} pos={[0, 0.11, 0.036]} w={0.09} h={0.09} fondo="#121212" tinta={candado > 0.5 ? RESUELTO : '#ffd27a'} />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------- DOM 6/12 · La polilla del encuadernador
// Tres tomos de pie con el lomo hacia el espectador. 1 cm del relato = 0,035 m en escena.
// Página 1 de cada tomo junto a su portada, que queda a la DERECHA (verificar_polilla_20261206.py).
export const TOMO_COLOR = ['#8a2b22', '#2f5a3a', '#2b3f6e']; // I granate, II verde, III azul (la voz no nombra colores)
export const PAGINAS_COLOR = '#efe4c8';
const CMP = 0.035;
const T_TAPA = 0.5 * CMP;
const T_PAG = 4 * CMP;
const T_ANCHO = T_PAG + 2 * T_TAPA;
const T_ALTO = 0.4;
const T_FONDO = 0.3;
const BASE_Y = 0.03;
const xTomo = (i: number) => (i - 1) * T_ANCHO; // centro de cada tomo (I, II, III)
const NUM = ['I', 'II', 'III'];

const Tomo: React.FC<{i: number; corte: number}> = ({i, corte}) => {
	const x0 = xTomo(i);
	const col = TOMO_COLOR[i];
	const yC = BASE_Y + T_ALTO / 2;
	return (
		<group>
			{/* tapas: izquierda (contraportada) y derecha (portada) */}
			<Caja p={[x0 - T_ANCHO / 2 + T_TAPA / 2, yC, 0]} s={[T_TAPA, T_ALTO, T_FONDO]} c={col} r={0.6} />
			<Caja p={[x0 + T_ANCHO / 2 - T_TAPA / 2, yC, 0]} s={[T_TAPA, T_ALTO, T_FONDO]} c={col} r={0.6} />
			{/* bloque de páginas, con rayas de hoja en la cara del corte */}
			<Caja p={[x0, yC, -0.004]} s={[T_PAG - 0.002, T_ALTO - 0.018, T_FONDO - 0.012]} c={PAGINAS_COLOR} r={0.9} />
			{Array.from({length: 9}, (_, k) => (
				<Caja key={k} p={[x0 - T_PAG / 2 + ((k + 1) * T_PAG) / 10, yC, T_FONDO / 2 - 0.009]} s={[0.0012, T_ALTO - 0.03, 0.002]} c="#c9b994" />
			))}
			{/* lomo: se vuelve casi transparente en la explicación para ver tapas y páginas (corte) */}
			<mesh position={[x0, yC, T_FONDO / 2 + 0.005]}>
				<boxGeometry args={[T_ANCHO, T_ALTO, 0.01]} />
				<meshStandardMaterial color={col} roughness={0.55} transparent opacity={1 - 0.88 * corte} depthWrite={corte < 0.5} />
			</mesh>
			{/* bandas doradas y número del tomo en el lomo */}
			{corte < 0.98 &&
				[0.08, T_ALTO - 0.08].map((y) => (
					<mesh key={y} position={[x0, BASE_Y + y, T_FONDO / 2 + 0.011]}>
						<planeGeometry args={[T_ANCHO * 0.9, 0.008]} />
						<meshBasicMaterial color="#d8b04a" transparent opacity={1 - corte} toneMapped={false} />
					</mesh>
				))}
			{/* número siempre visible sobre el tomo (placa encima) */}
			<Rotulo txt={NUM[i]} pos={[x0, BASE_Y + T_ALTO + 0.045, 0.06]} w={0.1} h={0.06} fondo={col} tinta="#f1e3c2" />
		</group>
	);
};

const Polilla: React.FC<{t: number; ala: number}> = ({t, ala}) => {
	const aleteo = 0.35 + ala * 0.5 * Math.abs(Math.sin(t * 18));
	return (
		<group>
			<mesh scale={[1.8, 0.7, 0.7]}>
				<sphereGeometry args={[0.012, 12, 10]} />
				<meshStandardMaterial color="#6e6252" roughness={0.8} />
			</mesh>
			{[-1, 1].map((l) => (
				<mesh key={l} position={[0, 0.004, l * 0.006]} rotation={[l * aleteo + Math.PI / 2, 0, 0]}>
					<circleGeometry args={[0.022, 3]} />
					<meshStandardMaterial color="#a89880" roughness={0.9} side={THREE.DoubleSide} />
				</mesh>
			))}
		</group>
	);
};

const PolillaTomos: React.FC<P> = ({tm}) => {
	const {t, c} = tm;
	const corte = rampa(t, ini(tm, 'l07') - 0.3, ini(tm, 'l07') + 0.9);
	const trampa = durante(tm, 'l06');
	const pag1 = interpolate(t, [ini(tm, 'l07') + 1.2, ini(tm, 'l07') + 1.8, ini(tm, 'l09') - 0.2, ini(tm, 'l09') + 0.3], [0, 1, 1, 0], clamp);
	const ultima = interpolate(t, [ini(tm, 'l08') + 0.6, ini(tm, 'l08') + 1.2, ini(tm, 'l09') - 0.2, ini(tm, 'l09') + 0.3], [0, 1, 1, 0], clamp);
	const a9 = ini(tm, 'l09');
	const b9 = Math.max(a9 + 3, fin(tm, 'l09'));
	const avanza = rampa(t, a9 + 0.4, a9 + 0.55 * (b9 - a9));
	const medidas = rampa(t, a9 + 0.5 * (b9 - a9), a9 + 0.62 * (b9 - a9));
	const ok = rampa(t, ini(tm, 'l10') + 0.2, ini(tm, 'l10') + 0.8);
	const candado = rampa(t, ini(tm, 'l10') + 0.3, ini(tm, 'l10') + 1.4);
	const resalteCandado = durante(tm, 'l04');
	const xA = xTomo(0) + T_ANCHO / 2 - T_TAPA; // primera página del tomo I (junto a su portada, a la derecha)
	const xB = xTomo(2) - T_ANCHO / 2 + T_TAPA; // última página del tomo III (junto a su contraportada, a la izquierda)
	const yT = BASE_Y + T_ALTO * 0.5;
	const zT = T_FONDO / 2 + 0.02;
	const xP = xA + (xB - xA) * avanza;
	const verPolilla = t >= ini(tm, 'l03') - 0.2;
	const enTunel = t >= a9 + 0.4;
	const polX = enTunel ? xP : xTomo(0) - 0.03 + 0.004 * Math.sin(t * 1.3);
	const polY = enTunel ? yT : BASE_Y + T_ALTO * 0.78 + 0.004 * Math.sin(t * 2.1);
	const colTunel = ok > 0.5 ? RESUELTO : '#fff1d0';
	const G = -0.12; // desplazamiento de los tomos a la izquierda para dejar sitio al candado
	return (
		<group position={[c[0], c[1], c[2] - 0.4]}>
			<group position={[G, 0, 0]}>
				{/* tabla de la estantería y sujetalibros */}
				<Caja p={[0, BASE_Y / 2, 0]} s={[3 * T_ANCHO + 0.12, BASE_Y, T_FONDO + 0.06]} c="#5a3a22" r={0.7} />
				{[-1, 1].map((l) => (
					<Caja key={l} p={[l * (1.5 * T_ANCHO + 0.03), BASE_Y + 0.11, 0]} s={[0.012, 0.22, 0.2]} c="#2a2622" m={0.7} r={0.4} />
				))}
				{[0, 1, 2].map((i) => (
					<Tomo key={i} i={i} corte={corte} />
				))}
				{/* la trampa: «casi todo», de punta a punta (solo mientras suena l06) */}
				{trampa > 0.01 && (
					<group>
						<mesh position={[0, yT, zT]}>
							<boxGeometry args={[3 * T_ANCHO, 0.012, 0.006]} />
							<meshBasicMaterial color="#e0605a" transparent opacity={trampa} toneMapped={false} />
						</mesh>
						<Rotulo txt="¿14 o 15 cm?" pos={[0, BASE_Y + T_ALTO + 0.14, 0.06]} w={0.3} h={0.07} fondo="#121212" tinta="#e0605a" />
					</group>
				)}
				{/* marcas de la página 1 (tomo I) y de la última (tomo III) */}
				{pag1 > 0.01 && (
					<group>
						<mesh position={[xA, yT, zT - 0.004]}>
							<boxGeometry args={[0.01, T_ALTO - 0.04, 0.004]} />
							<meshBasicMaterial color="#fff1d0" transparent opacity={pag1} toneMapped={false} />
						</mesh>
						<Rotulo txt="PÁG. 1" pos={[xA - 0.02, BASE_Y + T_ALTO + 0.13, 0.06]} w={0.16} h={0.06} fondo="#fff1d0" tinta="#1d150b" />
					</group>
				)}
				{ultima > 0.01 && (
					<group>
						<mesh position={[xB, yT, zT - 0.004]}>
							<boxGeometry args={[0.01, T_ALTO - 0.04, 0.004]} />
							<meshBasicMaterial color="#fff1d0" transparent opacity={ultima} toneMapped={false} />
						</mesh>
						<Rotulo txt="ÚLTIMA" pos={[xB + 0.02, BASE_Y + T_ALTO + 0.13, 0.06]} w={0.16} h={0.06} fondo="#fff1d0" tinta="#1d150b" />
					</group>
				)}
				{/* túnel de la polilla: crece de la página 1 del I a la última del III */}
				{enTunel && (
					<mesh position={[(xA + xP) / 2, yT, zT]}>
						<boxGeometry args={[Math.max(0.001, xP - xA), 0.014, 0.006]} />
						<meshBasicMaterial color={colTunel} toneMapped={false} />
					</mesh>
				)}
				{/* medidas del túnel: 0,5 + 5 + 0,5 */}
				{medidas > 0.01 && (
					<group>
						<Rotulo txt="0,5" pos={[xA - 0.005, BASE_Y + T_ALTO + 0.13, 0.06]} w={0.08} h={0.055} fondo="#121212" tinta={colTunel} />
						<Rotulo txt="5 cm" pos={[xTomo(1), BASE_Y + T_ALTO + 0.13, 0.06]} w={0.12} h={0.055} fondo="#121212" tinta={colTunel} />
						<Rotulo txt="0,5" pos={[xB + 0.005, BASE_Y + T_ALTO + 0.13, 0.06]} w={0.08} h={0.055} fondo="#121212" tinta={colTunel} />
					</group>
				)}
				{verPolilla && (
					<group position={[polX, polY, zT + 0.02]} scale={2.6}>
						<Polilla t={t} ala={enTunel ? 0.2 : 1} />
					</group>
				)}
			</group>
			{/* candado de un número, a la derecha */}
			<group position={[0.27, 0.02, 0.1]}>
				<Caja p={[0, 0.11, 0]} s={[0.17, 0.2, 0.07]} c="#b08a46" m={0.75} r={0.35} e="#ffd27a" ei={0.3 * resalteCandado} />
				<mesh position={[0, 0.21 + 0.06 * candado, 0]}>
					<torusGeometry args={[0.055, 0.012, 10, 24, Math.PI]} />
					<meshStandardMaterial color="#c9c2b0" metalness={0.85} roughness={0.25} />
				</mesh>
				<Rotulo txt={candado > 0.5 ? '6' : '?'} pos={[0, 0.11, 0.036]} w={0.09} h={0.09} fondo="#121212" tinta={candado > 0.5 ? RESUELTO : '#ffd27a'} />
			</group>
		</group>
	);
};

export const PUZLES_DICIEMBRE: Record<string, {C: React.FC<P>; sombras?: boolean}> = {
	vasos: {C: Vasos},
	caracol: {C: CaracolTubo},
	polilla: {C: PolillaTomos},
};
