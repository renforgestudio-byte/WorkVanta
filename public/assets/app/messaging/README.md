# app/messaging/ — Shared Inbox visual references

Used by:
- `/app/messages/inbox`, `/team`, `/clients`, `/leads`, `/email`, `/meta`, `/whatsapp`, `/settings`
- `/app/healthcare/messages` (secure messaging variant)

Expected assets (drop in before Phase 4/7 ship, PNG or WebP only):
- `business-messaging-dashboard-interface.webp` — primary three-pane shared inbox layout
- `healthcare-messaging-dashboard-interface.webp` — secure healthcare variant (HIPAA notice, audit panel)
- `message-thread-detail-drawer.webp` — right-side drawer with thread + composer
- `provider-connection-state-card.webp` — channel cards (Gmail/Outlook/Meta/WhatsApp)

Rules:
- No SVG.
- No AI-generated vendor logos in the message channel badges — use `integrations/google/`, `integrations/microsoft/`, `integrations/meta/` PNGs.
