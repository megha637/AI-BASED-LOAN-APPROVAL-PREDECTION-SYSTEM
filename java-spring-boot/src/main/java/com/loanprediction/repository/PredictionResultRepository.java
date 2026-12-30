package com.loanprediction.repository;

import com.loanprediction.model.PredictionResult;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PredictionResultRepository {

    private final JdbcTemplate jdbcTemplate;

    public PredictionResultRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void save(PredictionResult result) {
        String sql = """
            INSERT INTO prediction_results (
                loan_application_id, raw_score, approval_probability, eligibility_category,
                risk_level, estimated_annual_rate, estimated_monthly_emi, debt_to_income_ratio,
                loan_to_income_ratio, disposable_monthly_income, repayment_capacity_percent,
                summary_explanation, positive_factors_json, negative_factors_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;
        jdbcTemplate.update(
            sql,
            result.getLoanApplicationId(),
            result.getRawScore(),
            result.getApprovalProbability(),
            result.getEligibilityCategory(),
            result.getRiskLevel(),
            result.getEstimatedAnnualRate(),
            result.getEstimatedMonthlyEmi(),
            result.getDebtToIncomeRatio(),
            result.getLoanToIncomeRatio(),
            result.getDisposableMonthlyIncome(),
            result.getRepaymentCapacityPercent(),
            result.getSummaryExplanation(),
            result.getPositiveFactorsJson(),
            result.getNegativeFactorsJson()
        );
    }
}
