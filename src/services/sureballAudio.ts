/**
 * Pure Web Audio broadcast sound synthesizer for Sure Balls.
 * Zero external audio downloads required; safe when muted or before user gesture.
 * Shared unchanged with the shop POS (maxi-lotto-retail-pos-web/src/services/sureballAudio.ts): keep both identical.
 */
class SureballSoundEngine {
	private ctx: AudioContext | null = null;
	private muted = true;

	constructor() {
		if (typeof window !== 'undefined') {
			const stored = window.localStorage.getItem('sureballs_sound');
			this.muted = stored === 'on' ? false : true;
		}
	}

	isMuted() {
		return this.muted;
	}

	setMuted(muted: boolean) {
		this.muted = muted;
		if (typeof window !== 'undefined') {
			window.localStorage.setItem('sureballs_sound', muted ? 'off' : 'on');
		}
		if (!muted) this.unlock();
	}

	unlock() {
		if (typeof window === 'undefined') return;
		if (!this.ctx) {
			const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (AudioCtx) this.ctx = new AudioCtx();
		}
		if (this.ctx && this.ctx.state === 'suspended') {
			void this.ctx.resume();
		}
	}

	private ensureReady(): AudioContext | null {
		if (this.muted || typeof window === 'undefined') return null;
		this.unlock();
		if (!this.ctx || this.ctx.state !== 'running') return null;
		return this.ctx;
	}

	playBetClick() {
		const ctx = this.ensureReady();
		if (!ctx) return;
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = 'triangle';
		osc.frequency.setValueAtTime(620, now);
		osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
		gain.gain.setValueAtTime(0.08, now);
		gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
		osc.connect(gain).connect(ctx.destination);
		osc.start(now);
		osc.stop(now + 0.055);
	}

	playBallReveal(position: number, isClover = false, isExtra = false) {
		const ctx = this.ensureReady();
		if (!ctx) return;
		const now = ctx.currentTime;

		// Pneumatic pop + bright studio chime
		const popOsc = ctx.createOscillator();
		const popGain = ctx.createGain();
		popOsc.type = 'sine';
		const baseFreq = isExtra ? 520 : position <= 5 ? 360 + position * 35 : 440 + ((position - 6) % 10) * 28;
		popOsc.frequency.setValueAtTime(baseFreq * 0.65, now);
		popOsc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.06);
		popGain.gain.setValueAtTime(0.11, now);
		popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
		popOsc.connect(popGain).connect(ctx.destination);
		popOsc.start(now);
		popOsc.stop(now + 0.23);

		if (isClover) {
			[880, 1108.73, 1318.51].forEach((freq, i) => {
				const o = ctx.createOscillator();
				const g = ctx.createGain();
				o.type = 'sine';
				o.frequency.setValueAtTime(freq, now + i * 0.06);
				g.gain.setValueAtTime(0.09, now + i * 0.06);
				g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
				o.connect(g).connect(ctx.destination);
				o.start(now + i * 0.06);
				o.stop(now + i * 0.06 + 0.3);
			});
		}
	}

	playYellowScreenFanfare() {
		const ctx = this.ensureReady();
		if (!ctx) return;
		const now = ctx.currentTime;
		[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.type = 'triangle';
			o.frequency.setValueAtTime(freq, now + i * 0.09);
			g.gain.setValueAtTime(0.11, now + i * 0.09);
			g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.45);
			o.connect(g).connect(ctx.destination);
			o.start(now + i * 0.09);
			o.stop(now + i * 0.09 + 0.46);
		});
	}

	playExtra5Trigger() {
		const ctx = this.ensureReady();
		if (!ctx) return;
		const now = ctx.currentTime;
		[587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.type = 'sawtooth';
			o.frequency.setValueAtTime(freq, now + i * 0.07);
			g.gain.setValueAtTime(0.055, now + i * 0.07);
			g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.3);
			o.connect(g).connect(ctx.destination);
			o.start(now + i * 0.07);
			o.stop(now + i * 0.07 + 0.32);
		});
	}
}

export const sureballAudio = new SureballSoundEngine();
