# integrations/logos/svg-approved/ — Official vendor SVG logos only

Drop SVG vendor logos here only when ALL of the following are true:

1. The SVG was downloaded from the vendor's **official brand kit** (Google Brand Resource Center, Microsoft Brand Tools, Meta Brand Resources, Slack brand guidelines, etc.) or provided directly by the user/vendor.
2. The vendor's brand guidelines permit usage as an integration card identifier in a third-party SaaS.
3. The file was sanitized — no `<script>`, `<foreignObject>`, event handlers, external `<use>`/`<image>` references, embedded tracking pixels, or unsafe `data:` URIs.

For each file, add a row to the manifest with:
- `source = official_brand_kit` (or `user_provided`)
- `safe_to_use = needs_review` until a maintainer verifies the license + sanitization.
- `license_notes` summarizing the vendor's usage restrictions.

If any of the above is uncertain → convert to PNG/WebP, store under `integrations/logos/`, or drop the asset entirely and use a text-only integration card.
