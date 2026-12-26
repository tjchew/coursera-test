import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** Counts searches per UTC day in a small file, so the cap survives restarts. */
export class Quota {
  readonly limit: number;
  #file: string;
  #day = '';
  #used = 0;

  constructor(file: string, limit: number) {
    this.#file = file;
    this.limit = limit;
    mkdirSync(dirname(file), { recursive: true });
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      this.#day = saved.day;
      this.#used = saved.used;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }

  remaining(now = new Date()): number {
    const used = this.#day === now.toISOString().slice(0, 10) ? this.#used : 0;
    return Math.max(0, this.limit - used);
  }

  /** Uses up one search. Returns false when none are left today. */
  take(now = new Date()): boolean {
    if (this.remaining(now) === 0) return false;
    const day = now.toISOString().slice(0, 10);
    if (day !== this.#day) this.#used = 0;
    this.#day = day;
    this.#used++;
    writeFileSync(this.#file + '.tmp', JSON.stringify({ day, used: this.#used }));
    renameSync(this.#file + '.tmp', this.#file);
    return true;
  }
}
