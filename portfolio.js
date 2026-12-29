"use strict";
// This demo exclusively uses generated transaction IDs, never real business data.
const scenarios = {
  healthy: { missing: 0, duplicates: 0 },
  missing: { missing: 37, duplicates: 0 },
  duplicate: { missing: 0, duplicates: 24 },
  mixed: { missing: 52, duplicates: 18 }
};
const expected = Array.from({length: 1000}, (_, i) => "TX-" + String(i + 1).padStart(4, "0"));
const formatter = new Intl.NumberFormat("en-US");
let current = "healthy";
function simulate(name) {
  const scenario = scenarios[name];
  const omitted = new Set(expected.filter((_, i) => i % 17 === 4).slice(0, scenario.missing));
  const destination = expected.filter(id => !omitted.has(id));
  destination.push(...destination.slice(0, scenario.duplicates));
  const receivedUnique = new Set(destination);
  const missingIds = expected.filter(id => !receivedUnique.has(id));
  const duplicateRows = destination.length - receivedUnique.size;
  return { destination, receivedUnique, missingIds, duplicateRows,
    completeness: 100 * receivedUnique.size / expected.length };
}
function setText(id, value) { document.getElementById(id).textContent = value; }
function render(name) {
  current = name;
  const result = simulate(name);
  const unique = result.receivedUnique.size;
  const missing = result.missingIds.length;
  const duplicates = result.duplicateRows;
  document.querySelectorAll(".scenario").forEach(button => {
    const active = button.dataset.scenario === name;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("active", active);
  });
  setText("expected-count", formatter.format(expected.length));
  setText("received-count", formatter.format(unique));
  setText("missing-count", formatter.format(missing));
  setText("duplicates-count", formatter.format(duplicates));
  setText("bar-expected-text", formatter.format(expected.length));
  setText("bar-received-text", formatter.format(unique));
  setText("bar-missing-text", formatter.format(missing));
  setText("completeness", result.completeness.toFixed(1) + "%");
  document.getElementById("received-bar").style.width = result.completeness + "%";
  document.getElementById("missing-bar").style.width = (100 * missing / expected.length) + "%";
  document.getElementById("missing-count").classList.toggle("attention", missing > 0);
  document.getElementById("duplicates-count").classList.toggle("attention", duplicates > 0);
  const passed = missing === 0 && duplicates === 0;
  document.getElementById("demo-summary").classList.toggle("warning", !passed);
  setText("demo-status", passed ? "Control passed" : "Control needs investigation");
  let explanation;
  if (passed) explanation = "All expected IDs reached the destination exactly once. No completeness or duplicate failures.";
  else {
    const parts = [];
    if (missing) parts.push(formatter.format(missing) + " expected transaction IDs are absent from the destination.");
    if (duplicates) parts.push(formatter.format(duplicates) + " extra rows repeat a transaction ID.");
    explanation = parts.join(" ") + " Reconcile by transaction ID before closing the control.";
  }
  setText("demo-explanation", explanation);
}
document.querySelectorAll(".scenario").forEach(button => {
  button.addEventListener("click", () => render(button.dataset.scenario));
});
document.getElementById("download-sample").addEventListener("click", () => {
  const result = simulate(current);
  const counts = new Map();
  result.destination.forEach(id => counts.set(id, (counts.get(id) || 0) + 1));
  const rows = [["transaction_id","expected","destination_row_count","quality_status"]];
  for (const id of expected) {
    const count = counts.get(id) || 0;
    rows.push([id,1,count,count === 0 ? "missing" : count > 1 ? "duplicate" : "matched"]);
  }
  const blob = new Blob([rows.map(row => row.join(",")).join("\r\n") + "\r\n"], {type:"text/csv;charset=utf-8"});
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href; a.download = "synthetic-reconciliation-" + current + ".csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
});
render(current);
