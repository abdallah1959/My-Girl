# إلى سلومتي — New Year 2027

A mobile-first, static Arabic love-letter experience built for GitHub Pages. No bundler, Node server, database, or paid plugin is required.

## Structure

- `index.html` — semantic page structure and progressive entry flow.
- `assets/css/style.css` — design system, responsive layouts, and motion fallbacks.
- `assets/js/app.js` — interactions, Web Crypto unlock, counters, audio, scratch card, and animations.
- `assets/data/story.locked.json` — encrypted story payload. The private letter and personal details are not stored as plaintext in the public repository.
- `assets/images/winter-skyline.svg` — original vector night-sky illustration.
- `song.mp3` — existing song file at the repository root.

## Libraries and browser APIs

- GSAP 3.15.1 + ScrollTrigger for entrance and scroll animations.
- canvas-confetti 1.9.4 for small celebration moments.
- Alexandria (Arabic UI) and Cormorant Garamond (editorial display) from Google Fonts.
- Web Crypto API (PBKDF2 + AES-GCM) for decrypting the story after the passcode is entered.
- Native HTML audio, Canvas 2D, IntersectionObserver, and localStorage for the interactive parts.

The site still works without the animation/confetti CDNs; those are enhancements, not prerequisites for unlocking or reading the story.

## Publishing

The project is designed for GitHub Pages from the repository root. Keep `song.mp3` in the root and preserve the relative `./assets/...` paths.

For a private preview, add `?test=1` to the page URL. This bypasses only the New Year countdown; it does not bypass the passcode.

## Updating the private story later

Do not upload a plaintext copy of the letter to a public repository. Edit a local JSON copy, then encrypt it with `tools/encrypt_story.py` and replace `assets/data/story.locked.json`.

The encryption helper requires Python and the `cryptography` package. It asks for the four-digit PIN and the private word separately; it does not print either secret.

## Content notes

- No couple photos are fabricated. The first-meeting frame and 12 month cards are intentionally reserved for real memories.
- The song starts only after a visitor presses play.
- The time capsule is set to 26 December 2027 (Cairo time).
- The first meeting has no countdown because no date has been set.
- A real voice recording can be added when the owner supplies one; no synthetic voice is presented as his.

## Local check

```bash
python -m http.server 8000
```

Open `http://localhost:8000/?test=1` and enter the passcode to preview the unlocked experience.
