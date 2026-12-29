import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rules = require('../src/cbamRules.js');
const ROOT = path.resolve(import.meta.dirname, '..');

test('passes valid CBAM Reg 2026/1740 XML and calculates markup pct', () => {
  const xml = '<CBAMReport><ReportingYear>2027</ReportingYear><DeclarantEORI>DE1234567890</DeclarantEORI><Sector>IRON_AND_STEEL</Sector><BaseSpecificEmbeddedEmissions>1.85</BaseSpecificEmbeddedEmissions></CBAMReport>';
  const res = rules.validateEuCbamXml({ cbamXml: xml, goodsItems: [{ cnCode: '72081000', netMassTonnes: 60 }] }, 'ok.xml');
  assert.equal(res.valid, true);
  assert.equal(res.expectedDefaultMarkupPct, 20);
  assert.ok(res.findings.some((f) => f.code === 'CBAM_EXCEEDS_50_TONNE_THRESHOLD'));
});

test('catches invalid EORI, deprecated pre-markup, bad CN code, missing precursor, and redlines', () => {
  const xml = '<BadRoot><DeclarantEORI>123</DeclarantEORI><TotalIncludingMarkup2027>2.2</TotalIncludingMarkup2027></BadRoot>';
  const res = rules.validateEuCbamXml({ cbamXml: xml, goodsItems: [{ cnCode: '7208', hasPrecursors: true, precursorEmissionsIncluded: false }] }, 'bad.xml');
  const codes = res.findings.map((f) => f.code);
  for (const c of ['CBAM_INVALID_DECLARANT_EORI', 'CBAM_MISSING_ROOT_ELEMENT', 'CBAM_DEPRECATED_PREMARKUP_COLUMN', 'CBAM_INVALID_CN_CODE', 'CBAM_MISSING_PRECURSOR_NODE']) {
    assert.ok(codes.includes(c), `Expected ${c} in ${codes.join(',')}`);
  }
  assert.equal(rules.toSarif([]).version, '2.1.0');

  const forbidden = /\b(Permanent|Lifetime|Forever|Perpetual|PayPal|useaitools\.me|workers\.dev|prod_4jslo|prod_6NCT|prod_3jJI|prod_7O6F|Zero-PII|RAM-only)\b|\u2014|49\/yr|19\/mo|3 free|5 free/i;
  for (const rel of ['package.json', 'README.md', 'CHANGELOG.md', 'src/extension.js', 'src/cli.js', 'src/cbamRules.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!forbidden.test(content), `Redline hit in ${rel}`);
  }
});
