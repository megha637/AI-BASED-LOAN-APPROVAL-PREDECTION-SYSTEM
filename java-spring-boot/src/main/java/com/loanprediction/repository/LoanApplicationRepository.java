package com.loanprediction.repository;

import com.loanprediction.model.LoanApplication;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Repository
public class LoanApplicationRepository {

    private final JdbcTemplate jdbcTemplate;

    public LoanApplicationRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(LoanApplication app) {
        String sql = """
            INSERT INTO loan_applications (
                application_code, user_id, applicant_id, loan_amount_requested,
                loan_term_months, property_area, review_status, review_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, app.getApplicationCode());
            ps.setLong(2, app.getUserId());
            ps.setLong(3, app.getApplicantId());
            ps.setBigDecimal(4, app.getLoanAmountRequested());
            ps.setInt(5, app.getLoanTermMonths());
            ps.setString(6, app.getPropertyArea());
            ps.setString(7, app.getReviewStatus());
            ps.setString(8, app.getReviewNotes());
            return ps;
        }, keyHolder);
        return Objects.requireNonNull(keyHolder.getKey()).longValue();
    }

    public List<Map<String, Object>> findHistoryByUserId(Long userId) {
        String sql = """
            SELECT la.id, la.application_code, la.loan_amount_requested, la.loan_term_months,
                   la.property_area, la.review_status, la.review_notes, la.created_at,
                   a.applicant_name, a.employment_type, a.credit_score, a.monthly_income, a.annual_income,
                   pr.raw_score, pr.approval_probability, pr.eligibility_category, pr.risk_level,
                   pr.estimated_monthly_emi, pr.debt_to_income_ratio, pr.loan_to_income_ratio,
                   pr.summary_explanation
            FROM loan_applications la
            JOIN applicants a ON la.applicant_id = a.id
            JOIN prediction_results pr ON pr.loan_application_id = la.id
            WHERE la.user_id = ?
            ORDER BY la.created_at DESC
            """;
        return jdbcTemplate.queryForList(sql, userId);
    }

    public List<Map<String, Object>> findAllDetailed() {
        String sql = """
            SELECT la.id, la.application_code, la.user_id, la.loan_amount_requested, la.loan_term_months,
                   la.property_area, la.review_status, la.review_notes, la.created_at,
                   a.applicant_name, a.age, a.marital_status, a.education, a.employment_type,
                   a.credit_score, a.monthly_income, a.annual_income, a.existing_loan_amount,
                   a.number_of_dependents, a.employment_experience_years, a.existing_monthly_debts,
                   pr.raw_score, pr.approval_probability, pr.eligibility_category, pr.risk_level,
                   pr.estimated_annual_rate, pr.estimated_monthly_emi, pr.debt_to_income_ratio,
                   pr.loan_to_income_ratio, pr.disposable_monthly_income, pr.repayment_capacity_percent,
                   pr.summary_explanation
            FROM loan_applications la
            JOIN applicants a ON la.applicant_id = a.id
            JOIN prediction_results pr ON pr.loan_application_id = la.id
            ORDER BY la.created_at DESC
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public int updateReview(Long id, String status, String notes) {
        String sql = "UPDATE loan_applications SET review_status = ?, review_notes = ? WHERE id = ?";
        return jdbcTemplate.update(sql, status, notes, id);
    }

    public int deleteById(Long id) {
        return jdbcTemplate.update("DELETE FROM loan_applications WHERE id = ?", id);
    }
}
