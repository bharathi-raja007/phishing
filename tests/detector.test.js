"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze } = require("../src/detector.js");

test("adds a scheme to a bare website address", function () {
  const result = analyze("example.com");

  assert.equal(result.url, "https://example.com/");
  assert.equal(result.hostname, "example.com");
  assert.equal(result.model, "logistic-regression-demo");
});

test("identifies several common phishing indicators", function () {
  const result = analyze("http://paypal-account.example.net/login?urgent=update");

  assert.equal(result.level, "high");
  assert.ok(result.findings.some(function (finding) {
    return finding.text.includes("brand name");
  }));
  assert.ok(result.findings.some(function (finding) {
    return finding.text.includes("HTTPS");
  }));
});

test("does not mistake a genuine brand subdomain for impersonation", function () {
  const result = analyze("https://help.paypal.com/account");

  assert.ok(!result.findings.some(function (finding) {
    return finding.text.includes("brand name");
  }));
});

test("rejects non-web protocols and incomplete hostnames", function () {
  assert.throws(function () { analyze("javascript:alert(1)"); }, /Only web links/);
  assert.throws(function () { analyze("localhost"); }, /complete website address/);
});

test("rejects blank and malformed input with readable errors", function () {
  assert.throws(function () { analyze("   "); }, /Enter a website address/);
  assert.throws(function () { analyze("https://["); }, /valid URL/);
});
