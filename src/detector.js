(function (root, factory) {
  const detector = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = detector;
  } else {
    root.LinkLensDetector = detector;
  }
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";

  const FEATURE_NAMES = [
    "https",
    "ipAddress",
    "atSign",
    "punycode",
    "subdomains",
    "urlLength",
    "loginTerms",
    "urgencyTerms",
    "brandMismatch",
    "shortener",
    "unusualTld",
    "nonstandardPort",
    "hyphens",
    "encodedCharacters"
  ];

  const BRAND_DOMAINS = {
    amazon: "amazon.com",
    apple: "apple.com",
    facebook: "facebook.com",
    google: "google.com",
    microsoft: "microsoft.com",
    netflix: "netflix.com",
    paypal: "paypal.com"
  };
  const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "ow.ly"]);
  const UNUSUAL_TLDS = new Set(["click", "country", "gq", "link", "loan", "men", "ml", "support", "top", "work", "zip"]);
  const LOGIN_TERMS = /\b(?:account|auth|banking|billing|credential|login|password|signin|verify|wallet)\b/i;
  const URGENCY_TERMS = /\b(?:alert|confirm|expire|immediately|limited|now|restore|suspend|urgent|update)\b/i;
  const IP_ADDRESS = /^(?:\d{1,3}\.){3}\d{1,3}$/;

  function featureVector(parsedUrl) {
    const hostname = parsedUrl.hostname.toLowerCase().replace(/\.$/, "");
    const labels = hostname.split(".");
    const hostAndPath = hostname + parsedUrl.pathname;
    const brandMismatch = Object.entries(BRAND_DOMAINS).some(function (entry) {
      const brand = entry[0];
      const officialDomain = entry[1];
      return hostname.includes(brand) && hostname !== officialDomain && !hostname.endsWith("." + officialDomain);
    });
    const tld = labels.length > 1 ? labels[labels.length - 1] : "";
    const encodedCount = (parsedUrl.href.match(/%[0-9a-f]{2}/gi) || []).length;
    const loginCount = (hostAndPath.match(/\b(?:account|auth|banking|billing|credential|login|password|signin|verify|wallet)\b/gi) || []).length;
    const urgencyCount = (hostAndPath.match(/\b(?:alert|confirm|expire|immediately|limited|now|restore|suspend|urgent|update)\b/gi) || []).length;

    return [
      parsedUrl.protocol === "https:" ? 1 : 0,
      IP_ADDRESS.test(hostname) ? 1 : 0,
      parsedUrl.username.length > 0 || parsedUrl.password.length > 0 || parsedUrl.href.includes("@") ? 1 : 0,
      hostname.includes("xn--") ? 1 : 0,
      Math.min(Math.max(labels.length - 2, 0), 5) / 5,
      Math.min(parsedUrl.href.length, 200) / 200,
      Math.min(loginCount, 3) / 3,
      Math.min(urgencyCount, 3) / 3,
      brandMismatch ? 1 : 0,
      SHORTENERS.has(hostname) ? 1 : 0,
      UNUSUAL_TLDS.has(tld) ? 1 : 0,
      parsedUrl.port && parsedUrl.port !== "80" && parsedUrl.port !== "443" ? 1 : 0,
      Math.min((hostname.match(/-/g) || []).length, 6) / 6,
      Math.min(encodedCount, 10) / 10
    ];
  }

  function syntheticTrainingSet() {
    const examples = [
      ["https://www.wikipedia.org/", 0],
      ["https://www.example.com/about", 0],
      ["https://docs.python.org/3/library/", 0],
      ["https://developer.mozilla.org/en-US/", 0],
      ["https://www.mozilla.org/en-US/", 0],
      ["https://www.nasa.gov/", 0],
      ["https://www.github.com/features", 0],
      ["https://www.microsoft.com/", 0],
      ["https://www.google.com/search?q=weather", 0],
      ["https://www.apple.com/support/", 0],
      ["https://www.amazon.com/gp/help", 0],
      ["https://www.paypal.com/us/home", 0],
      ["http://secure-account-verify.example.net/login?session=update", 1],
      ["http://192.0.2.10/account/verify", 1],
      ["https://paypal-account.example.net/signin", 1],
      ["http://xn--secure-example.invalid/login", 1],
      ["https://account-confirm.example.click/urgent", 1],
      ["http://billing-alert.example.top/restore", 1],
      ["https://microsoft-login.example.work/verify", 1],
      ["https://signin.example.link/credential/update", 1],
      ["http://verify-now.example.loan/account", 1],
      ["https://secure-login.example.gq/password/confirm", 1],
      ["https://apple-account.example.support/alert", 1],
      ["https://google-auth.example.men/signin", 1]
    ];

    return examples.map(function (example) {
      const parsed = new URL(example[0]);
      return { features: featureVector(parsed), label: example[1] };
    });
  }

  function sigmoid(value) {
    if (value >= 0) {
      return 1 / (1 + Math.exp(-value));
    }
    const exp = Math.exp(value);
    return exp / (1 + exp);
  }

  function trainModel() {
    const samples = syntheticTrainingSet();
    const weights = new Array(FEATURE_NAMES.length + 1).fill(0);
    const learningRate = 0.18;
    const regularization = 0.015;
    const epochs = 1800;

    for (let epoch = 0; epoch < epochs; epoch += 1) {
      const gradients = new Array(weights.length).fill(0);
      samples.forEach(function (sample) {
        let logit = weights[0];
        sample.features.forEach(function (value, index) {
          logit += weights[index + 1] * value;
        });
        const error = sigmoid(logit) - sample.label;
        gradients[0] += error;
        sample.features.forEach(function (value, index) {
          gradients[index + 1] += error * value;
        });
      });

      weights.forEach(function (weight, index) {
        const gradient = gradients[index] / samples.length + (index === 0 ? 0 : regularization * weight);
        weights[index] = weight - learningRate * gradient;
      });
    }
    return weights;
  }

  const modelWeights = trainModel();

  function analyze(input) {
    if (typeof input !== "string" || input.trim() === "") {
      throw new TypeError("Enter a website address to analyze.");
    }

    let parsedUrl;
    try {
      const candidate = input.trim();
      parsedUrl = new URL(/^[a-z][a-z\d+.-]*:/i.test(candidate) ? candidate : "https://" + candidate);
    } catch (error) {
      throw new TypeError("That address doesn't look like a valid URL. Check it and try again.");
    }

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new TypeError("Only web links starting with http:// or https:// can be analyzed.");
    }
    if (!parsedUrl.hostname || !parsedUrl.hostname.includes(".")) {
      throw new TypeError("Enter a complete website address, such as example.com.");
    }

    const features = featureVector(parsedUrl);
    let logit = modelWeights[0];
    features.forEach(function (value, index) {
      logit += modelWeights[index + 1] * value;
    });

    const risk = sigmoid(logit);
    const findings = buildFindings(parsedUrl, features);
    return {
      url: parsedUrl.href,
      hostname: parsedUrl.hostname,
      risk: risk,
      level: risk >= 0.67 ? "high" : risk >= 0.38 ? "medium" : "low",
      findings: findings,
      model: "logistic-regression-demo"
    };
  }

  function buildFindings(parsedUrl, features) {
    const hostname = parsedUrl.hostname.toLowerCase().replace(/\.$/, "");
    const findings = [];
    const add = function (text, severity) {
      findings.push({ text: text, severity: severity });
    };

    if (features[1]) add("The address uses a numeric IP instead of a familiar domain name.", "warn");
    if (features[2]) add("The link contains an @ sign or embedded credentials, which can disguise its destination.", "warn");
    if (features[3]) add("The domain uses an encoded (punycode) name that can resemble another domain.", "warn");
    if (features[8]) add("A well-known brand name appears in a domain that does not match that brand's usual site.", "warn");
    if (features[9]) add("This is a URL-shortening domain, so the final destination is not visible here.", "caution");
    if (features[10]) add("The domain uses an uncommon top-level ending sometimes seen in deceptive links.", "caution");
    if (features[11]) add("The link uses a non-standard web port.", "caution");
    if (features[6] || features[7]) add("The address combines sign-in, account, or urgency language.", "caution");
    if (features[4] >= 0.6) add("The domain has several subdomain levels, making its actual site name harder to spot.", "caution");
    if (!features[0]) add("This link does not use HTTPS encryption.", "caution");
    if (parsedUrl.href.length > 120) add("The URL is unusually long, which can make its destination harder to inspect.", "caution");
    if (hostname.indexOf("-") !== -1 && features[12] >= 0.34) add("The domain contains several hyphens.", "caution");
    if (features[13] >= 0.3) add("The address contains many encoded characters.", "caution");
    if (!findings.length) add("No common warning signs were detected in this URL. That does not prove the site is safe.", "good");

    return findings;
  }

  return {
    analyze: analyze,
    featureNames: FEATURE_NAMES.slice()
  };
});
