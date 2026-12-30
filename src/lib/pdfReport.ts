import { jsPDF } from 'jspdf';
import { LoanApplicationInput, PredictionBreakdown } from '../shared/types';
import { formatCurrency, formatDate } from './format';

export function downloadPredictionPdf(params: {
  applicationCode: string;
  createdAt: string;
  input: LoanApplicationInput;
  prediction: PredictionBreakdown;
}): void {
  const { applicationCode, createdAt, input, prediction } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  // Navy Header Banner
  doc.setFillColor(11, 30, 61);
  doc.rect(0, 0, pageWidth, 104, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AI-Based Loan Approval Prediction System', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(207, 224, 249);
  doc.text('Explainable Loan Eligibility Assessment Report (Academic Demonstration)', margin, 62);
  doc.text(`Reference: ${applicationCode}   ·   Date: ${formatDate(createdAt)}`, margin, 80);

  y = 132;

  // Result Summary Card
  const isHigh = prediction.eligibilityCategory.includes('High');
  const isMod = prediction.eligibilityCategory.includes('Moderate');
  const badgeRgb: [number, number, number] = isHigh
    ? [4, 120, 87]
    : isMod
      ? [180, 83, 9]
      : [185, 28, 28];

  doc.setFillColor(244, 248, 253);
  doc.setDrawColor(207, 224, 249);
  doc.roundedRect(margin, y, contentWidth, 92, 6, 6, 'FD');

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ESTIMATED ELIGIBILITY CATEGORY', margin + 18, y + 24);

  doc.setTextColor(...badgeRgb);
  doc.setFontSize(16);
  doc.text(prediction.eligibilityCategory, margin + 18, y + 48);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Risk Level: ${prediction.riskLevel}   ·   Weighted Score: ${prediction.rawScore} / 100`,
    margin + 18,
    y + 70,
  );

  // Probability readout on right side
  doc.setTextColor(...badgeRgb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text(`${prediction.approvalProbability}%`, pageWidth - margin - 20, y + 52, {
    align: 'right',
  });
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Est. Approval Probability', pageWidth - margin - 20, y + 68, {
    align: 'right',
  });

  y += 120;

  // Applicant & Loan Snapshot Table
  doc.setTextColor(11, 30, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Applicant & Financial Snapshot', margin, y);
  y += 14;

  const rows: Array<[string, string, string, string]> = [
    ['Applicant Name', input.applicantName, 'Requested Loan', formatCurrency(input.loanAmountRequested)],
    ['Age / Marital Status', `${input.age} yrs · ${input.maritalStatus}`, 'Loan Term', `${input.loanTermMonths} months`],
    ['Employment Type', `${input.employmentType} (${input.employmentExperienceYears} yrs)`, 'Estimated Monthly EMI', formatCurrency(prediction.estimatedMonthlyEmi)],
    ['Education', input.education, 'Debt-to-Income Ratio', `${prediction.debtToIncomeRatio}%`],
    ['Monthly Income', formatCurrency(input.monthlyIncome), 'Loan-to-Income Ratio', `${prediction.loanToIncomeRatio}x`],
    ['Annual Income', formatCurrency(input.annualIncome), 'Disposable Surplus', formatCurrency(prediction.disposableMonthlyIncome)],
    ['Credit Score', `${input.creditScore} / 900`, 'Existing Obligations', formatCurrency(input.existingLoanAmount)],
    ['Property Area', input.propertyArea, 'Dependents', `${input.numberOfDependents}`],
  ];

  doc.setFontSize(9.5);
  rows.forEach((r, idx) => {
    const rowY = y + idx * 24;
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, rowY - 12, contentWidth, 24, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(r[0], margin + 8, rowY + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(r[1], margin + 125, rowY + 4);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(r[2], margin + contentWidth / 2 + 8, rowY + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(r[3], pageWidth - margin - 8, rowY + 4, { align: 'right' });
  });

  y += rows.length * 24 + 28;

  // Explainable Scoring Factors
  doc.setTextColor(11, 30, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Explainable Factor Breakdown', margin, y);
  y += 16;

  prediction.factors.forEach((factor) => {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y - 6, pageWidth - margin, y - 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${factor.name} (${factor.valueLabel})`, margin + 4, y + 8);

    const scoreText = `${factor.scoreAwarded} / ${factor.maxScore} pts`;
    doc.setTextColor(
      factor.sentiment === 'positive' ? 4 : factor.sentiment === 'neutral' ? 180 : 185,
      factor.sentiment === 'positive' ? 120 : factor.sentiment === 'neutral' ? 83 : 28,
      factor.sentiment === 'positive' ? 87 : factor.sentiment === 'neutral' ? 9 : 28,
    );
    doc.text(scoreText, pageWidth - margin - 4, y + 8, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(factor.explanation, contentWidth - 8);
    doc.text(wrapped, margin + 4, y + 21);
    y += 28 + wrapped.length * 9;
  });

  y += 8;

  // Summary & Disclaimer Box
  if (y > 680) {
    doc.addPage();
    y = 48;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const summaryLines = doc.splitTextToSize(prediction.summaryExplanation, contentWidth - 28);
  const discLines = doc.splitTextToSize(`${prediction.fairnessNotice} ${prediction.disclaimer}`, contentWidth - 28);
  const boxHeight = 36 + summaryLines.length * 12 + discLines.length * 10;
  doc.roundedRect(margin, y, contentWidth, boxHeight, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 30, 61);
  doc.text('Assessment Summary & Academic Disclaimer', margin + 14, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(summaryLines, margin + 14, y + 32);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(discLines, margin + 14, y + 38 + summaryLines.length * 12);

  const safeFile = applicationCode.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Loan_Assessment_${safeFile}.pdf`);
}
