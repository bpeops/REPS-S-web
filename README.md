# REPS-S web app

**Resistance Exercise Performance and Size Standards.** An interactive dashboard of evidence-based change thresholds for muscle performance and size.

REPS-S pools resistance-training studies into Bayesian multilevel estimates of four change thresholds per outcome: SWC 0.2, SWC 0.5, MCID and MDC 95. Use them to judge whether a change is worthwhile, clinically meaningful, or real rather than measurement error.

- **Clinician:** read an outcome's thresholds and check one patient's pre/post change.
- **Trainer:** compare change by sex, and read the training programs of the contributing studies.
- **Researcher:** waterfall, MDC by study, percent attaining each threshold, prior vs. posterior, and the full results table.

Short explainer videos (with captions and transcripts) and a user guide are built in.

## Data

The data in `public/data/` is de-identified. Studies are labelled "Study 1" to "Study 16" and link to their PubMed records; participants are row codes (P00001, …). No original study identifiers, exact ages, BMI or training durations are included, and the tests in `src/lib/deid.test.js` stop the build if any appear.

## Run locally

Requires Node.js 20 or later.

```sh
npm install
npm run dev      # http://localhost:5173 with live reload
npm test         # threshold logic checked against R reference values, plus de-identification checks
npm run build    # production build
```

## Deployment

Every push to `main` runs `.github/workflows/pages.yml`, which tests, builds and publishes the site to GitHub Pages.

The data files are produced by `scripts/export_web_data.R` from the project's source data, which is not in this repository.
