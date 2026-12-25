# Before and after the redesign

Before: the live site on 25 December 2026. After: the local build, not deployed. Lighthouse, mobile profile. The two columns are from different conditions (network and lab), so compare them with care.

| | Before (live `/`) | After (local `/`) |
|---|---|---|
| Performance | 89 | 98 |
| LCP | 1717 ms | 623 ms |
| CLS | 0 | see the last run |
| Total Blocking Time | 444 ms | 167 ms |
| Transferred | 91 kB | 233 kB (3D bundle 147 kB gzip) |

Today's site: static files with no build, nginx on a DigitalOcean droplet, deploy by GitHub Actions on a push to `main`, visit counts with Umami (no cookies).

Not measured: a real Android phone and an iPhone (scroll through the five poses, taps, heat after one minute), and Safari.
