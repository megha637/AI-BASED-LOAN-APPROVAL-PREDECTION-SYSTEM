package com.loanprediction.repository;

import com.loanprediction.model.Applicant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.Objects;

@Repository
public class ApplicantRepository {

    private final JdbcTemplate jdbcTemplate;

    public ApplicantRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(Applicant applicant) {
        String sql = """
            INSERT INTO applicants (
                user_id, applicant_name, age, gender_demo, marital_status, education,
                employment_type, annual_income, monthly_income, credit_score,
                existing_loan_amount, number_of_dependents, employment_experience_years, existing_monthly_debts
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, applicant.getUserId());
            ps.setString(2, applicant.getApplicantName());
            ps.setInt(3, applicant.getAge());
            ps.setString(4, applicant.getGenderDemo());
            ps.setString(5, applicant.getMaritalStatus());
            ps.setString(6, applicant.getEducation());
            ps.setString(7, applicant.getEmploymentType());
            ps.setBigDecimal(8, applicant.getAnnualIncome());
            ps.setBigDecimal(9, applicant.getMonthlyIncome());
            ps.setInt(10, applicant.getCreditScore());
            ps.setBigDecimal(11, applicant.getExistingLoanAmount());
            ps.setInt(12, applicant.getNumberOfDependents());
            ps.setBigDecimal(13, applicant.getEmploymentExperienceYears());
            ps.setBigDecimal(14, applicant.getExistingMonthlyDebts());
            return ps;
        }, keyHolder);
        return Objects.requireNonNull(keyHolder.getKey()).longValue();
    }
}
