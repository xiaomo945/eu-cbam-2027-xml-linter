# EU CBAM 2026/1740 XML & CN/TARIC Linter

![EU CBAM 2026/1740 XML and CN/TARIC Linter banner](media/banner.png)

**[Install from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.eu-cbam-2027-xml-linter)** · Quick Open: `ext install flyinghippo.eu-cbam-2027-xml-linter`

```bash
code --install-extension flyinghippo.eu-cbam-2027-xml-linter
```



Validate **EU Carbon Border Adjustment Mechanism (CBAM)** Definitive Registry XML reports against **Commission Implementing Regulation (EU) 2026/1740** and **Reg (EU) 2023/956** locally inside VS Code. Zero supplier XML or emission data leaves your machine.

## Local Rules ($0, Zero Upload)
- `CBAM_INVALID_DECLARANT_EORI`: validates EU Member State 2-letter ISO code + 1..15 alphanumeric EORI format.
- `CBAM_MISSING_ROOT_ELEMENT`: checks `<CBAMCommunication>` or `<CBAMReport>` root node.
- `CBAM_DEPRECATED_PREMARKUP_COLUMN`: catches deleted `TotalIncludingMarkup*` elements replaced by `BaseSpecificEmbeddedEmissions`.
- `CBAM_MISSING_BASE_EMISSIONS_NODE`: enforces Annex IV `BaseSpecificEmbeddedEmissions` presence.
- `CBAM_INVALID_CN_CODE` / `CBAM_INVALID_TARIC_SUBCODE`: validates 8-digit CN and 10-digit TARIC codes in JSON manifests.
- `CBAM_MISSING_PRECURSOR_NODE` / `CBAM_EXCEEDS_50_TONNE_THRESHOLD`: checks Annex III precursors and cumulative 50-tonne Omnibus threshold.
- Exports SARIF 2.1.0 locally for CI pull-request gates.

## Optional Companion Web Tool & Hosted MCP Passes
- **Web Validator (`2 free calls/day per IP`)**: [tryouraitools.com/tools/eu-cbam-xml-validator/](https://tryouraitools.com/tools/eu-cbam-xml-validator/?utm_source=github&utm_medium=readme&utm_campaign=eu_cbam_2027)
- **30-Day Solo Pass (`$9` one-time, 1,000 checks, zero auto-renew)**: `https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx`
- **90-Day Team Pass (`$49` one-time, up to 5 devs, 15,000 shared checks, zero auto-renew)**: `https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce`
- **Key Claim & `mcp.json`**: `https://einvoice-api.tryouraitools.com/claim`

> Technical XML conformance preflight only; not tax, customs, or legal advice.

## Feedback & Reviews

Found a real issue caught before CI or production? Please [leave a quick review on VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.eu-cbam-2027-xml-linter&ssr=false#review-details) (or open a GitHub issue) so we can prioritize new checks.
