package com.loanprediction.model;

import java.math.BigDecimal;
import java.time.Instant;

public class PredictionResult {
    private Long id;
    private Long loanApplicationId;
    private int rawScore;
    private BigDecimal approvalProbability;
    private String eligibilityCategory;
    private String riskLevel;
    private BigDecimal estimatedAnnualRate;
    private BigDecimal estimatedMonthlyEmi;
    private BigDecimal debtToIncomeRatio;
    private BigDecimal loanToIncomeRatio;
    private BigDecimal disposableMonthlyIncome;
    private BigDecimal repaymentCapacityPercent;
    private String summaryExplanation;
    private String positiveFactorsJson;
    private String negativeFactorsJson;
    private Instant predictedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getLoanApplicationId() { return loanApplicationId; }
    public void setLoanApplicationId(Long loanApplicationId) { this.loanApplicationId = loanApplicationId; }
    public int getRawScore() { return rawScore; }
    public void setRawScore(int rawScore) { this.rawScore = rawScore; }
    public BigDecimal getApprovalProbability() { return approvalProbability; }
    public void setApprovalProbability(BigDecimal approvalProbability) { this.approvalProbability = approvalProbability; }
    public String getEligibilityCategory() { return eligibilityCategory; }
    public void setEligibilityCategory(String eligibilityCategory) { this.eligibilityCategory = eligibilityCategory; }
    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
    public BigDecimal getEstimatedAnnualRate() { return estimatedAnnualRate; }
    public void setEstimatedAnnualRate(BigDecimal estimatedAnnualRate) { this.estimatedAnnualRate = estimatedAnnualRate; }
    public BigDecimal getEstimatedMonthlyEmi() { return estimatedMonthlyEmi; }
    public void setEstimatedMonthlyEmi(BigDecimal estimatedMonthlyEmi) { this.estimatedMonthlyEmi = estimatedMonthlyEmi; }
    public BigDecimal getDebtToIncomeRatio() { return debtToIncomeRatio; }
    public void setDebtToIncomeRatio(BigDecimal debtToIncomeRatio) { this.debtToIncomeRatio = debtToIncomeRatio; }
    public BigDecimal getLoanToIncomeRatio() { return loanToIncomeRatio; }
    public void setLoanToIncomeRatio(BigDecimal loanToIncomeRatio) { this.loanToIncomeRatio = loanToIncomeRatio; }
    public BigDecimal getDisposableMonthlyIncome() { return disposableMonthlyIncome; }
    public void setDisposableMonthlyIncome(BigDecimal disposableMonthlyIncome) { this.disposableMonthlyIncome = disposableMonthlyIncome; }
    public BigDecimal getRepaymentCapacityPercent() { return repaymentCapacityPercent; }
    public void setRepaymentCapacityPercent(BigDecimal repaymentCapacityPercent) { this.repaymentCapacityPercent = repaymentCapacityPercent; }
    public String getSummaryExplanation() { return summaryExplanation; }
    public void setSummaryExplanation(String summaryExplanation) { this.summaryExplanation = summaryExplanation; }
    public String getPositiveFactorsJson() { return positiveFactorsJson; }
    public void setPositiveFactorsJson(String positiveFactorsJson) { this.positiveFactorsJson = positiveFactorsJson; }
    public String getNegativeFactorsJson() { return negativeFactorsJson; }
    public void setNegativeFactorsJson(String negativeFactorsJson) { this.negativeFactorsJson = negativeFactorsJson; }
    public Instant getPredictedAt() { return predictedAt; }
    public void setPredictedAt(Instant predictedAt) { this.predictedAt = predictedAt; }
}
