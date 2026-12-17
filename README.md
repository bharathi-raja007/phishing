# LinkLens

LinkLens is a small, privacy-first phishing URL detection **demo**. It runs in the browser, analyzes the URL's structure, and shows the warning signs behind its estimated risk.

## Run it

You need Node.js to run the tests and Python 3 to serve the static site. There are no npm dependencies.

```sh
npm test
npm start
```

Open [http://localhost:4173](http://localhost:4173) in your browser.

## How it works

- `src/detector.js` extracts URL features and trains a small logistic-regression classifier on illustrative, synthetic examples.
- `src/app.js` displays the result and its human-readable findings.
- All analysis happens locally in the browser. The URL is not submitted to a server, opened, or fetched.
- The included training examples are for demonstrating the workflow only; they are not a representative phishing dataset.

## Important limitations

This is a learning prototype, **not a security product**. Its small synthetic training set is not suitable for real-world threat detection, and the score is not a calibrated probability. It can miss phishing sites or flag legitimate links. HTTPS does not mean a site is trustworthy. Do not rely on this tool as your only protection.

For production use, evaluate a properly licensed, representative, regularly maintained dataset; split it into independent train, validation, and test sets; measure false-positive and false-negative rates; calibrate scores; and add a trusted reputation feed or a carefully operated server-side model. Keep privacy and safe handling of submitted URLs in mind.
