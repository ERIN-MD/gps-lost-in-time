# One Microsecond Late — where does your phone think you are?

## What it is
A playable post, rebuilt predict-first: guess what 1 µs of clock error does
before any explanation (answer: ~300 m, your dot teleports, your delivery
driver goes to the wrong street), then break your own clock with a slider,
fix it with a 4th satellite, turn Einstein's corrections off (+38 µs/day
≈ 11 km/day), survive 3 bad-day challenges (<50 m), and end in a free
sandbox (drift −50…50 µs, 1–6 satellites, drag yourself on the map).

## How to run
Open index.html or any static server, e.g. `python3 -m http.server`.

## Built with
Vanilla HTML/CSS/JS, canvas, zero external requests, no libraries.
Draft helpers (`formatError`, `driverVerdict`) by Z.ai glm-4.7-flash (free
model), adapted; rest written directly. OpenRouter free model returned 429
during the rebuild and was not retried.

## Math
c = 299.792458 m/µs. Pseudorange error = c × clock drift (1 µs ≈ 300 m,
2 µs ≈ 600 m). 3 satellites: clock error lands in position. 4+: phone solves
its own clock bias, residual ~12 m in this model. Relativity (simplified):
satellite clocks gain ~+45 µs/day from weaker gravity, lose ~−7 µs/day from
speed, net +38 µs/day ≈ 11.4 km/day ranging error if uncorrected; real
receivers absorb part of a shared offset.

## Accessibility
Mobile-first, 48px+ touch targets, keyboard sliders for every drag,
aria-live results, prefers-reduced-motion respected (no dot animation).

## Draft status
Copy must be rewritten by author in own words before submission. AI assistance used for draft code.
