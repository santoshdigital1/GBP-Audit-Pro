# GBP Audit Pro — Local SEO Toolkit

A Manifest V3 Chrome extension for auditing individual Google Business Profiles, comparing saved competitors, analysing review samples, checking the visible website, recording manual rank observations and generating local marketing links.

## Install for local testing

1. Download the [Chrome extension package](docs/GBP-Audit-Pro-v1.0.0.zip) and extract it.
2. Visit `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**, click **Load unpacked**, and select the extracted directory containing `manifest.json`. Alternatively, clone this repository and select the `gbp-audit-pro/` directory.
4. Pin the extension and test it from a normal webpage or a single Google Maps listing.

## Publish to Chrome Web Store

The ZIP inside `docs/` has `manifest.json` at the archive root and is designed for upload through the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole/). The package is not a published Chrome Web Store listing. A registered developer must complete the listing, privacy disclosures, screenshots and review process. Test the extension in Chrome before submission.

## Website and privacy

The static product site and privacy policy are located in `docs/`. For GitHub Pages, use **Settings → Pages → Deploy from a branch → main → /docs**. The intended site URL is https://santoshdigital1.github.io/GBP-Audit-Pro/ and the policy is at https://santoshdigital1.github.io/GBP-Audit-Pro/privacy.html after deployment.

The extension requests only `activeTab`, `scripting`, and `storage`. Captured and entered data is processed on the user's device. Users initiate captures and exports. Google page changes can affect capture; manual entry remains available. Audit scores are internal checklist scores; rank tracking is manual, not a ranking service.

See [the full user guide](gbp-audit-pro/README.txt) for limitations and workflows.

## Development and validation

No build step or dependencies are required. Edit the files in `gbp-audit-pro/`.
Run `node tests/check.cjs` for the unit and mocked-UI checks. Live Chrome installation, site extraction and review should be tested separately before public release.

To rebuild the store ZIP from the current directory:

```sh
(cd gbp-audit-pro && zip -r ../docs/GBP-Audit-Pro-v1.0.0.zip .)
```

This is an independent toolkit, not affiliated with or endorsed by Google.
