import { QuizLeaderboardEntry, QuizCategoryId } from './quizTypes';
import { INITIAL_QUIZ_LEADERBOARD } from './quizData';

const QUIZ_LEADERBOARD_KEY = 'appstore_mente_agil_leaderboard_v1';

export function getQuizLeaderboard(filterCategoryId?: QuizCategoryId | 'todos'): QuizLeaderboardEntry[] {
  if (typeof window === 'undefined') return INITIAL_QUIZ_LEADERBOARD;
  try {
    const raw = localStorage.getItem(QUIZ_LEADERBOARD_KEY);
    const entries: QuizLeaderboardEntry[] = raw ? JSON.parse(raw) : INITIAL_QUIZ_LEADERBOARD;
    
    // Sort descending by score, then by time taken ascending
    const sorted = [...entries].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.timeTakenSeconds - b.timeTakenSeconds;
    });

    if (!filterCategoryId || filterCategoryId === 'todos') {
      return sorted;
    }
    return sorted.filter((e) => e.categoryId === filterCategoryId);
  } catch (err) {
    console.error('Error reading quiz leaderboard:', err);
    return INITIAL_QUIZ_LEADERBOARD;
  }
}

export function saveQuizScore(
  entryData: Omit<QuizLeaderboardEntry, 'id' | 'createdAt'>
): QuizLeaderboardEntry {
  const current = getQuizLeaderboard();
  const newEntry: QuizLeaderboardEntry = {
    ...entryData,
    id: `lead-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  const updated = [newEntry, ...current].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.timeTakenSeconds - b.timeTakenSeconds;
  });

  // Keep top 50
  const trimmed = updated.slice(0, 50);

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(QUIZ_LEADERBOARD_KEY, JSON.stringify(trimmed));
      // Dispatch custom event so listeners know leaderboard updated
      window.dispatchEvent(new CustomEvent('quiz_leaderboard_updated', { detail: newEntry }));
    } catch (err) {
      console.error('Error saving quiz leaderboard:', err);
    }
  }

  return newEntry;
}

// Minimal Synthesizer for Quiz Audio Feedback (Web Audio API - 100% offline & zero dependencies)
class QuizSoundEffects {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playCorrect() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2); // G5
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.3); // C6

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.45);
    } catch {
      // Audio not permitted or interrupted
    }
  }

  playWrong() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.25);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // Audio not permitted
    }
  }

  playTick() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);

      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // Audio not permitted
    }
  }

  playWin() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const noteTime = now + idx * 0.12;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.18, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.3);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.3);
      });
    } catch {
      // Audio not permitted
    }
  }
}

export const quizAudio = new QuizSoundEffects();
