# Pro Footballer Life Website

This website is live @ [profootballerlife.com](https://profootballerlife.com)

Built with [Astro](https://astro.build) and Tailwind CSS. It ships as static HTML, with a few small scripts for the interactive parts.

## Setup

Requires Node 22.23.4 or newer.

```bash
npm install
```

## Development Server

Start the development server on `http://localhost:4321`:

```bash
npm run dev
```

## Production

Build the site to `dist/`, then preview it locally:

```bash
npm run build
npm run preview
```

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.

## Languages

The site comes in the game's languages: English, Spanish, Portuguese, German, French and Turkish. Pages and posts are written in English only; the build makes a copy of each under `/es`, `/pt`, `/de`, `/fr` and `/tr` and swaps every line for its translation in `src/i18n/<language>.json`. A line without a translation stays in English, so a new page or post can go live before it is translated.

After changing or adding text:

```bash
npm run build
npm run i18n
```

This lists the new lines in `todo/<language>.json`. Fill in the empty values and run `npm run i18n` again to move them into the language files. Tags inside a sentence show up as `<1>...</1>`: keep each one in the translation.

Text that a script shows later goes in a `data-text-...` attribute, so it is translated too. `translate="no"` keeps a part in English, and `data-keep` keeps a link as it is. The 404 page is English only.

An English page sends visitors to the language they picked in the top bar, or else to their browser's language.

## Blog posts

Add a Markdown file to `src/content/blog/` with `title`, `description`, `date`, `author`, `type` and an optional `image` in its frontmatter. Put images in `src/assets/blog/` and reference them with a relative path so they get optimized:

```md
![Mail inbox](../../assets/blog/mail-feature@2x.png)
```

To use components in a post, name the file `.mdx` and import them, for example `Carousel` from `src/components/Carousel.astro`.
