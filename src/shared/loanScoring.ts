import {
  EligibilityCategory,
  FactorImpact,
  LoanApplicationInput,
  PredictionBreakdown,
  RiskLevel,
} from './types.ts';

/**
 * Deterministic, explainable creditworthiness scoring engine.
 * Exact mathematical mirror of Java backend:
 * java-spring-boot/src/main/java/com/loanprediction/service/LoanPredictionService.java
 *
 * Protected characteristics (including `gender`, religion, caste, race)
 * are intentionally ignored and never read during prediction.
 */

export const ILLUSTRATIVE_ANNUAL_RATE = 9.25;

export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  termMonths: number,
): number {
  if (principal <= 0 || termMonths <= 0) return 0;
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate <= 0) return principal / termMonths;
  const factor = Math.pow(1 + monthlyRate, termMonths);
  return (principal * monthlyRate * factor) / (factor - 1);
}

function roundTo(value: number, decimals = 1): number {
  const pow = Math.pow(10, decimals);
  return Math.round(value * pow) / pow;
}

export function validateLoanInput(raw: Partial<LoanApplicationInput>): {
  valid: boolean;
  errors: Record<string, string>;
  sanitized?: LoanApplicationInput;
} {
  const errors: Record<string, string> = {};

  const applicantName = String(raw.applicantName ?? '').trim();
  if (applicantName.length < 2 || applicantName.length > 120) {
    errors.applicantName = 'Enter the applicant full name (2 to 120 characters).';
  }

  const age = Number(raw.age);
  if (!Number.isFinite(age) || age < 18 || age > 75) {
    errors.age = 'Applicant age must be between 18 and 75 years.';
  }

  const annualIncome = Number(raw.annualIncome);
  if (!Number.isFinite(annualIncome) || annualIncome < 0 || annualIncome > 100_000_000) {
    errors.annualIncome = 'Enter a valid annual income.';
  }

  const monthlyIncome = Number(raw.monthlyIncome);
  if (!Number.isFinite(monthlyIncome) || monthlyIncome <= 0 || monthlyIncome > 10_000_000) {
    errors.monthlyIncome = 'Monthly income must be greater than zero.';
  }

  const creditScore = Number(raw.creditScore);
  if (!Number.isFinite(creditScore) || creditScore < 300 || creditScore > 900) {
    errors.creditScore = 'Credit score must be between 300 and 900.';
  }

  const existingLoanAmount = Number(raw.existingLoanAmount ?? 0);
  if (!Number.isFinite(existingLoanAmount) || existingLoanAmount < 0 || existingLoanAmount > 100_000_000) {
    errors.existingLoanAmount = 'Existing loan amount cannot be negative.';
  }

  const numberOfDependents = Number(raw.numberOfDependents ?? 0);
  if (!Number.isFinite(numberOfDependents) || numberOfDependents < 0 || numberOfDependents > 15) {
    errors.numberOfDependents = 'Dependents must be between 0 and 15.';
  }

  const loanAmountRequested = Number(raw.loanAmountRequested);
  if (!Number.isFinite(loanAmountRequested) || loanAmountRequested < 10_000 || loanAmountRequested > 100_000_000) {
    errors.loanAmountRequested = 'Requested loan amount must be at least 10,000.';
  }

  const loanTermMonths = Number(raw.loanTermMonths);
  if (!Number.isFinite(loanTermMonths) || loanTermMonths < 6 || loanTermMonths > 420) {
    errors.loanTermMonths = 'Loan term must be between 6 and 420 months.';
  }

  const employmentExperienceYears = Number(raw.employmentExperienceYears ?? 0);
  if (!Number.isFinite(employmentExperienceYears) || employmentExperienceYears < 0 || employmentExperienceYears > 55) {
    errors.employmentExperienceYears = 'Employment experience must be between 0 and 55 years.';
  }

  const existingMonthlyDebts = Number(raw.existingMonthlyDebts ?? 0);
  if (!Number.isFinite(existingMonthlyDebts) || existingMonthlyDebts < 0 || existingMonthlyDebts > 10_000_000) {
    errors.existingMonthlyDebts = 'Existing monthly debts cannot be negative.';
  }

  const validMarital = ['Single', 'Married', 'Divorced', 'Widowed'];
  const maritalStatus = (validMarital.includes(String(raw.maritalStatus))
    ? raw.maritalStatus
    : 'Single') as LoanApplicationInput['maritalStatus'];

  const validEducation = ['High School', 'Graduate', 'Postgraduate', 'Doctorate', 'Not Graduate'];
  const education = (validEducation.includes(String(raw.education))
    ? raw.education
    : 'Graduate') as LoanApplicationInput['education'];

  const validEmployment = ['Salaried', 'Government', 'Self-Employed', 'Business', 'Contract', 'Unemployed'];
  const employmentType = (validEmployment.includes(String(raw.employmentType))
    ? raw.employmentType
    : 'Salaried') as LoanApplicationInput['employmentType'];

  const validArea = ['Urban', 'Semi-Urban', 'Rural'];
  const propertyArea = (validArea.includes(String(raw.propertyArea))
    ? raw.propertyArea
    : 'Urban') as LoanApplicationInput['propertyArea'];

  const validGender = ['Prefer not to say', 'Female', 'Male', 'Non-binary'];
  const gender = validGender.includes(String(raw.gender)) ? String(raw.gender) : 'Prefer not to say';

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      applicantName,
      age: Math.round(age),
      gender,
      maritalStatus,
      education,
      employmentType,
      annualIncome: Math.round(annualIncome),
      monthlyIncome: Math.round(monthlyIncome),
      creditScore: Math.round(creditScore),
      existingLoanAmount: Math.round(existingLoanAmount),
      numberOfDependents: Math.round(numberOfDependents),
      loanAmountRequested: Math.round(loanAmountRequested),
      loanTermMonths: Math.round(loanTermMonths),
      propertyArea,
      employmentExperienceYears: roundTo(employmentExperienceYears, 1),
      existingMonthlyDebts: Math.round(existingMonthlyDebts),
    },
  };
}

export function evaluateLoanEligibility(input: LoanApplicationInput): PredictionBreakdown {
  // IMPORTANT: input.gender is intentionally NOT referenced anywhere in this function.
  const effectiveAnnualIncome =
    input.annualIncome > 0 ? input.annualIncome : input.monthlyIncome * 12;
  const effectiveMonthlyIncome =
    input.monthlyIncome > 0 ? input.monthlyIncome : effectiveAnnualIncome / 12;

  const estimatedMonthlyEmi = calculateMonthlyEmi(
    input.loanAmountRequested,
    ILLUSTRATIVE_ANNUAL_RATE,
    input.loanTermMonths,
  );

  // Estimate monthly service on existing loan balance (~1.8% per month if not separately reported in debts)
  const inferredExistingLoanMonthly =
    input.existingLoanAmount > 0 ? input.existingLoanAmount * 0.015 : 0;
  const totalExistingMonthlyObligation =
    input.existingMonthlyDebts + Math.max(0, inferredExistingLoanMonthly - input.existingMonthlyDebts * 0.5);

  const totalMonthlyDebtLoad = estimatedMonthlyEmi + totalExistingMonthlyObligation;
  const debtToIncomeRatio = (totalMonthlyDebtLoad / effectiveMonthlyIncome) * 100;
  const loanToIncomeRatio = input.loanAmountRequested / Math.max(1, effectiveAnnualIncome);
  const disposableMonthlyIncome = effectiveMonthlyIncome - totalMonthlyDebtLoad;
  const repaymentCapacityPercent = (disposableMonthlyIncome / effectiveMonthlyIncome) * 100;

  const factors: FactorImpact[] = [];

  // 1. Credit Score (max 30 points)
  let creditPts = 3;
  let creditSentiment: FactorImpact['sentiment'] = 'negative';
  let creditExp = 'Credit score below 600 signals elevated historical repayment risk.';
  if (input.creditScore >= 780) {
    creditPts = 30;
    creditSentiment = 'positive';
    creditExp = 'Excellent credit standing indicates consistent on-time repayment history.';
  } else if (input.creditScore >= 740) {
    creditPts = 26;
    creditSentiment = 'positive';
    creditExp = 'Strong credit score supports favorable repayment reliability.';
  } else if (input.creditScore >= 700) {
    creditPts = 21;
    creditSentiment = 'positive';
    creditExp = 'Good credit score meets typical underwriting benchmarks.';
  } else if (input.creditScore >= 650) {
    creditPts = 15;
    creditSentiment = 'neutral';
    creditExp = 'Fair credit score; strengthening payment history can raise eligibility.';
  } else if (input.creditScore >= 600) {
    creditPts = 9;
    creditSentiment = 'negative';
    creditExp = 'Sub-prime credit range introduces moderate-to-high default sensitivity.';
  }
  factors.push({
    id: 'credit_score',
    name: 'Credit Score',
    sentiment: creditSentiment,
    scoreAwarded: creditPts,
    maxScore: 30,
    valueLabel: `${input.creditScore} / 900`,
    explanation: creditExp,
  });

  // 2. Debt-to-Income Ratio (max 24 points)
  let dtiPts = 2;
  let dtiSentiment: FactorImpact['sentiment'] = 'negative';
  let dtiExp = 'Projected monthly obligations consume over 55% of gross monthly income.';
  if (debtToIncomeRatio <= 25) {
    dtiPts = 24;
    dtiSentiment = 'positive';
    dtiExp = 'Low debt-to-income ratio leaves substantial breathing room for repayments.';
  } else if (debtToIncomeRatio <= 35) {
    dtiPts = 20;
    dtiSentiment = 'positive';
    dtiExp = 'Healthy debt-to-income ratio aligns with prudent lending limits.';
  } else if (debtToIncomeRatio <= 45) {
    dtiPts = 14;
    dtiSentiment = 'neutral';
    dtiExp = 'Moderate debt load; reducing existing debts or extending tenure helps.';
  } else if (debtToIncomeRatio <= 55) {
    dtiPts = 8;
    dtiSentiment = 'negative';
    dtiExp = 'Elevated debt-to-income ratio tightens household cash flow.';
  }
  factors.push({
    id: 'dti_ratio',
    name: 'Debt-to-Income Ratio',
    sentiment: dtiSentiment,
    scoreAwarded: dtiPts,
    maxScore: 24,
    valueLabel: `${roundTo(debtToIncomeRatio, 1)}%`,
    explanation: dtiExp,
  });

  // 3. Loan-to-Income & Repayment Capacity (max 18 points)
  let capacityPts = 0;
  if (loanToIncomeRatio <= 2.5) capacityPts += 10;
  else if (loanToIncomeRatio <= 4.0) capacityPts += 8;
  else if (loanToIncomeRatio <= 5.5) capacityPts += 5;
  else if (loanToIncomeRatio <= 7.0) capacityPts += 2;
  else capacityPts += 0;

  if (repaymentCapacityPercent >= 50) capacityPts += 8;
  else if (repaymentCapacityPercent >= 35) capacityPts += 6;
  else if (repaymentCapacityPercent >= 20) capacityPts += 4;
  else if (repaymentCapacityPercent >= 10) capacityPts += 2;

  const capacitySentiment: FactorImpact['sentiment'] =
    capacityPts >= 13 ? 'positive' : capacityPts >= 8 ? 'neutral' : 'negative';
  factors.push({
    id: 'repayment_capacity',
    name: 'Repayment Capacity & LTI',
    sentiment: capacitySentiment,
    scoreAwarded: capacityPts,
    maxScore: 18,
    valueLabel: `${roundTo(loanToIncomeRatio, 2)}x annual income`,
    explanation:
      capacitySentiment === 'positive'
        ? 'Requested principal is well-proportioned to annual income with strong monthly surplus.'
        : capacitySentiment === 'neutral'
          ? 'Loan multiple is manageable, though surplus margin after EMI should be monitored.'
          : 'High loan-to-income multiple puts strain on estimated residual monthly income.',
  });

  // 4. Employment Stability & Experience (max 14 points)
  let empBase = 0;
  switch (input.employmentType) {
    case 'Government':
      empBase = 8;
      break;
    case 'Salaried':
      empBase = 7;
      break;
    case 'Business':
      empBase = 6;
      break;
    case 'Self-Employed':
      empBase = 5;
      break;
    case 'Contract':
      empBase = 3;
      break;
    case 'Unemployed':
    default:
      empBase = 0;
      break;
  }

  let expBonus = 0;
  if (input.employmentExperienceYears >= 8) expBonus = 6;
  else if (input.employmentExperienceYears >= 5) expBonus = 5;
  else if (input.employmentExperienceYears >= 3) expBonus = 4;
  else if (input.employmentExperienceYears >= 1) expBonus = 2;
  else expBonus = 0;

  const empPts = Math.min(14, input.employmentType === 'Unemployed' ? 0 : empBase + expBonus);
  const empSentiment: FactorImpact['sentiment'] =
    empPts >= 10 ? 'positive' : empPts >= 6 ? 'neutral' : 'negative';
  factors.push({
    id: 'employment_stability',
    name: 'Employment Stability',
    sentiment: empSentiment,
    scoreAwarded: empPts,
    maxScore: 14,
    valueLabel: `${input.employmentType} · ${input.employmentExperienceYears} yrs`,
    explanation:
      empSentiment === 'positive'
        ? 'Stable employment category paired with established tenure strengthens income predictability.'
        : empSentiment === 'neutral'
          ? 'Moderate employment continuity; additional income documentation may be requested.'
          : 'Limited job tenure or variable employment type increases income volatility risk.',
  });

  // 5. Existing Debt Exposure & Loan Structure (max 8 points)
  const existingDebtRatio = input.existingLoanAmount / Math.max(1, effectiveAnnualIncome);
  let debtPts = 0;
  if (existingDebtRatio === 0 && input.existingMonthlyDebts === 0) debtPts += 5;
  else if (existingDebtRatio <= 0.75) debtPts += 4;
  else if (existingDebtRatio <= 1.5) debtPts += 2;
  else debtPts += 0;

  if (input.propertyArea === 'Urban') debtPts += 3;
  else if (input.propertyArea === 'Semi-Urban') debtPts += 2;
  else debtPts += 1;

  const debtSentiment: FactorImpact['sentiment'] =
    debtPts >= 6 ? 'positive' : debtPts >= 4 ? 'neutral' : 'negative';
  factors.push({
    id: 'debt_collateral',
    name: 'Existing Obligations & Area',
    sentiment: debtSentiment,
    scoreAwarded: debtPts,
    maxScore: 8,
    valueLabel: `${input.propertyArea} · ${roundTo(existingDebtRatio, 2)}x existing`,
    explanation:
      debtSentiment === 'positive'
        ? 'Light existing liabilities and strong market area liquidity support the request.'
        : debtSentiment === 'neutral'
          ? 'Moderate existing obligations balanced by standard property area profile.'
          : 'Heavy existing loan obligations reduce incremental borrowing headroom.',
  });

  // 6. Household Load & Education Profile (max 6 points)
  let profilePts = 0;
  if (input.numberOfDependents === 0) profilePts += 3;
  else if (input.numberOfDependents <= 2) profilePts += 2;
  else if (input.numberOfDependents <= 3) profilePts += 1;

  if (input.education === 'Doctorate' || input.education === 'Postgraduate') profilePts += 3;
  else if (input.education === 'Graduate') profilePts += 2;
  else profilePts += 1;

  const profileSentiment: FactorImpact['sentiment'] =
    profilePts >= 5 ? 'positive' : profilePts >= 3 ? 'neutral' : 'negative';
  factors.push({
    id: 'household_profile',
    name: 'Household & Education Load',
    sentiment: profileSentiment,
    scoreAwarded: profilePts,
    maxScore: 6,
    valueLabel: `${input.numberOfDependents} dependents · ${input.education}`,
    explanation:
      profileSentiment === 'positive'
        ? 'Lower dependent burden and advanced qualification suggest resilient earning capacity.'
        : 'Higher household commitments reduce discretionary cash available for emergencies.',
  });

  const rawScore = Math.max(
    0,
    Math.min(
      100,
      factors.reduce((sum, item) => sum + item.scoreAwarded, 0),
    ),
  );

  // Calibrated logistic curve centered at 54 points for smooth educational probability mapping
  const logistic = 1 / (1 + Math.exp(-(rawScore - 54) / 11.5));
  let approvalProbability = roundTo(5 + logistic * 91.5, 1);
  if (input.creditScore < 500 || disposableMonthlyIncome < 0) {
    approvalProbability = Math.min(approvalProbability, 34.5);
  }
  if (input.employmentType === 'Unemployed') {
    approvalProbability = Math.min(approvalProbability, 28.0);
  }

  let eligibilityCategory: EligibilityCategory;
  let riskLevel: RiskLevel;
  if (approvalProbability >= 72) {
    eligibilityCategory = EligibilityCategory.HIGH;
    riskLevel = RiskLevel.LOW;
  } else if (approvalProbability >= 45) {
    eligibilityCategory = EligibilityCategory.MODERATE;
    riskLevel = RiskLevel.MODERATE;
  } else {
    eligibilityCategory = EligibilityCategory.LOW;
    riskLevel = RiskLevel.HIGH;
  }

  const positiveFactors = factors
    .filter((f) => f.sentiment === 'positive')
    .map((f) => `${f.name} (${f.valueLabel}): ${f.explanation}`);

  const negativeFactors = factors
    .filter((f) => f.sentiment === 'negative')
    .map((f) => `${f.name} (${f.valueLabel}): ${f.explanation}`);

  const summaryExplanation =
    eligibilityCategory === EligibilityCategory.HIGH
      ? `Based on an explainable weighted score of ${rawScore}/100, this profile indicates strong estimated repayment capacity with a projected debt-to-income ratio of ${roundTo(debtToIncomeRatio, 1)}% and a credit score of ${input.creditScore}.`
      : eligibilityCategory === EligibilityCategory.MODERATE
        ? `Based on an explainable weighted score of ${rawScore}/100, this profile sits in the moderate eligibility band. Balancing the projected debt-to-income ratio (${roundTo(debtToIncomeRatio, 1)}%), loan amount, or credit score could materially improve the estimate.`
        : `Based on an explainable weighted score of ${rawScore}/100, the current financial indicators show elevated repayment strain (${roundTo(debtToIncomeRatio, 1)}% debt-to-income ratio). Lowering the requested principal, extending the term, or reducing existing debts may improve eligibility.`;

  return {
    rawScore,
    approvalProbability,
    eligibilityCategory,
    riskLevel,
    estimatedAnnualRate: ILLUSTRATIVE_ANNUAL_RATE,
    estimatedMonthlyEmi: Math.round(estimatedMonthlyEmi),
    totalExistingMonthlyObligation: Math.round(totalExistingMonthlyObligation),
    debtToIncomeRatio: roundTo(debtToIncomeRatio, 1),
    loanToIncomeRatio: roundTo(loanToIncomeRatio, 2),
    disposableMonthlyIncome: Math.round(disposableMonthlyIncome),
    repaymentCapacityPercent: roundTo(repaymentCapacityPercent, 1),
    factors,
    positiveFactors,
    negativeFactors,
    summaryExplanation,
    fairnessNotice:
      'Fairness safeguard: Gender, religion, caste, race, and other protected attributes are strictly excluded from every scoring calculation.',
    disclaimer:
      'Educational estimate only. This output is generated by a documented scoring model for academic demonstration and is NOT an actual bank approval or credit offer. Real lending decisions require identity verification, document review, and human underwriting.',
  };
}
