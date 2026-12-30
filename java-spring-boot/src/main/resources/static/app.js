document.getElementById('predictForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  [
    'age', 'monthlyIncome', 'annualIncome', 'creditScore',
    'employmentExperienceYears', 'loanAmountRequested', 'loanTermMonths',
    'existingLoanAmount', 'existingMonthlyDebts', 'numberOfDependents'
  ].forEach((k) => { payload[k] = Number(payload[k]); });

  const box = document.getElementById('resultBox');
  box.classList.remove('d-none');
  box.textContent = 'Calculating eligibility estimate...';

  try {
    const res = await fetch('/api/loans/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      box.textContent = data.error || 'Prediction failed.';
      return;
    }
    box.replaceChildren();
    const title = document.createElement('h3');
    title.className = 'h5 fw-bold mb-2';
    title.textContent = `${data.eligibilityCategory} (${data.approvalProbability}%)`;
    const meta = document.createElement('p');
    meta.className = 'mb-2 text-secondary';
    meta.textContent = `Risk: ${data.riskLevel} · Score: ${data.rawScore}/100 · Est. EMI: ${data.estimatedMonthlyEmi} · DTI: ${data.debtToIncomeRatio}%`;
    const summary = document.createElement('p');
    summary.className = 'mb-2';
    summary.textContent = data.summaryExplanation;
    const disc = document.createElement('small');
    disc.className = 'text-muted d-block';
    disc.textContent = data.disclaimer;
    box.append(title, meta, summary, disc);
  } catch {
    box.textContent = 'Unable to connect to Java Spring Boot backend.';
  }
});
