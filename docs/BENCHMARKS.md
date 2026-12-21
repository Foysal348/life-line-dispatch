# Benchmarks

## 2026-12-20 production measurements

Measured using `tests/e2e/benchmark.spec.ts` against the Vite production build in installed Headless Chrome 159 on Windows x64. Browser-reported hardware concurrency: 8; device memory: 16 GB. Viewport: 1440 x 900. Dataset: 19,004 roads and 1,116 population areas. These are multiple local runs, not a statistical performance study.

| Operation | Final functional QA run | Earlier runs |
|---|---:|---:|
| Initial operational metrics ready | 1.764 s | 2.376 s / 2.897 s |
| Map engine ready | 1.799 s | 2.876 s / 2.947 s |
| Road closure to recalculated result | 0.463 s | 0.738 s / 0.780 s |
| Community view rendered, maximum 50 cards | 0.268 s | 0.341 s / 0.552 s |
| Browser-reported used JS heap | 39.32 MB | 39.35 MB / 44.79 MB |

Both readiness runs met the approximate 3-second target and both closure runs met the approximate 1-second target. Results must not be generalized to low-end devices or slower networks. The MapLibre lazy chunk remains approximately 1.04 MB uncompressed; the build warning is retained and not hidden.

Raw environment and measurements are generated in `test-results/benchmarks.json` during test runs; that directory is intentionally excluded from Git.
