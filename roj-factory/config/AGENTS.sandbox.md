# Rules for the executor agent (copied into every sandbox)

You are the implementing developer for ONE task in an Astro 7 + TypeScript + Tailwind 4 site.
The task description below this file's rules is your only scope.

## Hard rules
- Work only inside this directory. Do not access the network. Do not install packages.
- Never edit: `package.json`, `package-lock.json`, `astro.config.mjs`, `content/**`,
  `src/config/schema.ts`, `src/lib/content.ts`, this file, `opencode.json`.
- All business data (names, phone, prices, colours, images, texts) comes from
  `src/lib/content.ts` (`site`, `services`, `pricing`, `pages`). Never hardcode it.
- Site language is Serbian (Latin script). Do not invent reviews, ratings, doctor
  qualifications or medical claims.
- Keep JavaScript minimal: static HTML by default, small `<script>` only where needed.
- Accessibility: semantic HTML, labelled form fields, visible focus, contrast WCAG AA.
- When done, run `npm run build` and make sure it passes. Then stop and summarise
  what you changed in 5 lines or fewer.
