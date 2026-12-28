---
version: 1
slug: "web-frontend-src-pages-landing-tsx"
primary_target: "web-frontend/src/pages/Landing.tsx"
related_targets: ["web-frontend/src/pages/Dashboard.tsx","web-frontend/src/components/Layout.tsx"]
---

# Landing page and farmer dashboard

Scope: landing page, farmer dashboard, shared header and dialogs. Modes: Persuade (landing), Operate (dashboard). Audience: pig and poultry farmers on phones outdoors, and portfolio reviewers. Proof: signs logged day by day lead to a warning. Constraints: same functions, sections, names and copy; "warning, not a diagnosis" and demo labels stay; content text at least 14px.

## Direction contract

- **THESIS:** The farm's logs are a wall calendar on which a warning visibly builds. Refuses the glowing sensor dashboard.
- **OWN-WORLD:** White ground, 1px grey rules, ink rules at section edges, square corners. Ink #20242C, muted #4B515C, rule #D3D6DB, brick #9A4536 with pale tints of it. Eczar for dates, numbers and headings; Anek for everything else, in the matching script. Tally marks and one hand-drawn ring.
- **STORY:** A visitor sees ordinary days, then signs adding up, then the disease named with a vet as the next step.
- **FIRST VIEWPORT:** Landing: the month grid fills the page; the headline takes the four blank days before the 1st, with Start Free Trial under it. Dashboard: welcome, one line of figures, the 14-day strip, then the warning beside its signs and the alerts.
- **FORM:** Wall calendar. seed: none (pinned) "Wall calendar (Recommended)"
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Data rule: a tally counts the signs the expert system returns for that day alone. Never fill in a count.
