# WorkVanta Visual Assets — PNG/WebP Only Package

## Non-Negotiable Asset Rules

- Use only `.png` or `.webp` image assets in the codebase.
- Do not use `.svg` files.
- Do not manually recreate logos or vendor assets.
- Do not AI-generate vendor logos.
- Vendor logos must come from official brand kits or user-approved PNG/WebP assets.
- If an official PNG/WebP logo is not available, use a text-only integration card until the correct logo is provided.
- Do not embed logos as inline SVG.
- Do not use icon/logo traces that imitate official brands.

## Claude Instruction

Audit this asset folder before implementation. Use `asset_manifest_png_webp_only.csv` to map each asset to the correct page/module. Every UI page should reference the closest visual asset. Do not create new manual logo assets unless the user provides official PNG/WebP files.
