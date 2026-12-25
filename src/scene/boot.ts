// Decides after the first paint whether to download the 3D layer. The page is complete without it.
import type { SceneApi } from './scene';

declare global {
  interface Window { __scene?: SceneApi }
}

export function shouldLoad3d(env: { webgl: boolean; saveData: boolean }): boolean {
  return env.webgl && !env.saveData;
}

const hasWebgl = (): boolean => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
};

function off(reason: unknown): void {
  const root = document.documentElement;
  root.classList.remove('has3d');
  root.classList.add('no3d');
  console.warn('3D layer not started; the page works without it.', reason);
}

async function start(): Promise<void> {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const env = { webgl: hasWebgl(), saveData: Boolean(connection?.saveData) };
  if (!shouldLoad3d(env)) return off(env);
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  const reads = document.getElementById('reads');
  const root = document.documentElement;
  try {
    const { initScene } = await import('./scene');
    const scene = await initScene({
      canvas,
      stops: [...document.querySelectorAll<HTMLElement>('[data-stop]')],
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onNumber: (n) => { if (reads) reads.textContent = n; },
      onFade: (v) => root.style.setProperty('--stage', String(v)),
    });
    canvas.addEventListener('webglcontextlost', () => { scene.dispose(); delete window.__scene; off('the WebGL context was lost'); }, { once: true });
    window.__scene = scene;
    root.classList.add('has3d');
  } catch (error) {
    off(error);
  }
}

export function boot(): void {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => void start(), { timeout: 1500 }) : setTimeout(start, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
