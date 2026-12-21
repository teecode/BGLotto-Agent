// Sure Balls broadcast stage: the one renderer for the live draw, used unchanged by the website
// (maxi-lotto-online-web/src/lib/sureballStage.ts) and the shop POS
// (maxi-lotto-retail-pos-web/src/services/sureballStage.ts). Keep the two files byte-identical:
// copy, never edit one alone. It has no framework or app imports, so React and Vue wrap it the same way.
//
// Every screen shows the same ball at the same moment because the frame depends only on the round's
// stored result and the server clock (see SURE_BALLS_DESIGN.md section 6.3).

export interface StageRound {
	dailyGameId: number;
	roundNumber?: number;
	phase?: string;
	isVoided?: boolean;
	hasResult?: boolean;
	winningOrder?: number[];
	extra5Balls?: number[];
	isExtra5Triggered?: boolean;
	isYellowScreen?: boolean;
	cloverPositions?: number[];
	jackpotCodeDrawn?: string | null;
	jackpotCodeDigits?: number;
	paytable?: Record<number, number> | null;
	startDatetime?: string;
	endDatetime?: string;
	revealAt?: string;
	startUnixMs?: number;
	endUnixMs?: number;
	revealAtUnixMs?: number;
}

export interface StageInput {
	round: StageRound | null | undefined;
	nextRound?: StageRound | null;
	jackpotPoolAmount: number;
	/** Server time in Unix ms (device clock + offset from the uncached /time endpoint). */
	serverNowMs: number;
	ballIntervalMs: number;
	highlightedBalls: number[];
	replaySpeed: number;
	/** performance.now() when a replay started, or null for live. */
	replayStartedAt: number | null;
}

export interface StageAudio {
	playYellowScreenFanfare(): void;
	playExtra5Trigger(): void;
	playBallReveal(position: number, isClover: boolean, isExtra: boolean): void;
}

export interface StageHandle {
	stop(): void;
	/** Call when a replay starts, so its sounds play again from ball 1. */
	resetCues(): void;
}

const SUREBALL_COLOURS: Array<{ id: number; name: string; hex: string; dark: string }> = [
	{ id: 1, name: 'Red', hex: '#E53935', dark: '#8E1411' },
	{ id: 2, name: 'Green', hex: '#43A047', dark: '#1B5E20' },
	{ id: 3, name: 'Blue', hex: '#1E88E5', dark: '#0D47A1' },
	{ id: 4, name: 'Purple', hex: '#8E24AA', dark: '#4A148C' },
	{ id: 5, name: 'Brown', hex: '#8D5524', dark: '#4E2A0B' },
	{ id: 6, name: 'Yellow', hex: '#FDD835', dark: '#C49000' },
	{ id: 7, name: 'Orange', hex: '#FB8C00', dark: '#B25800' },
	{ id: 8, name: 'Black', hex: '#37474F', dark: '#10181C' },
];

function getSureballColour(ball: number) {
	const idx = (ball - 1) % 8;
	return SUREBALL_COLOURS[idx >= 0 && idx < 8 ? idx : 0];
}

/** Lagos has no daylight saving: a zone-less API time is always UTC+01:00. */
function lagosTimeToMs(value?: string | null): number {
	if (!value) return 0;
	const text = value.trim();
	const ms = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+01:00`);
	return Number.isNaN(ms) ? 0 : ms;
}

const roundEndMs = (r?: StageRound | null) => (r ? r.endUnixMs ?? lagosTimeToMs(r.endDatetime) : 0);
const roundRevealMs = (r?: StageRound | null) => (r ? r.revealAtUnixMs ?? lagosTimeToMs(r.revealAt) : 0);

/** The agreed 15% paytable (v1); every round carries its own, this is only a fallback. */
const DEFAULT_MULTIPLIERS: Record<number, number> = {
	6: 10000, 7: 7500, 8: 5000, 9: 2500, 10: 1000, 11: 500, 12: 300,
	13: 200, 14: 150, 15: 100, 16: 80, 17: 65,
	18: 50, 19: 40, 20: 30,
	21: 22, 22: 17, 23: 13,
	24: 10, 25: 8, 26: 6, 27: 5, 28: 4,
	29: 3, 30: 2, 31: 2, 32: 1.5, 33: 1.5, 34: 1, 35: 1,
};

function easeOutBack(t: number): number {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	const x = Math.min(1, Math.max(0, t));
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function formatNairaShort(n: number): string {
	return `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

function drawStudioBall(
	ctx: CanvasRenderingContext2D,
	cx: number,
	cy: number,
	r: number,
	num: number,
	scale = 1,
	isHighlighted = false,
	isExtra = false
) {
	if (scale <= 0.01 || r <= 0) return;
	const radius = r * scale;
	const col = getSureballColour(num);

	ctx.save();

	// Outer highlight ring if matches player's bet or Extra +5 ball
	if (isHighlighted || isExtra) {
		ctx.beginPath();
		ctx.arc(cx, cy, radius + Math.max(2.5, radius * 0.14), 0, Math.PI * 2);
		ctx.strokeStyle = isExtra ? '#FBBF24' : '#22D3EE';
		ctx.lineWidth = Math.max(2, radius * 0.12);
		ctx.shadowColor = isExtra ? '#F59E0B' : '#06B6D4';
		ctx.shadowBlur = 14;
		ctx.stroke();
		ctx.shadowBlur = 0;
	}

	// Studio drop shadow
	ctx.beginPath();
	ctx.arc(cx, cy + radius * 0.14, radius * 0.96, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
	ctx.fill();

	// Base 3D sphere shading
	const grad = ctx.createRadialGradient(
		cx - radius * 0.34,
		cy - radius * 0.34,
		radius * 0.08,
		cx + radius * 0.1,
		cy + radius * 0.1,
		radius
	);
	grad.addColorStop(0, '#FFFFFF');
	grad.addColorStop(0.18, col.hex);
	grad.addColorStop(0.76, col.hex);
	grad.addColorStop(1, col.dark);

	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.fillStyle = grad;
	ctx.fill();

	// Crisp rim specular
	ctx.lineWidth = Math.max(1, radius * 0.045);
	ctx.strokeStyle = 'rgba(255,255,255,0.32)';
	ctx.stroke();

	// White center medallion ring (iconic Lucky Balls look)
	ctx.beginPath();
	ctx.arc(cx, cy, radius * 0.67, 0, Math.PI * 2);
	ctx.strokeStyle = 'rgba(255,255,255,0.88)';
	ctx.lineWidth = Math.max(1.2, radius * 0.065);
	ctx.stroke();

	const innerGrad = ctx.createRadialGradient(cx - radius * 0.15, cy - radius * 0.2, 1, cx, cy, radius * 0.56);
	innerGrad.addColorStop(0, '#FFFFFF');
	innerGrad.addColorStop(1, '#E6EAF2');
	ctx.beginPath();
	ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
	ctx.fillStyle = innerGrad;
	ctx.fill();

	// Studio softbox top reflection
	ctx.save();
	ctx.translate(cx - radius * 0.28, cy - radius * 0.42);
	ctx.rotate(-0.45);
	ctx.beginPath();
	ctx.ellipse(0, 0, radius * 0.34, radius * 0.16, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
	ctx.fill();
	ctx.restore();

	// Ball number
	const fontSize = Math.max(9, Math.round(radius * 0.66));
	ctx.font = `900 ${fontSize}px Poppins, Montserrat, system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = col.id === 6 ? '#3D2A00' : col.dark;
	ctx.fillText(String(num), cx, cy + radius * 0.04);

	ctx.restore();
}

function drawCloverIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, timeSec: number) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(Math.sin(timeSec * 1.8) * 0.09);

	const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.15);
	aura.addColorStop(0, 'rgba(74, 222, 128, 0.5)');
	aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
	ctx.fillStyle = aura;
	ctx.beginPath();
	ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
	ctx.fill();

	const leafR = r * 0.34;
	const leafDist = r * 0.27;
	for (let k = 0; k < 4; k++) {
		const angle = (k * Math.PI) / 2 + Math.PI / 4;
		const lx = Math.cos(angle) * leafDist;
		const ly = Math.sin(angle) * leafDist;
		const lg = ctx.createRadialGradient(lx - leafR * 0.2, ly - leafR * 0.2, 1, lx, ly, leafR);
		lg.addColorStop(0, '#BBF7D0');
		lg.addColorStop(0.4, '#22C55E');
		lg.addColorStop(1, '#14532D');
		ctx.beginPath();
		ctx.arc(lx, ly, leafR, 0, Math.PI * 2);
		ctx.fillStyle = lg;
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = 'rgba(255,255,255,0.45)';
		ctx.stroke();
	}

	// Stem
	ctx.beginPath();
	ctx.moveTo(0, r * 0.1);
	ctx.quadraticCurveTo(r * 0.1, r * 0.55, r * 0.28, r * 0.72);
	ctx.lineWidth = Math.max(1.8, r * 0.14);
	ctx.strokeStyle = '#16A34A';
	ctx.lineCap = 'round';
	ctx.stroke();
	ctx.restore();
}

function drawSlotBezel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, yellowMode: boolean, hasClover: boolean, isLit: boolean) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
	ctx.strokeStyle = isLit
		? (hasClover ? '#4ADE80' : '#FDE047')
		: hasClover
			? 'rgba(74, 222, 128, 0.75)'
			: yellowMode
				? 'rgba(253, 224, 71, 0.55)'
				: 'rgba(192, 132, 252, 0.65)';
	ctx.lineWidth = isLit ? 2.4 : 1.7;
	ctx.stroke();

	const wellGrad = ctx.createRadialGradient(cx, cy + r * 0.25, 1, cx, cy, r);
	wellGrad.addColorStop(0, 'rgba(15, 12, 34, 0.92)');
	wellGrad.addColorStop(1, 'rgba(42, 24, 74, 0.85)');
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = wellGrad;
	ctx.fill();
	ctx.restore();
}

function drawMixingChamber(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, timeSec: number, speedMult: number) {
	ctx.save();

	// Chamber ambient back glow
	const backGlow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.18);
	backGlow.addColorStop(0, 'rgba(168, 85, 247, 0.35)');
	backGlow.addColorStop(1, 'rgba(15, 10, 35, 0)');
	ctx.fillStyle = backGlow;
	ctx.beginPath();
	ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
	ctx.fill();

	// Clip to glass sphere and draw swirling mini balls
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(11, 13, 30, 0.85)';
	ctx.fill();
	ctx.clip();

	for (let i = 0; i < 16; i++) {
		const orbit = (0.28 + ((i * 7) % 11) * 0.052) * r;
		const ang = timeSec * speedMult * (0.9 + (i % 5) * 0.35) + i * 2.1;
		const bx = cx + Math.cos(ang) * orbit + Math.sin(timeSec * 2.3 + i) * r * 0.14;
		const by = cy + Math.sin(ang * 1.15) * orbit * 0.82 + Math.cos(timeSec * 1.9 + i) * r * 0.12;
		const col = SUREBALL_COLOURS[i % 8];
		const br = r * 0.125;

		const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
		bg.addColorStop(0, '#FFFFFF');
		bg.addColorStop(0.25, col.hex);
		bg.addColorStop(1, col.dark);
		ctx.beginPath();
		ctx.arc(bx, by, br, 0, Math.PI * 2);
		ctx.fillStyle = bg;
		ctx.fill();
	}

	// Glass specular dome sweep
	const glass = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.38, r * 0.05, cx, cy, r);
	glass.addColorStop(0, 'rgba(255,255,255,0.28)');
	glass.addColorStop(0.55, 'rgba(255,255,255,0.03)');
	glass.addColorStop(1, 'rgba(139, 92, 246, 0.25)');
	ctx.fillStyle = glass;
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
	ctx.fill();

	ctx.restore();

	// Chrome outer hoop
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
	ctx.lineWidth = Math.max(2, r * 0.035);
	ctx.strokeStyle = 'rgba(233, 213, 255, 0.55)';
	ctx.stroke();
	ctx.restore();
}

/**
 * Starts drawing the stage into `canvas`, sized to `container`, every animation frame until stop().
 * `getInput` is read on every frame, so the caller just keeps it current.
 */
export function startSureballStage(
	canvas: HTMLCanvasElement,
	container: HTMLElement,
	getInput: () => StageInput,
	audio: StageAudio | null
): StageHandle {
	let rafId = 0;
	let lastRoundId: number | null = null;
	let lastBallSoundIdx = 0;
	let yellowPlayedFor: number | null = null;
	let extra5PlayedFor: number | null = null;

	const resize = () => {
		const rect = container.getBoundingClientRect();
		const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
		const w = Math.max(300, Math.floor(rect.width));
		const h = Math.max(260, Math.floor(rect.height));
		if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
			canvas.width = Math.floor(w * dpr);
			canvas.height = Math.floor(h * dpr);
		}
	};

	const ro = new ResizeObserver(resize);
	ro.observe(container);
	resize();

	const render = (perfNow: number) => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const {
			round: r,
			nextRound: nxt,
			jackpotPoolAmount: jpPool,
			serverNowMs: srvNow,
			ballIntervalMs: intervalMs,
			highlightedBalls: picked,
			replaySpeed: speed,
			replayStartedAt: repStart,
		} = getInput();

		const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
		const width = canvas.width / dpr;
		const height = canvas.height / dpr;
		const timeSec = perfNow / 1000;
		const isCompact = width < 580;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		// Determine playback state
		const hasResult = Boolean(r?.hasResult && r.winningOrder?.length === 35);
		const allBalls = hasResult
			? [...(r!.winningOrder ?? []), ...(r!.isExtra5Triggered ? r!.extra5Balls || [] : [])]
			: [];
		const totalBallCount = allBalls.length;

		let revealedCount = 0;
		let activeProgressInBall = 1; // 0..1 animation of newest ball
		let isWaitingOrOpen = !hasResult;

		if (hasResult && r) {
			if (repStart !== null) {
				const elapsedMs = (perfNow - repStart) * speed;
				const exactIdx = elapsedMs / intervalMs;
				revealedCount = Math.min(totalBallCount, Math.max(1, Math.floor(exactIdx) + 1));
				activeProgressInBall = exactIdx >= totalBallCount - 1 ? 1 : exactIdx - Math.floor(exactIdx);
				isWaitingOrOpen = false;
			} else {
				const revealAtMs = roundRevealMs(r);
				const elapsedMs = srvNow - revealAtMs;
				if (elapsedMs < 0) {
					revealedCount = 0;
					isWaitingOrOpen = true;
				} else {
					const exactIdx = elapsedMs / intervalMs;
					if (exactIdx >= totalBallCount) {
						revealedCount = totalBallCount;
						activeProgressInBall = 1;
					} else {
						revealedCount = Math.max(1, Math.floor(exactIdx) + 1);
						activeProgressInBall = exactIdx - Math.floor(exactIdx);
					}
					isWaitingOrOpen = false;
				}
			}
		}

		// Trigger studio audio cues cleanly on newly revealed balls
		if (r && r.dailyGameId !== lastRoundId) {
			lastRoundId = r.dailyGameId;
			lastBallSoundIdx = repStart !== null ? 0 : revealedCount;
		}
		if (hasResult && r) {
			const prevSoundIdx = lastBallSoundIdx;
			const yellowActive = Boolean(r.isYellowScreen && revealedCount > 0);
			if (yellowActive && yellowPlayedFor !== r.dailyGameId) {
				yellowPlayedFor = r.dailyGameId;
				audio?.playYellowScreenFanfare();
			}
			if (r.isExtra5Triggered && revealedCount >= 36 && extra5PlayedFor !== r.dailyGameId) {
				extra5PlayedFor = r.dailyGameId;
				if (revealedCount - prevSoundIdx <= 2) audio?.playExtra5Trigger();
			}
			if (revealedCount > lastBallSoundIdx) {
				const pos = revealedCount;
				const isClover = r.cloverPositions?.includes(pos) ?? false;
				if (pos - prevSoundIdx <= 2) audio?.playBallReveal(pos, isClover, pos > 35);
				lastBallSoundIdx = revealedCount;
			}
		}

		const yellowActive = Boolean(hasResult && r?.isYellowScreen && !isWaitingOrOpen);
		const pickedSet = new Set(picked);
		const paytable = r?.paytable || DEFAULT_MULTIPLIERS;
		const clovers = r?.cloverPositions || [];

		// === 1. Studio Cyclorama Background ===
		const bgGrad = ctx.createRadialGradient(
			width * 0.5,
			height * 0.36,
			width * 0.05,
			width * 0.5,
			height * 0.48,
			Math.max(width, height) * 0.85
		);
		if (yellowActive) {
			bgGrad.addColorStop(0, '#F59E0B');
			bgGrad.addColorStop(0.35, '#92400E');
			bgGrad.addColorStop(0.75, '#451A03');
			bgGrad.addColorStop(1, '#1C0D02');
		} else {
			bgGrad.addColorStop(0, '#9333EA');
			bgGrad.addColorStop(0.36, '#581C87');
			bgGrad.addColorStop(0.75, '#2E1065');
			bgGrad.addColorStop(1, '#13072E');
		}
		ctx.fillStyle = bgGrad;
		ctx.fillRect(0, 0, width, height);

		// Studio volumetric light beams
		ctx.save();
		ctx.globalAlpha = yellowActive ? 0.18 : 0.12;
		for (let b = 0; b < 2; b++) {
			const sweep = Math.sin(timeSec * (0.45 + b * 0.2) + b * 2.1) * width * 0.16;
			ctx.beginPath();
			ctx.moveTo(width * (0.28 + b * 0.44), 0);
			ctx.lineTo(width * (0.5 + b * 0.05) + sweep - width * 0.18, height);
			ctx.lineTo(width * (0.5 + b * 0.05) + sweep + width * 0.18, height);
			ctx.closePath();
			ctx.fillStyle = yellowActive ? '#FDE68A' : '#E9D5FF';
			ctx.fill();
		}
		ctx.restore();

		// Subtle arch header curve
		ctx.save();
		ctx.beginPath();
		ctx.moveTo(0, height * 0.12);
		ctx.quadraticCurveTo(width * 0.5, height * 0.03, width, height * 0.12);
		ctx.strokeStyle = yellowActive ? 'rgba(253, 224, 71, 0.35)' : 'rgba(216, 180, 254, 0.28)';
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.restore();

		// === 2. Top Broadcast Strip ===
		const topBarH = isCompact ? 34 : 40;
		ctx.fillStyle = 'rgba(10, 14, 34, 0.72)';
		ctx.fillRect(0, 0, width, topBarH);

		// Brand left, jackpot right, and the draw number pill (with the 2X tag while Yellow Screen is on) centred in the
		// space between them. Measured, not placed at fixed offsets: the brand font differs between devices, and on the
		// POS terminal's WebView a fixed offset put the pill on top of "SURE BALLS".
		// A large jackpot leaves less room on a narrow screen: the kobo go first, then the 2X tag (the whole stage turns
		// gold during Yellow Screen anyway), so nothing is ever drawn over anything else.
		const headerDrawNo = r?.roundNumber ?? nxt?.roundNumber;
		const brandFont = `900 ${isCompact ? 12 : 15}px Montserrat, Poppins, sans-serif`;
		const jackpotFont = `800 ${isCompact ? 10.5 : 14}px Poppins, sans-serif`;
		const minGap = isCompact ? 6 : 10;
		ctx.font = brandFont;
		const brandRight = 14 + ctx.measureText('SURE BALLS').width;
		ctx.font = jackpotFont;
		let jackpotText = `JACKPOT: ${formatNairaShort(jpPool)}`;
		let jackpotLeft = width - 10 - ctx.measureText(jackpotText).width;
		const tagW = headerDrawNo !== undefined ? (isCompact ? 68 : 94) : 0;
		let yW = yellowActive ? (isCompact ? 46 : 128) : 0;
		const pillsWidth = () => tagW + (tagW > 0 && yW > 0 ? 6 : 0) + yW;
		const fits = () => jackpotLeft - brandRight >= pillsWidth() + 2 * minGap;
		if (!fits()) {
			jackpotText = `JACKPOT: ₦${Math.round(jpPool).toLocaleString('en-NG')}`;
			jackpotLeft = width - 10 - ctx.measureText(jackpotText).width;
		}
		if (!fits()) yW = 0;
		const pillGap = tagW > 0 && yW > 0 ? 6 : 0;
		const pillsX = Math.max(brandRight + minGap, brandRight + (jackpotLeft - brandRight - pillsWidth()) / 2);

		ctx.font = brandFont;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = '#FACC15';
		ctx.fillText('SURE BALLS', 14, topBarH / 2);

		if (headerDrawNo !== undefined) {
			const drawTag = `DRAW #${String(headerDrawNo).padStart(3, '0')}`;
			const tagX = pillsX;
			ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
			drawRoundedRect(ctx, tagX, 7, tagW, topBarH - 14, 10);
			ctx.fill();
			ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.font = `800 ${isCompact ? 9.5 : 12}px Montserrat, monospace`;
			ctx.fillStyle = '#E0F2FE';
			ctx.textAlign = 'center';
			ctx.fillText(drawTag, tagX + tagW / 2, topBarH / 2 + 0.5);
		}

		if (yW > 0) {
			const yX = pillsX + tagW + pillGap;
			ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
			drawRoundedRect(ctx, yX, 8, yW, isCompact ? 20 : 24, 12);
			ctx.fill();
			ctx.font = isCompact ? '800 9.5px Poppins, sans-serif' : '800 11px Poppins, sans-serif';
			ctx.fillStyle = '#FEF08A';
			ctx.textAlign = 'center';
			ctx.fillText(isCompact ? '★ 2X' : '★ 2X BONUS SCREEN', yX + yW / 2, topBarH / 2 + 0.5);
		}

		// Jackpot ticker right
		ctx.textAlign = 'right';
		ctx.font = jackpotFont;
		ctx.fillStyle = '#38BDF8';
		ctx.fillText(jackpotText, width - 10, topBarH / 2);

		// === 3. Draw No & Jackpot Code Badges + Center Hub ===
		const badgeW = isCompact ? 92 : 120;
		const badgeH = isCompact ? 38 : 46;
		const badgeY = topBarH + (isCompact ? 10 : 14);
		const centerX = width / 2;

		// Center sphere radius & Y
		const chamberR = isCompact
			? Math.min(width * 0.21, height * 0.145)
			: Math.min(width * 0.135, height * 0.21);
		const chamberY = isCompact
			? topBarH + chamberR + 46
			: topBarH + chamberR + 70;

		// Draw No badge (left of pre-ball arc)
		const leftBadgeX = isCompact ? 10 : Math.max(16, centerX - chamberR * 2.2);
		drawRoundedRect(ctx, leftBadgeX, badgeY, badgeW, badgeH, 9);
		ctx.fillStyle = 'rgba(13, 18, 42, 0.9)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
		ctx.lineWidth = 1.8;
		ctx.stroke();

		ctx.font = '800 9.5px Poppins, sans-serif';
		ctx.fillStyle = '#7DD3FC';
		ctx.textAlign = 'center';
		ctx.fillText('DRAW NO', leftBadgeX + badgeW / 2, badgeY + 12);
		ctx.font = `900 ${isCompact ? 15 : 18}px Montserrat, monospace`;
		ctx.fillStyle = '#FFFFFF';
		const displayRoundNo = r?.roundNumber ?? nxt?.roundNumber ?? '--';
		ctx.fillText(`#${String(displayRoundNo).padStart(3, '0')}`, leftBadgeX + badgeW / 2, badgeY + badgeH - 13);

		// Jackpot Code badge (right of pre-ball arc)
		const rightBadgeX = isCompact ? width - badgeW - 12 : Math.min(width - badgeW - 16, centerX + chamberR * 1.15 + 24);
		drawRoundedRect(ctx, rightBadgeX, badgeY, badgeW, badgeH, 8);
		ctx.fillStyle = 'rgba(13, 18, 42, 0.85)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
		ctx.lineWidth = 1.5;
		ctx.stroke();

		ctx.font = '700 9px Poppins, sans-serif';
		ctx.fillStyle = '#FDE047';
		ctx.textAlign = 'center';
		ctx.fillText('JACKPOT CODE', rightBadgeX + badgeW / 2, badgeY + 11);
		ctx.font = `900 ${isCompact ? 13 : 16}px Montserrat, monospace`;
		ctx.fillStyle = revealedCount >= 35 && r?.jackpotCodeDrawn ? '#FEF08A' : 'rgba(255,255,255,0.55)';
		const jpText = revealedCount >= 35 && r?.jackpotCodeDrawn ? r.jackpotCodeDrawn : '•'.repeat(r?.jackpotCodeDigits ?? 4);
		ctx.fillText(jpText, rightBadgeX + badgeW / 2, badgeY + badgeH - 12);

		// === 4. Pre-Ball Semicircular Arc (Positions 1..5) ===
		const arcR = chamberR * 1.24;
		const preR = Math.max(12, chamberR * 0.21);
		const preAngles = [-2.52, -2.04, -1.57, -1.1, -0.62];
		for (let i = 0; i < 5; i++) {
			const ang = preAngles[i];
			const sx = centerX + Math.cos(ang) * arcR;
			const sy = chamberY + Math.sin(ang) * arcR;
			drawSlotBezel(ctx, sx, sy, preR, yellowActive, false, revealedCount > i);
			if (revealedCount > i) {
				const isNewest = revealedCount === i + 1;
				const sc = isNewest ? easeOutBack(Math.min(1, activeProgressInBall * 2.1)) : 1;
				drawStudioBall(ctx, sx, sy, preR * 0.94, allBalls[i], sc, pickedSet.has(allBalls[i]));
			}
		}

		// === 5. Glass Mixing Chamber & Center Pop-Out Ball ===
		const mixingSpeed = r?.phase === 'BETTING_CLOSED' ? 2.8 : isWaitingOrOpen ? 1.15 : 1.9;
		drawMixingChamber(ctx, centerX, chamberY, chamberR, timeSec, mixingSpeed);

		if (revealedCount > 0 && revealedCount <= allBalls.length) {
			const newestNum = allBalls[revealedCount - 1];
			const pop = activeProgressInBall < 0.35
				? easeOutBack(activeProgressInBall / 0.35)
				: 1 + Math.sin(timeSec * 3) * 0.025;
			drawStudioBall(
				ctx,
				centerX,
				chamberY,
				chamberR * 0.72,
				newestNum,
				pop,
				pickedSet.has(newestNum),
				revealedCount > 35
			);
		} else {
			// Center countdown / awaiting status inside chamber
			ctx.save();
			ctx.fillStyle = 'rgba(10, 14, 34, 0.72)';
			drawRoundedRect(ctx, centerX - chamberR * 0.78, chamberY - 22, chamberR * 1.56, 44, 12);
			ctx.fill();

			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.font = '700 9px Poppins, sans-serif';
			ctx.fillStyle = r?.phase === 'BETTING_CLOSED' ? '#FBBF24' : '#67E8F9';
			const phaseLabel =
				r?.isVoided || r?.phase === 'VOIDED'
					? 'ROUND VOIDED • REFUNDED'
					: r?.phase === 'BETTING_CLOSED'
						? 'BALLS LOCKED • STARTING'
						: r?.phase === 'OPEN'
							? 'BETTING OPEN • CLOSES IN'
							: 'NEXT ROUND STARTS IN';
			ctx.fillText(phaseLabel, centerX, chamberY - 9);

			const targetMs =
				r?.phase === 'BETTING_CLOSED'
					? roundRevealMs(r)
					: r?.phase === 'OPEN'
						? roundEndMs(r)
						: nxt
							? nxt.startUnixMs ?? lagosTimeToMs(nxt.startDatetime)
							: 0;
			const diffSec = targetMs ? Math.max(0, Math.ceil((targetMs - srvNow) / 1000)) : 0;
			const mm = String(Math.floor(diffSec / 60)).padStart(2, '0');
			const ss = String(diffSec % 60).padStart(2, '0');
			ctx.font = `900 ${isCompact ? 16 : 21}px Montserrat, monospace`;
			ctx.fillStyle = '#FFFFFF';
			ctx.fillText(`${mm}:${ss}`, centerX, chamberY + 10);
			ctx.restore();
		}

		// === 6. 30-Slot Symmetrical Payout Board (Positions 6..35) ===
		const bottomBarH = isCompact ? 30 : 34;
		// Reserve extra tray space whenever triggered so the 30-slot board never jumps mid-draw at ball #35
		const extraTrayH = r?.isExtra5Triggered ? (isCompact ? 42 : 48) : 0;
		const footerTop = height - bottomBarH;

		const drawSlotCell = (pos: number, cx: number, cy: number, slotR: number, labelAlign: 'right' | 'left') => {
			const hasClover = clovers.includes(pos);
			const idx = pos - 1;
			const isBallDrawn = revealedCount > idx;
			drawSlotBezel(ctx, cx, cy, slotR, yellowActive, hasClover, isBallDrawn);

			if (hasClover && !isBallDrawn) {
				drawCloverIcon(ctx, cx, cy, slotR * 0.92, timeSec);
			}

			if (isBallDrawn) {
				const isNewest = revealedCount === idx + 1;
				const sc = isNewest ? easeOutBack(Math.min(1, activeProgressInBall * 2.2)) : 1;
				drawStudioBall(ctx, cx, cy, slotR * 0.94, allBalls[idx], sc, pickedSet.has(allBalls[idx]));
				if (hasClover) {
					// Corner clover badge
					drawCloverIcon(ctx, cx + slotR * 0.72, cy - slotR * 0.72, slotR * 0.42, timeSec);
				}
			}

			const mult = paytable[pos] ?? DEFAULT_MULTIPLIERS[pos] ?? 1;
			const multLabel = isCompact && mult >= 1000 ? `${(mult / 1000).toFixed(mult % 1000 === 0 ? 0 : 1)}k` : mult.toLocaleString('en-NG');
			ctx.font = `800 ${Math.max(isCompact ? 8.5 : 10, Math.round(slotR * (isCompact ? 0.62 : 0.68)))}px Poppins, sans-serif`;
			ctx.fillStyle = hasClover ? '#86EFAC' : yellowActive ? '#FEF08A' : '#FFFFFF';
			ctx.textAlign = labelAlign === 'right' ? 'left' : 'right';
			ctx.textBaseline = 'middle';
			const textX = labelAlign === 'right' ? cx + slotR + (isCompact ? 4 : 7) : cx - slotR - (isCompact ? 4 : 7);
			ctx.fillText(multLabel, textX, cy + 1);
		};

		if (!isCompact) {
			// Authentic Elbet Lucky Balls Widescreen 6-Column Symmetrical Pyramid
			const boardTop = topBarH + 74;
			const boardBottom = footerTop - extraTrayH - 12;
			const boardH = Math.max(180, boardBottom - boardTop);
			const rowStep7 = boardH / 7;
			const slotR = Math.min(17.5, rowStep7 * 0.37, width * 0.022);

			const xL1 = Math.max(slotR + 14, width * 0.062);
			const xL2 = Math.max(xL1 + 88, width * 0.195);
			const xL3 = Math.max(xL2 + 76, width * 0.315);

			const xR1 = Math.min(width - slotR - 14, width * 0.938);
			const xR2 = Math.min(xR1 - 88, width * 0.805);
			const xR3 = Math.min(xR2 - 76, width * 0.685);

			const baseY = boardTop + rowStep7 * 0.5;
			// Left Col 1 (pos 6..12)
			for (let rIdx = 0; rIdx < 7; rIdx++) {
				drawSlotCell(6 + rIdx, xL1, baseY + rIdx * rowStep7, slotR, 'right');
			}
			// Left Col 2 (pos 13..17, aligned to bottom 5 rows)
			for (let rIdx = 0; rIdx < 5; rIdx++) {
				drawSlotCell(13 + rIdx, xL2, baseY + (rIdx + 2) * rowStep7, slotR, 'right');
			}
			// Left Col 3 (pos 18..20, bottom 3 rows)
			for (let rIdx = 0; rIdx < 3; rIdx++) {
				drawSlotCell(18 + rIdx, xL3, baseY + (rIdx + 4) * rowStep7, slotR, 'right');
			}

			// Right Col 3 (pos 21..23, bottom 3 rows)
			for (let rIdx = 0; rIdx < 3; rIdx++) {
				drawSlotCell(21 + rIdx, xR3, baseY + (rIdx + 4) * rowStep7, slotR, 'left');
			}
			// Right Col 2 (pos 24..28, bottom 5 rows)
			for (let rIdx = 0; rIdx < 5; rIdx++) {
				drawSlotCell(24 + rIdx, xR2, baseY + (rIdx + 2) * rowStep7, slotR, 'left');
			}
			// Right Col 1 (pos 29..35)
			for (let rIdx = 0; rIdx < 7; rIdx++) {
				drawSlotCell(29 + rIdx, xR1, baseY + rIdx * rowStep7, slotR, 'left');
			}
		} else {
			// Mobile portrait studio grid (30 slots in 5 rows x 6 cols, ultra readable!)
			const gridTop = chamberY + chamberR + 22;
			const gridBottom = footerTop - extraTrayH - 8;
			const gridH = Math.max(120, gridBottom - gridTop);
			const rowH = gridH / 5;
			const colW = (width - 16) / 6;
			const slotR = Math.min(rowH * 0.34, colW * 0.24, 14);

			for (let i = 0; i < 30; i++) {
				const pos = 6 + i;
				const colIdx = Math.floor(i / 5);
				const rowIdx = i % 5;
				const cx = 10 + colIdx * colW + slotR + 2;
				const cy = gridTop + rowIdx * rowH + rowH * 0.5;
				drawSlotCell(pos, cx, cy, slotR, 'right');
			}
		}

		// === 7. +5 Extra Ball Bonus Showcase (Positions 36..40) ===
		if (extraTrayH > 0 && r) {
			const trayY = footerTop - extraTrayH;
			ctx.fillStyle = 'rgba(180, 83, 9, 0.36)';
			ctx.fillRect(0, trayY, width, extraTrayH);
			ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(0, trayY);
			ctx.lineTo(width, trayY);
			ctx.stroke();

			ctx.font = `800 ${isCompact ? 10 : 12}px Poppins, sans-serif`;
			ctx.fillStyle = '#FDE68A';
			ctx.textAlign = 'left';
			ctx.textBaseline = 'middle';
			ctx.fillText(isCompact ? '+5 BONUS (1x):' : '+5 BONUS BALLS (1x STAKE BACK):', 14, trayY + extraTrayH / 2);

			const startX = isCompact ? 120 : 260;
			const spacing = isCompact ? 34 : 44;
			const er = isCompact ? 12 : 15;
			for (let e = 0; e < 5; e++) {
				const pos = 36 + e;
				const ex = startX + e * spacing;
				const ey = trayY + extraTrayH / 2;
				drawSlotBezel(ctx, ex, ey, er, true, false, revealedCount >= pos);
				if (revealedCount >= pos && allBalls[pos - 1]) {
					const isNewest = revealedCount === pos;
					const sc = isNewest ? easeOutBack(Math.min(1, activeProgressInBall * 2.2)) : 1;
					drawStudioBall(ctx, ex, ey, er * 0.92, allBalls[pos - 1], sc, pickedSet.has(allBalls[pos - 1]), true);
				}
			}
		}

		// === 8. Bottom Telemetry Strip ===
		ctx.fillStyle = 'rgba(9, 12, 28, 0.88)';
		ctx.fillRect(0, footerTop, width, bottomBarH);

		const preBalls = allBalls.slice(0, Math.min(5, revealedCount));
		const preSum = preBalls.reduce((a, b) => a + b, 0);
		const oddCount = preBalls.filter((b) => b % 2 === 1).length;
		const evenCount = preBalls.length - oddCount;
		const firstBall = preBalls[0];
		const lastDrawn = revealedCount >= 35 ? allBalls[34] : undefined;

		ctx.font = `600 ${isCompact ? 10 : 12}px Poppins, sans-serif`;
		ctx.textBaseline = 'middle';

		ctx.textAlign = 'left';
		ctx.fillStyle = '#CBD5E1';
		ctx.fillText(
			preBalls.length > 0 ? `Preballs Sum: ${preSum} (${preSum > 122 ? 'Over' : 'Under'} 122.5)` : 'Preballs Sum: --',
			14,
			footerTop + bottomBarH / 2
		);

		ctx.textAlign = 'center';
		ctx.fillStyle = '#F8FAFC';
		ctx.fillText(`Odd ${oddCount} / Even ${evenCount}`, width / 2, footerTop + bottomBarH / 2);

		if (!isCompact) {
			ctx.textAlign = 'right';
			ctx.fillStyle = '#93C5FD';
			const rightInfo = lastDrawn
				? `1st: #${firstBall} • 35th: #${lastDrawn}`
				: firstBall
					? `1st Ball: #${firstBall} (${getSureballColour(firstBall).name})`
					: `${revealedCount}/35 Balls`;
			ctx.fillText(rightInfo, width - 14, footerTop + bottomBarH / 2);
		}

		rafId = requestAnimationFrame(render);
	};

	rafId = requestAnimationFrame(render);
	return {
		stop() {
			cancelAnimationFrame(rafId);
			ro.disconnect();
		},
		resetCues() {
			lastBallSoundIdx = 0;
			yellowPlayedFor = null;
			extra5PlayedFor = null;
		},
	};
}
