package com.loanprediction.dto;

import java.math.BigDecimal;
import java.util.List;

public record PredictionResponse(
    int rawScore,
    double approvalProbability,
    String eligibilityCategory,
    String riskLevel,
    double estimatedAnnualRate,
    BigDecimal estimatedMonthlyEmi,
    BigDecimal totalExistingMonthlyObligation,
    double debtToIncomeRatio,
    double loanToIncomeRatio,
    BigDecimal disposableMonthlyIncome,
    double repaymentCapacityPercent,
    List<FactorImpact> factors,
    List<String> positiveFactors,
    List<String> negativeFactors,
    String summaryExplanation,
    String fairnessNotice,
    String disclaimer
) {}
