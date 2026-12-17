(function () {
  "use strict";

  const form = document.getElementById("url-form");
  const input = document.getElementById("url-input");
  const errorMessage = document.getElementById("form-error");
  const resultSection = document.getElementById("result-section");
  const resultTitle = document.getElementById("result-title");
  const resultUrl = document.getElementById("result-url");
  const riskBadge = document.getElementById("risk-badge");
  const riskMeterFill = document.getElementById("risk-meter-fill");
  const riskScore = document.getElementById("risk-score");
  const findingCount = document.getElementById("finding-count");
  const findingList = document.getElementById("finding-list");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    runAnalysis(input.value);
  });

  document.querySelectorAll("[data-example]").forEach(function (button) {
    button.addEventListener("click", function () {
      input.value = button.dataset.example;
      runAnalysis(input.value);
    });
  });

  function runAnalysis(value) {
    errorMessage.hidden = true;
    errorMessage.textContent = "";

    let result;
    try {
      result = window.LinkLensDetector.analyze(value);
    } catch (error) {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
      input.focus();
      return;
    }

    renderResult(result);
  }

  function renderResult(result) {
    const percentage = Math.round(result.risk * 100);
    const labels = { low: "LOW RISK", medium: "CAUTION", high: "HIGH RISK" };
    const colors = { low: "#78ebc5", medium: "#f5c06a", high: "#ff8585" };

    resultTitle.textContent = result.level === "high"
      ? "This link looks suspicious"
      : result.level === "medium"
        ? "Take a closer look"
        : "No obvious warning signs";
    resultUrl.textContent = result.url;
    riskBadge.textContent = labels[result.level];
    riskBadge.className = "risk-badge " + result.level;
    riskMeterFill.style.width = percentage + "%";
    riskMeterFill.style.background = colors[result.level];
    riskScore.textContent = percentage + "% estimated risk";
    findingCount.textContent = result.findings.length + (result.findings.length === 1 ? " signal" : " signals");

    const listItems = result.findings.map(function (finding) {
      const item = document.createElement("li");
      item.className = "finding-item " + finding.severity;
      const icon = document.createElement("span");
      icon.className = "finding-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = finding.severity === "good" ? "✓" : "!";
      const text = document.createElement("span");
      text.textContent = finding.text;
      item.append(icon, text);
      return item;
    });
    findingList.replaceChildren.apply(findingList, listItems);
    resultSection.hidden = false;
    resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
})();
