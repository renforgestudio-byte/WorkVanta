# icons/admin/ — Custom WorkVanta admin UI icons

SVG allowed under Phase 2 policy:
- Custom WorkVanta admin icons (drawn by us or generated for our own UI)
- `safe_to_use = yes` when authored in-house

NOT allowed:
- Vendor logos (use `integrations/logos/` for PNG/WebP or `integrations/logos/svg-approved/` for official vendor SVGs only)
- AI-generated vendor logos of any format
- SVGs with `<script>`, `<foreignObject>`, event handlers, external refs

Naming:
- kebab-case
- prefix with the surface they live on (`sidebar-`, `topbar-`, `audit-`, …)
- avoid version numbers in filenames; track revisions in the manifest

Sanitization:
- Any SVG accepted via a user upload (Phase 3+) must pass through `src/lib/cms/svg-sanitize.ts` before storage. Files dropped directly in this folder by maintainers are considered pre-vetted.
