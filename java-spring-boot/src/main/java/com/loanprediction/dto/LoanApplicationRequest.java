package com.loanprediction.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record LoanApplicationRequest(
    @NotBlank(message = "Applicant name is required")
    @Size(min = 2, max = 120)
    String applicantName,

    @Min(value = 18, message = "Age must be at least 18")
    @Max(value = 75, message = "Age must be 75 or lower")
    int age,

    // Demonstration only; never used in scoring
    String gender,

    @NotBlank(message = "Marital status is required")
    String maritalStatus,

    @NotBlank(message = "Education level is required")
    String education,

    @NotBlank(message = "Employment type is required")
    String employmentType,

    @NotNull @DecimalMin(value = "0.0")
    BigDecimal annualIncome,

    @NotNull @DecimalMin(value = "1.0", message = "Monthly income must be positive")
    BigDecimal monthlyIncome,

    @Min(value = 300, message = "Credit score must be between 300 and 900")
    @Max(value = 900, message = "Credit score must be between 300 and 900")
    int creditScore,

    @NotNull @DecimalMin(value = "0.0")
    BigDecimal existingLoanAmount,

    @Min(0) @Max(15)
    int numberOfDependents,

    @NotNull @DecimalMin(value = "10000.0", message = "Loan amount must be at least 10,000")
    BigDecimal loanAmountRequested,

    @Min(value = 6, message = "Loan term must be at least 6 months")
    @Max(value = 420, message = "Loan term must not exceed 420 months")
    int loanTermMonths,

    @NotBlank(message = "Property area is required")
    String propertyArea,

    @NotNull @DecimalMin(value = "0.0") @DecimalMax(value = "55.0")
    BigDecimal employmentExperienceYears,

    @NotNull @DecimalMin(value = "0.0")
    BigDecimal existingMonthlyDebts
) {}
