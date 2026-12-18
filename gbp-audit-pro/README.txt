GBP AUDIT PRO — LOCAL SEO TOOLKIT
Version 1.0.0 | Manifest V3 | No API key needed

INSTALL IN GOOGLE CHROME
1. Download and extract GBP-Audit-Pro-v1.0.0.zip.
2. Open Google Chrome and go to chrome://extensions/
3. Turn on Developer mode (upper-right corner).
4. Click Load unpacked and select the extracted gbp-audit-pro folder.
   Select the folder that contains manifest.json, not the ZIP itself.
5. Click the Extensions (puzzle) icon and pin GBP Audit Pro.
6. Keep the extracted folder in a permanent location. To update, replace its
   files with a trusted updated version and click Reload on chrome://extensions.

FIRST AUDIT
- Open Google Maps or Google Search in a normal Chrome tab.
- In Maps, select ONE business so its individual details panel is visible.
- Click GBP Audit Pro's toolbar icon and select Capture profile.
- Verify the extracted data. If capture is unavailable or misses a field,
  enter/edit details manually.
- In the verification checklist, choose Present, Confirmed missing,
  Not verified, or Not applicable for each item. Filled fields count as present.
  Clear incorrect field values before marking them missing.
- Click Save profile & audit. Unsaved draft changes are not retained when the
  popup is closed. Repeat for competitors using separate individual listings.

WHAT EACH SECTION DOES
Overview          Saved profiles, quick capture and audit coverage.
Profile audit     Name, category, address/service area, phone, website, hours,
                  description, appointments, rating, review count, Maps URL,
                  Place ID/CID (where explicitly available), local notes and
                  a 12-item verification checklist.
Competitors       Compare saved profiles, confirmed gaps and review volume.
Reviews           Manual anonymised samples and optional capture of currently
                  visible Maps star labels plus explicit owner-reply labels.
                  Review capture does not collect author names or review text.
                  To capture, save/select the correct business first, open its
                  Reviews tab in Maps, invoke the extension and choose Reviews.
                  Verify the preview, then save. An absent reply label is unknown.
                  Sample metrics are not an analysis of all Google reviews.
Website SEO       Open the business site, click the extension icon there, then
                  Scan current website. Checks loaded-page title, description,
                  H1, canonical, meta robots, HTTPS, viewport, lang, image alt
                  attributes, recognised local-business schema, visible tel links,
                  address signals, Maps links and heuristic NAP comparison.
                  NAP = name, address, phone.
Rank tracker      Enter manual keyword, location, surface, observed rank/date and
                  notes. Blank rank means Not found in your checked results.
Link tools        Extract explicitly present Place ID/CID from URL; generate Maps
                  search, direct review, GBP UTM tracking and WhatsApp links.
                  Test links before sharing. A CID is not a Place ID. Short Maps
                  URLs may contain neither. For an official review link use
                  Business Profile > Read reviews > Get more reviews.
Reports           CSV for saved profiles/competitors, selected review sample,
                  website audit or rank observations; raw JSON export; printable
                  selected-profile report (Chrome Print > Save as PDF).

SCORING
Confirmed completeness = Present / (Present + Confirmed missing) * 100.
Verification coverage = (Present + Confirmed missing) /
                        (Total checklist items - Not applicable) * 100.
The score is undefined when nothing is verified. Unverified items and N/A do
not depress the completeness score. Use coverage alongside the score.
These are internal checklist metrics, NOT scores or ranking factors from Google.

PRIVACY & LIMITATIONS
- Permission scope: activeTab, scripting and storage. No all-site persistent
  access, network fetches, API key, background service, third-party analytics,
  account login or external server. Capture only on a user action.
- Business records are stored locally using Chrome extension storage.
  Uninstallation may delete them. Export records first. JSON export is for raw
  data portability; this version does not provide JSON import.
- No automated crawling, bulk extraction, hidden/private profile access,
  review posting, ranking automation, or live geogrid tracking.
- Google UI/language changes may prevent capture or cause incorrect results.
  Verify captured details, especially phone, review counts, category, address,
  review labels and identifiers. Manual editing is available. English Maps and
  Search layouts are the main capture target. Only currently visible/reachable
  listing panel data is inspected; no automatic opening, scrolling or pagination.
- Website scan is a heuristic single-page snapshot, not a crawl, performance
  audit, Google index status check, full schema validation or accessibility audit.
- NAP differences may be formatting differences rather than actual mismatches.
- No patient, customer, or sensitive personal information should be entered in
  notes or exported. Use content you are authorised to inspect and retain.
  Review Google/website terms before using captured information.
- This independent extension is not a Google product and is not approved by,
  endorsed by or affiliated with Google.

TEST STATUS
Manifest and referenced assets validated, JavaScript syntax checked, utility
calculations and populated/empty UI rendering smoke-tested with mocked storage.
Live Chrome installation and live Google selectors could not be exercised in
the build environment and should be verified after unpacking.

OFFICIAL RESOURCES
Chrome extensions: https://developer.chrome.com/docs/extensions/
Manage extensions: https://support.google.com/chrome_webstore/answer/2664769
Google review links: https://support.google.com/business/answer/16816815

Troubleshooting: If Chrome reports a manifest missing error, select the inner
gbp-audit-pro directory. If the profile/website scan cannot access a page,
open a regular HTTP(S) tab, click the toolbar icon on that tab, and retry.
Chrome internal pages, the Chrome Web Store and some restricted pages cannot
be scanned. If Google changes layout, enter profile details manually.
