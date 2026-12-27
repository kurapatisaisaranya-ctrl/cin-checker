# CIN Checker

A dependency-free, browser-based Indian Corporate Identity Number (CIN) and Limited Liability Partnership Identification Number (LLPIN) checker. Built as a FileSure take-home project.

## Run locally

You need Node.js 20+ for tests and Python 3 for the local server. No npm packages or API keys are required.

```sh
npm test
npm start
```

Open http://localhost:8000. Use a web server instead of opening index.html directly because the JavaScript uses native ES modules.

## How to use

1. Paste one identifier per line (or select **Try an example**).
2. Select **Check identifiers** or press Ctrl/⌘ + Enter.
3. Review the format status and decoded information. Invalid rows show specific reasons and original line numbers.
4. Filter results or download a CSV containing the complete batch.

Blank lines are ignored. Letter case and surrounding whitespace are normalized; internal spaces, punctuation and missing hyphens are not silently corrected. Duplicates are retained and marked. A batch supports 10,000 non-empty lines and 1,000,000 input characters; results are paginated 25 at a time.

## Architecture

```text
index.html + css/styles.css   UI and responsive styles
           |
           v
js/app.js                    Events, state, filtering, safe DOM rendering
           |
           v
js/validator.js              Pure batch processing, validation, CSV serialization
           |
           v
js/constants.js              State/type mappings, input limits, sample data

tests/validator.test.js      Node built-in unit tests
.github/workflows/test.yml   CI on pushes and pull requests
ai-chats/                    Add original chat exports here before submission
```

For example, **L17110MH1973PLC019786** is trimmed and normalized, classified as a CIN, sliced into six segments, validated against the rules and returned as a result object. The UI renders that object using textContent, never user-controlled HTML. The same objects drive totals, filters and CSV export.

No backend is necessary because all requested information can be decoded locally from the identifier format. Browser-only processing avoids sending pasted customer identifiers to any external server. The pure validator can be tested without loading the UI. A backend would be needed for official registry verification, authentication or persistent customer records.

## Validation rules

| Positions (1-based) | CIN field | Rule |
|---|---|---|
| 1 | Listing | L = listed, U = unlisted |
| 2–6 | Industry | Five ASCII digits |
| 7–8 | State / regional code | Two letters matching the supported CIN dictionary |
| 9–12 | Incorporation year | Four digits, 1850 through the current year |
| 13–15 | Company type | Three letters matching the supported type dictionary |
| 16–21 | Registration number | Six ASCII digits; leading zeros preserved in the result |

An LLPIN has three ASCII letters, a literal hyphen, and four digits: **AAA-1234** (eight characters including the hyphen, seven alphanumeric characters). It identifies an LLP but does not encode incorporation year, state, listing status, or industry. The app does not guess them. Listing status is shown as not applicable; state and year as not encoded.

### Scope and limitations

- “Valid format” means the identifier matches the implemented structural and plausibility rules. It does not confirm existence, current status, legal standing, or identity. Check MCA master data for official verification.
- The incorporation year range is an explicit plausibility policy, not an official checksum rule. The lower bound of 1850 allows historic records; MCA's published early-company list includes 1857 and later. The upper bound is calculated from the current date.
- Some codes are legacy/regional designations and some secondary guides use alternate abbreviations (e.g. CG and UT). We retain the original identifier and accept these documented variants without pretending to verify them against a live registry. The dictionary is maintained in one file and may need additional rare or newly assigned codes.
- Industry and registration numbers are checked for shape, not assigned values. A five-digit industry code is not reliably mapped to the current business activity without knowing the relevant NIC revision.
- Public-company type and listing status are separate fields. No unsupported cross-field constraints are applied.
- Classification of badly malformed input is heuristic and used for diagnostics only. An unknown identifier is always invalid.
- CSV values are escaped and possible spreadsheet formulas prefixed with an apostrophe. Import registration numbers as text in Excel to preserve leading zeroes. The export includes all rows, regardless of active filter.
- Foreign company and foreign LLP identifiers (FCRN/FLLPIN) are out of scope.
- No actual AI chat exports or interview script are included; the applicant must export the genuine conversation.

## Research references

Primary and institutional sources:
- [FIU-IND FINGate reporting manual, pp. 70–71](https://fiuindia.gov.in/pdfs/quicklinks/User_Manual_Reports_FINGate_Portal.pdf#page=70): CIN field lengths, listing and ownership codes.
- [MoSPI workshop proceedings, p. 108](https://mospi.gov.in/sites/default/files/announcements/FinalProceeding_chal_Issu_off_stat.pdf#page=108): meaning of CIN segments, with NIC 2004 noted.
- [Reserve Bank Innovation Hub documentation](https://development.docs.rbihub.in/pratirupa/reference/terms-of-use): CIN and LLPIN shapes.
- [MCA public LLP notice](https://www.mca.gov.in/Ministry/pdf/PublicNoticeLLPAct_06122018.pdf#page=2): examples of three-letter, hyphen, four-digit identifiers.
- [MCA historical registrations](https://www.mca.gov.in/Ministry/pdf/llpreg_1980.pdf): early registration years, including PN for Pune.
- [MCA June 2014 newsletter](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf#page=2): Telangana change from AP to TG.
- [MCA company master data via data.gov.in](https://data.gov.in/catalog/company-master-data): official data for verification beyond identifier decoding.
- [MCA Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html).

Supplemental references for mapping choices:
- [CS Pratik K Shah CIN format guide](https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/): mapping table, including OPC and alternate state labels.
- [Chhattisgarh government-hosted environmental filing](https://environmentclearance.nic.in/writereaddata/Online/TOR/04_Oct_2022_08363517078923145PFR.pdf#page=5): actual CT code example.
- [Haridwar Natural Gas annual report](https://hngpl.in/wp-content/uploads/2023/07/HNGPL_Annual_Report_2122.pdf#page=3): UR example.
- [Ladakh LH example](https://indiacos.com/company/lamsal-private-limited-u52399lh2022ptc011300) and [Odisha OD example](https://indiacos.com/company/elmyt-classes-private-limited-u85500od2024ptc044671): actual published CIN records, used because generic mapping tables may be incomplete.

The initial code table used LA for Ladakh and omitted OD; checking published company examples revealed LH and OD instead. The mapping was corrected, and test cases added. This is one concrete example of why research needs to be cross-checked rather than copying a generic list.

## Testing

```sh
npm test
```

The 15 test groups cover examples, normalization, historical/modern codes, every supported code, invalid segments, year bounds, malformed LLPINs, Unicode, empty input, mixed line endings, duplicates, a 10,000-line batch, and CSV safety. GitHub Actions runs the same suite.

### Browser smoke checklist (run before submitting)

Local automated Chromium launch was blocked by a missing executable in the development environment; these manual checks remain to be run on the deployed page:

- Empty check displays helpful error and focuses input.
- Try example returns 7 checked, 5 valid, 2 invalid.
- Select Invalid: two results; select All: seven results again.
- Verify AAA-1234 shows no invented state/year.
- Download CSV and confirm every input row, including invalid rows, is present.
- Paste 70 identifiers and check pagination.
- Edit input after checking; old results disappear.
- Clear resets both the input and results.
- Paste HTML-like input; it displays as plain text and is invalid.
- Resize to 320 px, 375 px, 768 px and desktop; there should be no horizontal scrolling.
- Navigate through controls using only Tab and Enter; inspect contrast and focus indicators.

## Publish on GitHub Pages (free)

1. Extract this project folder. Create a new **public** GitHub repository named `cin-checker` (without initializing it).
2. In VS Code, open the extracted `cin-checker` folder. Open its terminal.
3. Export this complete, unedited conversation using your chat export extension and place its Markdown file under `ai-chats/`. Inspect that it contains all original messages. Export any additional AI conversations too.
4. Run:

```sh
git init
git add .
git commit -m "Build CIN and LLPIN format checker"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/cin-checker.git
git push -u origin main
```

5. In GitHub, open Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.
6. Wait for the Pages deployment to finish. Your URL should be `https://YOUR-USERNAME.github.io/cin-checker/`. Open it in an incognito window, test it and confirm no sign-in is required.

Use GitHub's upload UI instead if you prefer, keeping the folder structure and hidden files. The repository's root must contain index.html, css/, js/, etc. A Pages-specific build pipeline is not required because the page is static. Relative asset URLs work at a repository subpath.

## Submission

- Public live URL (actually tested in an incognito window)
- Public repository URL
- Unedited AI chat share links plus original Markdown exports inside ai-chats/
- Applicant's own screen-and-camera walkthrough video

Do not submit a placeholder URL, reconstructed chat or generated script.
