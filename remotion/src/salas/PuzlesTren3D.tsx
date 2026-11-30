import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import type {Tiempos} from './PuzlesSemana3D';

// ENIGMA 60 · Mecanismos 3D de «El expreso de medianoche» (Escape Room #6, Claude, 30/11/2026).
// Cuatro puzles de familias nuevas, verificados en tools/verificar_er006.py:
//   maleta (anagrama_destino) · taquillas (cuadrado_magico_3x3) · interruptores (interruptores_calor) ·
//   regulador (velocidad_media_armonica).
// Los tiempos salen de las líneas de voz a través de `alias` (en la ficha del largo, en cada sala; en el avance,
// dentro de `puzle.alias`). Paleta única (PRODUCCION.md): TREN_COLOR la usan la escena y los textos.
// Geometría procedural de three.js (MIT) y texturas pintadas en canvas: sin recursos de terceros.
type V3 = [number, number, number];
type P = {p: Record<string, unknown>; tm: Tiempos};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.inOut(Easing.cubic);
const rampa = (t: number, a: number, b: number) => interpolate(t, [a, Math.max(a + 0.001, b)], [0, 1], {...clamp, easing: io});
const linea = (p: P['p'], tm: Tiempos, k: string) => tm.L[((p.alias as Record<string, string>) ?? {})[k] ?? k];
const ini = (p: P['p'], tm: Tiempos, k: string) => linea(p, tm, k)?.inicio ?? 1e6;
const fin = (p: P['p'], tm: Tiempos, k: string) => linea(p, tm, k)?.fin ?? 1e6;
const durante = (p: P['p'], tm: Tiempos, k: string) => {
	const l = linea(p, tm, k);
	if (!l) return 0;
	return interpolate(tm.t, [l.inicio - 0.2, l.inicio + 0.2, l.fin, l.fin + 0.4], [0, 1, 1, 0], clamp);
};

export const TREN_COLOR = {ok: '#3fd0c0', mal: '#e0503a', ficha: '#e9d6a8', tinta: '#1d150b', laton: '#b08a46', luz: '#ffd27a', calor: '#ff7a3a'};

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
const Caja: React.FC<{p: V3; s: V3; c: string; m?: number; r?: number; e?: string; ei?: number; rot?: V3}> = ({p, s, c, m = 0.1, r = 0.7, e, ei = 0, rot = [0, 0, 0]}) => (
	<mesh position={p} rotation={rot}>
		<boxGeometry args={s} />
		<meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} />
	</mesh>
);
const Foco: React.FC<{pos: V3; i?: number; color?: string}> = ({pos, i = 1.4, color = '#fff0d8'}) => <pointLight position={pos} color={color} intensity={i} distance={3.2} decay={1.6} />;

// ---------------------------------------------------------------- P1 · La maleta sin etiqueta (anagrama)
// Siete fichas sobre la maleta, revueltas; al resolver se ordenan como SEVILLA. Tablero de destinos detrás.
const Maleta: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const fichas = String(p.fichas ?? 'SLAVIEL').split('');
	const destino = (p.destino as number[]) ?? [0, 4, 6, 2, 3, 1, 5]; // ficha i → hueco en SEVILLA
	const destinos = (p.destinos as string[]) ?? ['AVILÉS', 'VILLENA', 'SEVILLA', 'VALLS'];
	const buena = Number(p.buena ?? 2);
	const ordena = rampa(t, ini(p, tm, 'sol') + 0.3, ini(p, tm, 'sol') + 2.2);
	const trampa = durante(p, tm, 'trampa');
	const abre = rampa(t, ini(p, tm, 'abre'), ini(p, tm, 'abre') + 1.2);
	const brilloFichas = durante(p, tm, 'fichas');
	const dx = 0.165;
	return (
		<group position={[c[0], c[1], c[2] - 0.2]}>
			<Foco pos={[0.2, 1.7, 0.9]} />
			{/* baúl de madera y maleta encima */}
			<Caja p={[0, 0.3, 0]} s={[1.3, 0.6, 0.6]} c="#4a3020" r={0.85} />
			<Caja p={[0, 0.66, 0]} s={[1.18, 0.12, 0.46]} c="#6a2a1e" r={0.6} />
			<Caja p={[0, 0.73, -0.22]} s={[0.24, 0.03, 0.03]} c={TREN_COLOR.laton} m={0.7} r={0.35} />
			{/* siete fichas de madera con letra */}
			{fichas.map((l, i) => {
				const x0 = (i - 3) * dx + Math.sin(i * 2.3) * 0.015;
				const x1 = (destino[i] - 3) * dx;
				const x = x0 + (x1 - x0) * ordena;
				const z = 0.02 + Math.sin(ordena * Math.PI) * (i % 2 ? 0.12 : -0.12);
				const giro = (1 - ordena) * Math.sin(i * 1.7) * 0.25;
				return (
					<group key={i} position={[x, 0.81 + Math.sin(ordena * Math.PI) * 0.06, z + 0.05]} rotation={[-0.32, 0, giro]}>
						<Caja p={[0, 0, -0.012]} s={[0.15, 0.15, 0.024]} c={TREN_COLOR.ficha} e={TREN_COLOR.luz} ei={0.25 * brilloFichas + 0.25 * abre} />
						<Rotulo txt={l} pos={[0, 0, 0.001]} w={0.13} h={0.13} fondo={TREN_COLOR.ficha} tinta={TREN_COLOR.tinta} />
					</group>
				);
			})}
			{/* tablero de destinos en la pared del fondo */}
			<group position={[0, 1.55, -0.55]}>
				<Caja p={[0, 0, -0.03]} s={[1.5, 0.66, 0.04]} c="#15181c" m={0.4} r={0.5} />
				<Rotulo txt="DESTINOS" pos={[0, 0.24, 0.0]} w={0.5} h={0.1} fondo="#15181c" tinta={TREN_COLOR.luz} />
				{destinos.map((d, i) => {
					const x = (i % 2 ? 0.36 : -0.36);
					const y = i < 2 ? 0.06 : -0.17;
					const esTrampa = i !== buena && d.length >= 5 && i < 2;
					const fondo = i === buena && abre > 0.5 ? TREN_COLOR.ok : esTrampa && trampa > 0.3 ? TREN_COLOR.mal : '#f1e3c2';
					return <Rotulo key={d} txt={d} pos={[x, y, 0.001]} w={0.62} h={0.16} fondo={fondo} tinta={TREN_COLOR.tinta} />;
				})}
			</group>
		</group>
	);
};

// ---------------------------------------------------------------- P2 · Las nueve taquillas (cuadrado mágico)
// Nueve puertas de taquilla 3 × 3. Solo se leen el 2 y el 7 de arriba; al resolver aparecen los números.
const Taquillas: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const nums = (p.cuadrado as number[]) ?? [2, 7, 6, 9, 5, 1, 4, 3, 8];
	const vistas = (p.vistas as number[]) ?? [0, 1];
	const objetivo = Number(p.objetivo ?? 8);
	const quince = durante(p, tm, 'quince');
	const fila = rampa(t, ini(p, tm, 'fila'), ini(p, tm, 'fila') + 1); // arriba: 2 + 7 + 6
	const resto = rampa(t, ini(p, tm, 'resto'), fin(p, tm, 'resto'));
	const sol = rampa(t, ini(p, tm, 'sol'), ini(p, tm, 'sol') + 0.6);
	const abre = rampa(t, ini(p, tm, 'abre') + 0.4, ini(p, tm, 'abre') + 1.8);
	const marca = durante(p, tm, 'marca');
	const W = 0.36;
	return (
		<group position={[c[0], c[1], c[2] - 0.45]}>
			<Foco pos={[0.0, 1.9, 1.0]} i={1.6} />
			<Caja p={[0, 0.95, -0.12]} s={[1.24, 1.24, 0.22]} c="#2a2e33" m={0.6} r={0.45} />
			{nums.map((n, i) => {
				const col = i % 3;
				const fil = Math.floor(i / 3);
				const x = (col - 1) * (W + 0.03);
				const y = 0.95 + (1 - fil) * (W + 0.03);
				const visible = vistas.includes(i) ? 1 : i === 2 || i === 4 ? fila : i === 8 ? Math.max(sol, resto > 0.95 ? 1 : 0) : interpolate(resto, [i / 9, i / 9 + 0.12], [0, 1], clamp);
				const esObj = n === objetivo;
				const giro = esObj ? abre * 1.6 : 0;
				const resalta = esObj ? Math.max(sol, marca) : fil === 0 ? quince : 0;
				return (
					<group key={i} position={[x - W / 2, y, 0.0]}>
						<group rotation={[0, -giro, 0]}>
							<Caja p={[W / 2, 0, 0]} s={[W, W, 0.025]} c="#6b7480" m={0.55} r={0.4} e={esObj && sol > 0.5 ? TREN_COLOR.ok : TREN_COLOR.luz} ei={0.25 * resalta} />
							{[-0.08, 0, 0.08].map((r) => (
								<Caja key={r} p={[W / 2, 0.1 + r * 0.6, 0.014]} s={[W * 0.6, 0.012, 0.004]} c="#3a4048" />
							))}
							<Rotulo txt={visible > 0.5 ? String(n) : '?'} pos={[W / 2, -0.07, 0.015]} w={0.14} h={0.12} fondo={visible > 0.5 ? (esObj && sol > 0.5 ? TREN_COLOR.ok : '#f1e3c2') : '#4a525c'} tinta={visible > 0.5 ? TREN_COLOR.tinta : '#c9d0d8'} />
						</group>
					</group>
				);
			})}
			{/* dentro de la taquilla 8: la llave de la cocina */}
			<group position={[W + 0.03, 0.95 - (W + 0.03), -0.06]}>
				<Caja p={[0, 0, 0]} s={[0.16, 0.03, 0.02]} c={TREN_COLOR.laton} m={0.8} r={0.3} e={TREN_COLOR.luz} ei={0.3 * abre} />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------- P3 · Los tres interruptores (calor de la bombilla)
// Panel con A, B, C a la izquierda; puerta de la despensa a la derecha, con su lámpara dentro.
// La correcta es `correcta` (A por defecto): en la demostración, A se enciende 10 min y se apaga; B se enciende al entrar.
const Interruptores: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const correcta = Number(p.correcta ?? 0);
	const aOn = rampa(t, ini(p, tm, 'paso1') + 0.4, ini(p, tm, 'paso1') + 0.8) - rampa(t, ini(p, tm, 'paso1b') + 0.4, ini(p, tm, 'paso1b') + 0.8);
	const bOn = rampa(t, ini(p, tm, 'paso2') + 0.4, ini(p, tm, 'paso2') + 0.8);
	const estados = [aOn, bOn, 0];
	// minutos de espera simulados con A encendido
	const espera = rampa(t, ini(p, tm, 'paso1') + 0.8, fin(p, tm, 'paso1'));
	const minutos = Math.round(10 * espera);
	const puerta = rampa(t, ini(p, tm, 'entra') + 0.2, ini(p, tm, 'entra') + 1.6);
	const luce = estados[correcta] > 0.5;
	// calor acumulado de la bombilla: sube mientras luce, baja despacio
	const calor = Math.max(0, Math.min(1, espera * (correcta === 0 ? 1 : 0) + (correcta === 1 ? bOn : 0)));
	const toca = durante(p, tm, 'toca');
	const pulsa = (i: number) => durante(p, tm, ['paso1', 'paso2', 'entra'][i]);
	return (
		<group position={[c[0], c[1], c[2] - 0.5]}>
			<Foco pos={[-0.3, 1.9, 1.0]} i={1.5} />
			{/* panel de interruptores */}
			<group position={[-0.65, 1.15, 0]}>
				<Caja p={[0, 0, -0.03]} s={[0.66, 0.36, 0.04]} c="#d9cdb0" r={0.6} />
				{['A', 'B', 'C'].map((k, i) => (
					<group key={k} position={[(i - 1) * 0.2, 0.02, 0]}>
						<Caja p={[0, 0, 0]} s={[0.1, 0.16, 0.03]} c="#f1ead8" e={TREN_COLOR.luz} ei={0.2 * pulsa(i)} />
						<Caja p={[0, 0.04 - 0.08 * (1 - estados[i]), 0.025]} s={[0.04, 0.06, 0.04]} c={estados[i] > 0.5 ? TREN_COLOR.ok : '#4a4440'} m={0.3} r={0.4} />
						<Rotulo txt={k} pos={[0, -0.12, 0.001]} w={0.09} h={0.07} fondo="#d9cdb0" tinta={TREN_COLOR.tinta} />
					</group>
				))}
				{t > ini(p, tm, 'paso1') && t < ini(p, tm, 'paso2') + 1 && <Rotulo txt={`${minutos} min`} pos={[0, 0.27, 0.0]} w={0.26} h={0.09} fondo="#121212" tinta={TREN_COLOR.luz} />}
			</group>
			{/* cable que va del panel a la despensa */}
			<Caja p={[-0.05, 1.42, -0.04]} s={[1.2, 0.015, 0.015]} c="#1a1a1a" />
			{/* despensa: marco, interior y lámpara */}
			<group position={[0.55, 0, -0.05]}>
				<Caja p={[0, 1.0, -0.4]} s={[0.8, 2.0, 0.04]} c="#3a3028" r={0.85} />
				<Caja p={[-0.42, 1.0, -0.2]} s={[0.04, 2.0, 0.44]} c="#5a4632" />
				<Caja p={[0.42, 1.0, -0.2]} s={[0.04, 2.0, 0.44]} c="#5a4632" />
				<Caja p={[0, 2.02, -0.2]} s={[0.88, 0.04, 0.44]} c="#5a4632" />
				{/* estante con latas */}
				<Caja p={[0, 0.95, -0.3]} s={[0.72, 0.03, 0.2]} c="#6a5038" />
				{[-0.2, 0, 0.2].map((x) => (
					<mesh key={x} position={[x, 1.03, -0.3]}>
						<cylinderGeometry args={[0.04, 0.04, 0.13, 14]} />
						<meshStandardMaterial color="#9aa2aa" metalness={0.7} roughness={0.35} />
					</mesh>
				))}
				{/* lámpara: luce si su interruptor está encendido; caliente se ve como un brillo anaranjado */}
				<group position={[0, 1.6, -0.2]}>
					<mesh>
						<sphereGeometry args={[0.07, 18, 14]} />
						<meshStandardMaterial color={luce ? '#fff6dc' : '#6a6258'} emissive={luce ? TREN_COLOR.luz : TREN_COLOR.calor} emissiveIntensity={luce ? 2.2 : 0.9 * calor * (0.7 + 0.3 * toca)} toneMapped={false} transparent opacity={0.92} />
					</mesh>
					{luce && puerta > 0.3 && <pointLight color={TREN_COLOR.luz} intensity={1.8} distance={2.2} decay={1.6} />}
					{!luce && calor > 0.3 && puerta > 0.5 && (
						// ondas de calor sobre la bombilla al tocarla
						<group>
							{[0, 1, 2].map((k) => (
								<mesh key={k} position={[Math.sin(t * 2 + k) * 0.02, 0.12 + ((t * 0.25 + k * 0.33) % 1) * 0.22, 0]}>
									<torusGeometry args={[0.035 + k * 0.006, 0.004, 6, 20]} />
									<meshBasicMaterial color={TREN_COLOR.calor} transparent opacity={0.6 * toca + 0.2} toneMapped={false} />
								</mesh>
							))}
						</group>
					)}
				</group>
				{/* puerta (bisagra a la izquierda) */}
				<group position={[-0.39, 1.0, 0.03]} rotation={[0, -puerta * 1.7, 0]}>
					<Caja p={[0.39, 0, 0]} s={[0.78, 1.96, 0.05]} c="#7a5a3a" r={0.7} />
					<Rotulo txt="DESPENSA" pos={[0.39, 0.55, 0.027]} w={0.42} h={0.1} fondo="#e9d6a8" tinta={TREN_COLOR.tinta} />
					<mesh position={[0.7, 0, 0.04]}>
						<sphereGeometry args={[0.025, 10, 8]} />
						<meshStandardMaterial color={TREN_COLOR.laton} metalness={0.8} roughness={0.3} />
					</mesh>
				</group>
			</group>
		</group>
	);
};

// ---------------------------------------------------------------- P4 · El regulador de la locomotora (velocidad media)
// Maqueta del puerto (subida y bajada por la misma vía) con un tren que sube despacio y baja deprisa,
// y el regulador de freno con cuatro marcas (40, 45, 50, 60). La aguja va a 60 en la trampa y se fija en 45.
const Regulador: React.FC<P> = ({p, tm}) => {
	const {t, c} = tm;
	const marcas = (p.marcas as number[]) ?? [40, 45, 50, 60];
	const buena = Number(p.buena ?? 45);
	const ang = (v: number) => interpolate(v, [30, 40, 45, 50, 60, 70], [1.6, 1.1, 0.37, -0.37, -1.1, -1.6]);
	// el tren de la maqueta: sube durante «subida» (lento) y baja durante «bajada» (rápido); antes, va y vuelve despacio
	const su = rampa(t, ini(p, tm, 'subida'), fin(p, tm, 'subida'));
	const ba = rampa(t, ini(p, tm, 'bajada'), ini(p, tm, 'bajada') + (fin(p, tm, 'bajada') - ini(p, tm, 'bajada')) / 3);
	const demo = t >= ini(p, tm, 'subida') - 0.1;
	const vaiven = (Math.sin(t * 0.5) + 1) / 2;
	const k = demo ? su * 0.5 + ba * 0.5 : vaiven; // 0 → pie izquierdo, 0.5 → cima, 1 → pie derecho
	const xT = -0.5 + k * 1.0;
	const yT = 0.42 * (1 - Math.abs(k - 0.5) * 2);
	// aguja: tiembla mientras no se resuelve; trampa → 60; solución → 45
	const trampa = durante(p, tm, 'trampa');
	const sol = rampa(t, ini(p, tm, 'sol'), ini(p, tm, 'sol') + 1.2);
	const vAguja = 35 + Math.sin(t * 1.3) * 3 + (60 - 35) * trampa * (1 - sol);
	const aguja = sol > 0 ? ang(vAguja) + (ang(buena) - ang(vAguja)) * sol : ang(vAguja);
	const fija = rampa(t, ini(p, tm, 'abre'), ini(p, tm, 'abre') + 0.8);
	const caldera = 0.6 + 0.25 * Math.sin(t * 3.1) + 0.15 * Math.sin(t * 7.7);
	return (
		<group position={[c[0], c[1], c[2] - 0.45]}>
			<Foco pos={[0.0, 1.9, 1.0]} i={1.5} />
			<pointLight position={[-1.3, 0.5, 0.2]} color={TREN_COLOR.calor} intensity={1.2 * caldera} distance={2.5} decay={1.6} />
			{/* boca de la caldera a la izquierda */}
			<group position={[-1.25, 0.55, -0.1]}>
				<Caja p={[0, 0, -0.05]} s={[0.5, 0.5, 0.1]} c="#1e1e20" m={0.7} r={0.4} />
				<Caja p={[0, -0.02, 0.0]} s={[0.3, 0.2, 0.02]} c="#2a0a04" e={TREN_COLOR.calor} ei={1.2 * caldera} />
			</group>
			{/* maqueta del puerto sobre un pedestal */}
			<group position={[-0.25, 0.75, 0.05]}>
				<Caja p={[0, -0.04, 0]} s={[1.2, 0.08, 0.3]} c="#3a2a1a" />
				<mesh position={[0, 0.0, -0.08]}>
					<extrudeGeometry
						args={[
							(() => {
								const s = new THREE.Shape();
								s.moveTo(-0.56, 0);
								s.lineTo(0, 0.4);
								s.lineTo(0.56, 0);
								s.lineTo(-0.56, 0);
								return s;
							})(),
							{depth: 0.16, bevelEnabled: false},
						]}
					/>
					<meshStandardMaterial color="#5a6a4a" roughness={0.9} />
				</mesh>
				<group position={[xT, yT + 0.05, 0.11]} rotation={[0, 0, k < 0.5 ? 0.62 : -0.62]}>
					<Caja p={[0, 0, 0]} s={[0.16, 0.08, 0.08]} c="#b3262b" m={0.4} r={0.45} e="#b3262b" ei={0.25} />
					<Caja p={[0.05, 0.07, 0]} s={[0.03, 0.06, 0.03]} c="#20242a" />
					<mesh position={[-0.08, 0.0, 0.0]}>
						<sphereGeometry args={[0.018, 10, 8]} />
						<meshBasicMaterial color={TREN_COLOR.luz} toneMapped={false} />
					</mesh>
				</group>
				<Rotulo txt="SUBE 30 km/h" pos={[-0.4, 0.3, 0.17]} w={0.3} h={0.08} fondo="#f1e3c2" tinta={TREN_COLOR.tinta} />
				<Rotulo txt="BAJA 90 km/h" pos={[0.4, 0.3, 0.17]} w={0.3} h={0.08} fondo="#f1e3c2" tinta={TREN_COLOR.tinta} />
			</group>
			{/* regulador de freno a la derecha */}
			<group position={[0.85, 1.0, 0.0]}>
				<Caja p={[0, 0, -0.06]} s={[0.78, 0.78, 0.06]} c="#2a2f35" m={0.6} r={0.4} />
				<mesh rotation={[Math.PI / 2, 0, 0]}>
					<cylinderGeometry args={[0.34, 0.34, 0.03, 48]} />
					<meshStandardMaterial color="#f1e3c2" roughness={0.7} />
				</mesh>
				{marcas.map((v) => {
					const a = ang(v);
					const r = 0.25;
					const esBuena = v === buena;
					const fondo = esBuena && fija > 0.5 ? TREN_COLOR.ok : v === 60 && trampa > 0.3 && sol < 0.5 ? TREN_COLOR.mal : '#f1e3c2';
					return <Rotulo key={v} txt={String(v)} pos={[-Math.sin(a) * r, Math.cos(a) * r, 0.018]} w={0.11} h={0.08} fondo={fondo} tinta={TREN_COLOR.tinta} />;
				})}
				<Rotulo txt="km/h" pos={[0, -0.2, 0.018]} w={0.14} h={0.06} />
				<group position={[0, 0, 0.03]} rotation={[0, 0, aguja]}>
					<Caja p={[0, 0.1, 0]} s={[0.014, 0.2, 0.008]} c={fija > 0.5 ? TREN_COLOR.ok : '#b3262b'} e={fija > 0.5 ? TREN_COLOR.ok : '#b3262b'} ei={0.5} />
				</group>
				<mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
					<cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
					<meshStandardMaterial color={TREN_COLOR.laton} metalness={0.8} roughness={0.3} />
				</mesh>
				<Rotulo txt="REGULADOR DE FRENO" pos={[0, 0.45, -0.02]} w={0.6} h={0.08} fondo="#15181c" tinta={TREN_COLOR.luz} />
			</group>
		</group>
	);
};

export const PUZLES_TREN: Record<string, {C: React.FC<P>; sombras?: boolean}> = {
	maleta: {C: Maleta},
	taquillas: {C: Taquillas},
	interruptores: {C: Interruptores},
	regulador: {C: Regulador},
};
