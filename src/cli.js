#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const rules = require('./cbamRules');

const filePath = process.argv[2];
if (!filePath || !fs.existsSync(filePath)) {
  console.error('Usage: node src/cli.js <cbam-report.xml|manifest.json>');
  process.exit(1);
}
const raw = fs.readFileSync(filePath, 'utf8');
const payload = filePath.toLowerCase().endsWith('.json') ? JSON.parse(raw) : { cbamXml: raw };
const res = rules.validateEuCbamXml(payload, filePath);
console.log(JSON.stringify(res, null, 2));
if (!res.valid) process.exit(1);
