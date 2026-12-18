# Alifa-math-notebook ✏️

Casual math notes I keep while working on my **cell-free XL-MIMO** project.
Each note explains one idea in plain words, ties it back to the project, and has
interactive animations (step player + "your turn" drag interactions).
Light / dark paper toggle in the top-right corner.

## Notes

| # | Note | Animations |
|---|------|------------|
| 01 | [Covariance](notes/covariance.html): from signed rectangles to the spatial correlation matrix R = E[hhᴴ] | The sign game · Shape of a cloud |
| 02 | [Eigenvalues](notes/eigenvalues.html): Av = λv, spectral theorem, effective rank of a correlated array | Aim the arrow · Correlation → eigen-spectrum |

## Structure

```
index.html              cover page + list of notes
notes/*.html            one page per topic
assets/style.css        notebook theme (light + dark)
assets/notebook.js      shared helpers: theme toggle, KaTeX, step player, canvas, Jacobi eigen solver
assets/covariance.js    animations for note #01
assets/eigen.js         animations for note #02
```

Plain HTML/CSS/JS, no build step. Math is rendered with KaTeX from jsDelivr.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Publish with GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.

## Adding a new note

1. Copy `notes/covariance.html` to `notes/<topic>.html` and replace the content.
2. Put its animations in `assets/<topic>.js` (use `NB.setupCanvas` and `NB.Stepper`).
3. Add a card for it in `index.html` and a link in the top nav.
