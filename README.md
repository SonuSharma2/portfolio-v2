# Sonu Sharma, QA portfolio

Static site built with Astro. No UI framework; the animations and the API testing section (`src/scripts/api-test.ts`, questions in `ask.ts`, checks in `checks.ts`) are plain TypeScript.

    npm install
    npm run dev                                      # http://localhost:4321
    npm run build
    npx playwright install --only-shell chromium     # once
    npm test                                         # tests the last build

## Editing
All content is in `src/data/site.ts`. The page and `/api/v1/*.json` read from it.
The CV is `public/Sonu_Sharma_CV.pdf`. Edit `cv/Sonu_Sharma_CV.docx` in Word and save it as PDF over that file, then run `pip install pymupdf pillow` once and `python scripts/cv-preview.py` to refresh the on-page preview.

## Contact form
By default it opens the visitor's email app. To receive messages directly, get a free key from web3forms.com
and set `PUBLIC_WEB3FORMS_KEY` in `.env` locally, or as a repository variable on GitHub.

## Deploy
Push this folder as the root of a GitHub repository and set Pages > Source to "GitHub Actions".
The site deploys only if every test passes.
