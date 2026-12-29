'use strict';

/**
 * Deterministic EU CBAM Definitive Registry XML & Reg (EU) 2026/1740 Validator.
 * Technical XML conformance preflight only; not customs, tax, or legal advice.
 */

const EORI_RX = /^[A-Z]{2}[A-Za-z0-9]{1,15}$/;
const CN_8_RX = /^\d{8}$/;
const TARIC_10_RX = /^\d{10}$/;

function firstTag(xml, name) {
  const rx = new RegExp(`<(?:[A-Za-z0-9_-]+:)?${name}\\b[^>]*>([^<]+)</(?:[A-Za-z0-9_-]+:)?${name}>`, 'i');
  const m = rx.exec(xml);
  return m ? m[1].trim() : null;
}

function getExpectedDefaultMarkupPct(sectorRaw = '', reportingYear = 2027) {
  const sec = String(sectorRaw || '').toUpperCase();
  if (sec.includes('FERTIL')) return 1;
  const yr = Number(reportingYear) || 2027;
  if (yr <= 2026) return 10;
  if (yr === 2027) return 20;
  return 30;
}

function validateEuCbamXml(payload = {}, fileName = 'cbam-report.xml') {
  const xml = String(payload.cbamXml || '').trim();
  const goodsItems = Array.isArray(payload.goodsItems) ? payload.goodsItems : [];
  if (xml.length > 262144 || goodsItems.length > 500) {
    return {
      ok: false,
      valid: false,
      regulation: 'Commission Implementing Regulation (EU) 2026/1740',
      findings: [{ code: 'CBAM_PAYLOAD_TOO_LARGE', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2026/1740', detail: 'cbamXml must be <= 256 KB and goodsItems[] must contain <= 500 items.' }]
    };
  }
  if (!xml && goodsItems.length === 0) {
    return {
      ok: false,
      valid: false,
      regulation: 'Commission Implementing Regulation (EU) 2026/1740',
      findings: [{ code: 'CBAM_EMPTY_PAYLOAD', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2026/1740', detail: 'Provide cbamXml string and/or goodsItems[] array.' }]
    };
  }

  const findings = [];
  const yr = Number(firstTag(xml, 'ReportingYear') || payload.reportingYear || 2027);
  let eoriValid = null;

  if (xml) {
    const extractedEori = String(payload.eoriNumber || firstTag(xml, 'DeclarantEORI') || '').trim();
    eoriValid = EORI_RX.test(extractedEori);
    if (!eoriValid) {
      findings.push({ code: 'CBAM_INVALID_DECLARANT_EORI', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2023/956 Art. 5', detail: 'Declarant EORI must start with a 2-letter EU Member State ISO code followed by 1..15 alphanumeric chars.' });
    }
    const hasRoot = /<(?:[A-Za-z0-9_-]+:)?(?:CBAMCommunication|CBAMReport)\b/i.test(xml);
    if (!hasRoot) {
      findings.push({ code: 'CBAM_MISSING_ROOT_ELEMENT', severity: 'CRITICAL', file: fileName, citation: 'EU CBAM XSD', detail: 'XML must contain <CBAMCommunication> or <CBAMReport> root element.' });
    }
    if (/<TotalIncludingMarkup\d{4}\b/i.test(xml)) {
      findings.push({ code: 'CBAM_DEPRECATED_PREMARKUP_COLUMN', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2026/1740', detail: 'Deleted static pre-marked-up element found; emit BaseSpecificEmbeddedEmissions instead.' });
    }
    if (hasRoot && !firstTag(xml, 'BaseSpecificEmbeddedEmissions') && !firstTag(xml, 'DirectEmbeddedEmissions')) {
      findings.push({ code: 'CBAM_MISSING_BASE_EMISSIONS_NODE', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2026/1740 Annex IV', detail: 'Missing mandatory BaseSpecificEmbeddedEmissions element.' });
    }
  }

  let totalNetMassTonnes = 0;
  goodsItems.forEach((item, idx) => {
    const label = `GoodItem #${idx + 1}`;
    const cn = String(item?.cnCode || '').replace(/\s+/g, '');
    const taric = String(item?.taricSubCode || '').replace(/\s+/g, '');
    const mass = Number(item?.netMassTonnes) || 0;
    totalNetMassTonnes += mass;
    if (!CN_8_RX.test(cn) && !TARIC_10_RX.test(cn)) {
      findings.push({ code: 'CBAM_INVALID_CN_CODE', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2023/956 Annex I', detail: `${label}: cnCode "${cn || 'missing'}" must be 8 (CN) or 10 (TARIC) digits.` });
    }
    if (taric && !TARIC_10_RX.test(taric)) {
      findings.push({ code: 'CBAM_INVALID_TARIC_SUBCODE', severity: 'HIGH', file: fileName, citation: 'Reg (EU) 2026/1740', detail: `${label}: taricSubCode "${taric}" must be 10 digits.` });
    }
    if (item?.hasPrecursors && !item?.precursorEmissionsIncluded) {
      findings.push({ code: 'CBAM_MISSING_PRECURSOR_NODE', severity: 'CRITICAL', file: fileName, citation: 'Reg (EU) 2026/1740 Annex III', detail: `${label}: Complex good "${cn}" flags precursors without nested precursor emissions.` });
    }
  });

  if (totalNetMassTonnes >= 50) {
    findings.push({ code: 'CBAM_EXCEEDS_50_TONNE_THRESHOLD', severity: 'INFO', file: fileName, citation: 'Omnibus CBAM Threshold', detail: `Cumulative mass ${Math.round(totalNetMassTonnes * 100) / 100} tonnes triggers mandatory Authorized CBAM Declarant reporting.` });
  }

  const sectorHint = firstTag(xml, 'Sector') || goodsItems[0]?.sector || 'IRON_AND_STEEL';
  const hasBlocking = findings.some((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH');
  return {
    ok: !hasBlocking,
    valid: !hasBlocking,
    regulation: 'Commission Implementing Regulation (EU) 2026/1740',
    reportingYear: yr,
    eoriValid,
    expectedDefaultMarkupPct: getExpectedDefaultMarkupPct(sectorHint, yr),
    itemsChecked: goodsItems.length,
    totalNetMassTonnes: Math.round(totalNetMassTonnes * 1000) / 1000,
    findings
  };
}

function toSarif(findings, version = '1.0.0') {
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'EU CBAM 2026/1740 XML Linter', version, informationUri: 'https://github.com/xiaomo945/eu-cbam-2027-xml-linter' } },
      results: findings.map((f) => ({
        ruleId: f.code,
        level: f.severity === 'INFO' ? 'note' : f.severity === 'HIGH' ? 'warning' : 'error',
        message: { text: `${f.detail} (${f.citation})` },
        locations: [{ physicalLocation: { artifactLocation: { uri: f.file || 'cbam-report.xml' }, region: { startLine: 1 } } }]
      }))
    }]
  };
}

module.exports = { validateEuCbamXml, toSarif };
