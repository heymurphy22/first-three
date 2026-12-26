# FIRST THREE — Third-party notices

This project uses third-party software and hosted resources. Review the upstream license and provider terms before changing versions or distribution methods.

## Leaflet 1.9.4

- Used by the Story Tracker map; loaded from unpkg when the map initializes.
- License: BSD 2-Clause.
- Upstream source and license: https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE

## DM Sans and Playfair Display

- Used for site typography and currently requested from Google Fonts.
- Both font families are distributed under the SIL Open Font License (OFL); review the exact family license files at https://github.com/google/fonts/tree/main/ofl/dmsans and https://github.com/google/fonts/tree/main/ofl/playfairdisplay.
- Google Fonts is a third-party resource and is disclosed in the Privacy Policy. The site has not yet self-hosted these font files.

## OpenStreetMap

- Map tiles are requested from the OpenStreetMap tile service. Map data attribution is displayed in the map UI.
- Tile service use is subject to the OpenStreetMap tile usage policy: https://operations.osmfoundation.org/policies/tiles/.

## Python automation dependencies

The GitHub Actions publishing workflow uses `requests` and `beautifulsoup4`, with versions pinned in `requirements.txt`. Dependabot and the dependency-audit workflow check these dependencies. Consult each package's distribution metadata and license before adding or changing dependencies.

## Update rule

When adding a library, SDK, font, action, or externally hosted resource, record its version, source, license, purpose, and any required attribution here and in `docs/SECURITY-PRIVACY-INVENTORY.md`.
