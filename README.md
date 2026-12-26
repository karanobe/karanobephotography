# KaranObe Photography, a website concept

A portfolio project by [Karan Oberoi](https://karanobe.com). It is a website for a wedding photographer who doesn't exist: not a business, no bookings, nothing for sale.

Live at [photography.karanobe.com](https://photography.karanobe.com).

## How it works

The site is plain HTML, CSS and JavaScript, served by GitHub Pages from the root of the repository. The HTML files at the root are generated, so edit the files in `src/` and rebuild.

| Path | What it is |
| --- | --- |
| `src/data.mjs` | Site facts, photo credits, alt text, gallery order, calculator locations |
| `src/build.mjs` | Page templates, structured data, sitemap |
| `src/photos.mjs` | Downloads the stock photos and writes AVIF and WebP sizes |
| `src/land.py` | Cuts the sky out of the hero photo and grades the land for four times of day |
| `src/icons.mjs` | Renders the favicon SVG to PNG and ICO |
| `assets/css/site.css`, `assets/js/site.js` | All styles and behaviour, written by hand |

```bash
npm install
npm run build
npm run serve
```

`npm run photos` is only needed after adding a photo to `src/data.mjs`. `npm run land` needs Python with Pillow and NumPy.

## Photographs

The wedding photographs are from [Pexels](https://www.pexels.com) under the [Pexels license](https://www.pexels.com/license/), and every photographer is credited at [/about-this-project/#credits](https://photography.karanobe.com/about-this-project/#credits). They are not covered by this repository's MIT license. The portrait in Seville is of Karan Oberoi.

Type: [Imbue](https://github.com/Etcetera-Type-Co/Imbue) and [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), both under the SIL Open Font License.
