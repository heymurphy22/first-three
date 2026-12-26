# FIRST THREE — Security and privacy inventory

**Review date:** December 26, 2026  
**Scope:** Public GitHub Pages website and the GitHub Actions news publishing workflow.

This is an implementation inventory, not a certification or legal opinion. Recheck it whenever a script, embedded form, font, map, image source, workflow, or data field changes.

## Architecture and applicability

- Public static site hosted by GitHub Pages from the `main` branch.
- Scheduled GitHub Actions workflow retrieves public news material and updates public JSON/HTML data.
- No FIRST THREE visitor accounts, login, password reset, database, Supabase, Firebase, payments, subscriptions, user-upload feature, private messaging, health-data feature, AI chat/model integration, ad pixel, analytics SDK, session replay, or marketing-email sender was found in the current repository review.
- Mission Control's passcode is a client-side convenience gate, not authentication or access control. Its HTML and data are public; no secret or private data may be placed there.
- Consequently, database RLS, account authorization/IDOR testing, login rate limits, account deletion, subscription cancellation, payment disclosures, app-store privacy forms, COPPA account flows, health-data restrictions, AI chat disclosures, user-content DMCA agent registration, and email/SMS marketing controls are not current product features. Reassess before adding any of them.

## Third-party services and data flows

| Service/resource | Where it is used | Data that may reach the provider | Purpose / notes |
|---|---|---|---|
| GitHub Pages / GitHub Actions | Entire public site; publishing workflow | Hosting requests can include IP address, requested URL, time, user-agent, referrer and security/diagnostic data. Actions receives repository/workflow metadata and public upstream requests. | Hosting, deployment, source control, automation. Provider controls its own logs and retention. |
| Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) | Stylesheets across HTML pages | Browser network request metadata, IP address, user-agent, referrer and requested font stylesheet/font files. | DM Sans and Playfair Display typography. These are third-party font requests, not a site analytics tracker. |
| Google Forms (`docs.google.com`) | Homepage feedback form; embedded form loads only after Accept, with a direct link available after Reject | Form answers and any contact details a visitor chooses to submit, plus Google request/device metadata. | Voluntary feedback. Do not assume submissions are anonymous or confidential. Form retention/access is controlled by the form owner and Google configuration. |
| unpkg (`unpkg.com`) | Story map; Leaflet 1.9.4 CSS and JavaScript loaded when map initializes | Browser request metadata and requested library asset. | Delivers the map library. |
| OpenStreetMap tile service (`tile.openstreetmap.org`) | Story tracker map | IP address, requested tile coordinates/zoom, browser request metadata and potentially referrer. | Displays map tiles. Map attribution is shown in the map. Service availability and usage policy are controlled by OpenStreetMap. |
| News publishers and image/CDN hosts | Story cards, archive, source comparison and external links | When an externally hosted image is requested, provider receives normal image-request metadata and the requested image URL. Clicking external links sends the visitor to that publisher. | Article references and story imagery. Exact image hosts can vary by edition; review generated `news.json`, `story-tracker.json` and archive data when they change. |

No dedicated advertising, analytics, chat, or session-replay provider was identified in the reviewed first-party scripts. This does not mean third-party hosting providers collect no technical logs.

## First-party data and browser storage

| Data / key | Location | Purpose | Retention |
|---|---|---|---|
| `firstThreeStorageConsent` | Browser localStorage | Stores the visitor's Accept/Reject choice for optional storage. | Until the visitor clears browser site data. |
| `firstThreeWelcomeDismissed` | Browser localStorage, only after Accept | Remembers that the welcome message was dismissed. | Until the visitor clears browser site data. |
| `firstThreeMissionControlUnlocked` | Browser sessionStorage, only after Accept | Remembers the convenience-gate state for the current session; it is not authentication. | Normally cleared when the browser tab/session ends. |
| Legacy `firstThreeTheme` | No longer read or written by current code | Previously stored a theme preference; the site now forces dark mode. | An old value may remain on an existing visitor device until that visitor clears browser site data. |
| Feedback text and optional contact details | Google Forms, not a FIRST THREE account database | Visitor-submitted feedback or correction reports. | Controlled by the Google Form owner and Google's service settings; FIRST THREE must confirm the form's retention/access settings. |
| Public edition/story JSON | Public repository and GitHub Pages | Headlines, descriptions, source comparisons, accuracy/tracker/archive records and image/article references. | Publicly available until replaced or removed; repository history may retain prior committed versions. |

The site should not request passwords, financial data, government identifiers, medical information, or confidential information through its feedback form.

## Security controls implemented in the repository

- Python automation dependencies are explicitly version-pinned in `requirements.txt`.
- Dependabot checks Python dependencies and GitHub Actions dependencies weekly.
- A dedicated GitHub Actions workflow runs `pip-audit`, compile checks, the accessibility structure validator, the broadcast regression tests, and Gitleaks secret scanning on pushes, pull requests, and a weekly schedule.
- Existing public-data validation and broadcast regression tests remain in the publishing workflow.
- The public site uses HTTPS through GitHub Pages. The repository workflow requires GitHub Actions write access to publish generated public edition data and deploy Pages; do not add unrelated secrets to that workflow.

## Controls that still require owner action or manual review

- Enable GitHub secret scanning and push protection in repository Settings → Code security and analysis, if available for this repository/plan. Confirm the setting in GitHub; a workflow file cannot enable the repository-level feature.
- Review the latest Gitleaks and dependency-audit workflow results. Rotate any real credential immediately if one is detected; then remove it from current code and clean repository history as appropriate.
- Confirm GitHub Pages is configured to enforce HTTPS.
- Review GitHub Actions permissions and third-party action versions before changing workflows. Pin third-party actions to verified full commit SHAs when practical.
- Review the Google Form's access, response collection, and deletion/retention settings. The repository cannot reveal those account-side settings.
- Consider self-hosting the two Google font families after verifying font files and licenses; until then Google Fonts remains a disclosed third-party request.
- GitHub Pages does not provide a repository-level mechanism for arbitrary HTTP response headers. A `_headers` file is not automatically enforced by GitHub Pages. Do not claim that HSTS, CSP, `X-Content-Type-Options`, or `Permissions-Policy` response headers are configured unless verified at the live response layer.
- Run real browser tests with keyboard-only navigation, screen readers, contrast measurement, and network inspection. The automated HTML validator is a structural check, not a WCAG 2.2 AA conformance audit.

## Change-control rule

Any change that adds a form, field, vendor, SDK, font, map provider, analytics tool, AI feature, account, payment, email/text sender, upload, or new browser-storage key must update this inventory and the privacy policy in the same change. Rerun dependency, secret, accessibility, and regression checks before deployment.
