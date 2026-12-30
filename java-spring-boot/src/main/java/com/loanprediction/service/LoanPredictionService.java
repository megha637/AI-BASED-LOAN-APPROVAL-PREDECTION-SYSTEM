package com.loanprediction.service;

import com.loanprediction.dto.FactorImpact;
import com.loanprediction.dto.LoanApplicationRequest;
import com.loanprediction.dto.PredictionResponse;
import com.loanprediction.model.EligibilityCategory;
import com.loanprediction.model.RiskLevel;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

/**
 * Explainable, documented creditworthiness scoring engine implemented in pure Java.
 *
 * Protected characteristics (including gender, religion, caste, race) are strictly
 * excluded from every calculation in this class.
 */
@Service
public class LoanPredictionService {

    public static final double ILLUSTRATIVE_ANNUAL_RATE = 9.25;

    public double calculateMonthlyEmi(double principal, double annualRatePercent, int termMonths) {
        if (principal <= 0 || termMonths <= 0) return 0.0;
        double monthlyRate = annualRatePercent / 12.0 / 100.0;
        if (monthlyRate <= 0) return principal / termMonths;
        double factor = Math.pow(1.0 + monthlyRate, termMonths);
        return (principal * monthlyRate * factor) / (factor - 1.0);
    }

    public PredictionResponse evaluate(LoanApplicationRequest req) {
        // Notice: req.gender() is intentionally NEVER read in this method.
        double monthlyIncome = req.monthlyIncome().doubleValue();
        double annualIncome = req.annualIncome().doubleValue() > 0
            ? req.annualIncome().doubleValue()
            : monthlyIncome * 12.0;
        double loanAmount = req.loanAmountRequested().doubleValue();
        double existingLoan = req.existingLoanAmount().doubleValue();
        double existingMonthlyDebts = req.existingMonthlyDebts().doubleValue();
        double experienceYears = req.employmentExperienceYears().doubleValue();
        int creditScore = req.creditScore();

        double estimatedEmi = calculateMonthlyEmi(loanAmount, ILLUSTRATIVE_ANNUAL_RATE, req.loanTermMonths());
        double inferredExistingMonthly = existingLoan > 0 ? existingLoan * 0.015 : 0.0;
        double totalExistingObligation = existingMonthlyDebts + Math.max(0.0, inferredExistingMonthly - existingMonthlyDebts * 0.5);

        double totalMonthlyDebt = estimatedEmi + totalExistingObligation;
        double dtiRatio = (totalMonthlyDebt / monthlyIncome) * 100.0;
        double ltiRatio = loanAmount / Math.max(1.0, annualIncome);
        double disposableIncome = monthlyIncome - totalMonthlyDebt;
        double repaymentCapacityPct = (disposableIncome / monthlyIncome) * 100.0;

        List<FactorImpact> factors = new ArrayList<>();

        // 1. Credit Score (max 30)
        int creditPts = 3;
        String creditSent = "negative";
        String creditExp = "Credit score below 600 signals elevated historical repayment risk.";
        if (creditScore >= 780) {
            creditPts = 30; creditSent = "positive";
            creditExp = "Excellent credit standing indicates consistent on-time repayment history.";
        } else if (creditScore >= 740) {
            creditPts = 26; creditSent = "positive";
            creditExp = "Strong credit score supports favorable repayment reliability.";
        } else if (creditScore >= 700) {
            creditPts = 21; creditSent = "positive";
            creditExp = "Good credit score meets typical underwriting benchmarks.";
        } else if (creditScore >= 650) {
            creditPts = 15; creditSent = "neutral";
            creditExp = "Fair credit score; strengthening payment history can raise eligibility.";
        } else if (creditScore >= 600) {
            creditPts = 9; creditSent = "negative";
            creditExp = "Sub-prime credit range introduces moderate-to-high default sensitivity.";
        }
        factors.add(new FactorImpact("credit_score", "Credit Score", creditSent, creditPts, 30,
            creditScore + " / 900", creditExp));

        // 2. Debt-to-Income Ratio (max 24)
        int dtiPts = 2;
        String dtiSent = "negative";
        String dtiExp = "Projected monthly obligations consume over 55% of gross monthly income.";
        if (dtiRatio <= 25) {
            dtiPts = 24; dtiSent = "positive";
            dtiExp = "Low debt-to-income ratio leaves substantial breathing room for repayments.";
        } else if (dtiRatio <= 35) {
            dtiPts = 20; dtiSent = "positive";
            dtiExp = "Healthy debt-to-income ratio aligns with prudent lending limits.";
        } else if (dtiRatio <= 45) {
            dtiPts = 14; dtiSent = "neutral";
            dtiExp = "Moderate debt load; reducing existing debts or extending tenure helps.";
        } else if (dtiRatio <= 55) {
            dtiPts = 8; dtiSent = "negative";
            dtiExp = "Elevated debt-to-income ratio tightens household cash flow.";
        }
        factors.add(new FactorImpact("dti_ratio", "Debt-to-Income Ratio", dtiSent, dtiPts, 24,
            round1(dtiRatio) + "%", dtiExp));

        // 3. Loan-to-Income & Repayment Capacity (max 18)
        int capPts = 0;
        if (ltiRatio <= 2.5) capPts += 10;
        else if (ltiRatio <= 4.0) capPts += 8;
        else if (ltiRatio <= 5.5) capPts += 5;
        else if (ltiRatio <= 7.0) capPts += 2;

        if (repaymentCapacityPct >= 50) capPts += 8;
        else if (repaymentCapacityPct >= 35) capPts += 6;
        else if (repaymentCapacityPct >= 20) capPts += 4;
        else if (repaymentCapacityPct >= 10) capPts += 2;

        String capSent = capPts >= 13 ? "positive" : (capPts >= 8 ? "neutral" : "negative");
        String capExp = "positive".equals(capSent)
            ? "Requested principal is well-proportioned to annual income with strong monthly surplus."
            : "neutral".equals(capSent)
                ? "Loan multiple is manageable, though surplus margin after EMI should be monitored."
                : "High loan-to-income multiple puts strain on estimated residual monthly income.";
        factors.add(new FactorImpact("repayment_capacity", "Repayment Capacity & LTI", capSent, capPts, 18,
            round2(ltiRatio) + "x annual income", capExp));

        // 4. Employment Stability (max 14)
        int empBase = switch (req.employmentType()) {
            case "Government" -> 8;
            case "Salaried" -> 7;
            case "Business" -> 6;
            case "Self-Employed" -> 5;
            case "Contract" -> 3;
            default -> 0;
        };
        int expBonus = experienceYears >= 8 ? 6 : experienceYears >= 5 ? 5 : experienceYears >= 3 ? 4 : experienceYears >= 1 ? 2 : 0;
        int empPts = "Unemployed".equals(req.employmentType()) ? 0 : Math.min(14, empBase + expBonus);
        String empSent = empPts >= 10 ? "positive" : (empPts >= 6 ? "neutral" : "negative");
        factors.add(new FactorImpact("employment_stability", "Employment Stability", empSent, empPts, 14,
            req.employmentType() + " · " + experienceYears + " yrs",
            "positive".equals(empSent)
                ? "Stable employment category paired with established tenure strengthens income predictability."
                : "Limited job tenure or variable employment type increases income volatility risk."));

        // 5. Existing Debt Exposure & Area (max 8)
        double existingDebtRatio = existingLoan / Math.max(1.0, annualIncome);
        int debtPts = (existingDebtRatio == 0 && existingMonthlyDebts == 0) ? 5
            : existingDebtRatio <= 0.75 ? 4 : existingDebtRatio <= 1.5 ? 2 : 0;
        debtPts += switch (req.propertyArea()) {
            case "Urban" -> 3;
            case "Semi-Urban" -> 2;
            default -> 1;
        };
        String debtSent = debtPts >= 6 ? "positive" : (debtPts >= 4 ? "neutral" : "negative");
        factors.add(new FactorImpact("debt_collateral", "Existing Obligations & Area", debtSent, debtPts, 8,
            req.propertyArea() + " · " + round2(existingDebtRatio) + "x existing",
            "positive".equals(debtSent)
                ? "Light existing liabilities and strong market area liquidity support the request."
                : "Existing loan obligations reduce incremental borrowing headroom."));

        // 6. Household & Education Load (max 6)
        int profilePts = req.numberOfDependents() == 0 ? 3 : req.numberOfDependents() <= 2 ? 2 : req.numberOfDependents() <= 3 ? 1 : 0;
        profilePts += ("Doctorate".equals(req.education()) || "Postgraduate".equals(req.education())) ? 3
            : "Graduate".equals(req.education()) ? 2 : 1;
        String profSent = profilePts >= 5 ? "positive" : (profilePts >= 3 ? "neutral" : "negative");
        factors.add(new FactorImpact("household_profile", "Household & Education Load", profSent, profilePts, 6,
            req.numberOfDependents() + " dependents · " + req.education(),
            "positive".equals(profSent)
                ? "Lower dependent burden and advanced qualification suggest resilient earning capacity."
                : "Higher household commitments reduce discretionary cash available for emergencies."));

        int rawScore = Math.max(0, Math.min(100, factors.stream().mapToInt(FactorImpact::scoreAwarded).sum()));
        double logistic = 1.0 / (1.0 + Math.exp(-(rawScore - 54.0) / 11.5));
        double probability = round1(5.0 + logistic * 91.5);
        if (creditScore < 500 || disposableIncome < 0) probability = Math.min(probability, 34.5);
        if ("Unemployed".equals(req.employmentType())) probability = Math.min(probability, 28.0);

        EligibilityCategory category = probability >= 72.0 ? EligibilityCategory.HIGH
            : probability >= 45.0 ? EligibilityCategory.MODERATE : EligibilityCategory.LOW;
        RiskLevel risk = probability >= 72.0 ? RiskLevel.LOW
            : probability >= 45.0 ? RiskLevel.MODERATE : RiskLevel.HIGH;

        List<String> positives = factors.stream()
            .filter(f -> "positive".equals(f.sentiment()))
            .map(f -> f.name() + " (" + f.valueLabel() + "): " + f.explanation())
            .toList();

        List<String> negatives = factors.stream()
            .filter(f -> "negative".equals(f.sentiment()))
            .map(f -> f.name() + " (" + f.valueLabel() + "): " + f.explanation())
            .toList();

        String summary = "Based on an explainable weighted score of " + rawScore
            + "/100, this profile falls into " + category.getLabel()
            + " with a projected debt-to-income ratio of " + round1(dtiRatio) + "%.";

        return new PredictionResponse(
            rawScore,
            probability,
            category.getLabel(),
            risk.getLabel(),
            ILLUSTRATIVE_ANNUAL_RATE,
            BigDecimal.valueOf(estimatedEmi).setScale(0, RoundingMode.HALF_UP),
            BigDecimal.valueOf(totalExistingObligation).setScale(0, RoundingMode.HALF_UP),
            round1(dtiRatio),
            round2(ltiRatio),
            BigDecimal.valueOf(disposableIncome).setScale(0, RoundingMode.HALF_UP),
            round1(repaymentCapacityPct),
            factors,
            positives,
            negatives,
            summary,
            "Fairness safeguard: Gender, religion, caste, race, and other protected attributes are strictly excluded from every scoring calculation.",
            "Educational estimate only. Not an actual bank approval. Final lending decisions require document verification and human review."
        );
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
