-- ============================================================
-- AI-Based Loan Approval Prediction System
-- MySQL 8.0+ Schema Script: loan_prediction_db
-- ============================================================

CREATE DATABASE IF NOT EXISTS loan_prediction_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE loan_prediction_db;

-- 1. Users table (stores securely hashed BCrypt passwords & roles)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. Applicants table (stores personal & financial profile per application)
CREATE TABLE IF NOT EXISTS applicants (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    applicant_name VARCHAR(120) NOT NULL,
    age INT NOT NULL,
    gender_demo VARCHAR(32) DEFAULT 'Prefer not to say',
    marital_status VARCHAR(32) NOT NULL,
    education VARCHAR(48) NOT NULL,
    employment_type VARCHAR(48) NOT NULL,
    annual_income DECIMAL(15, 2) NOT NULL,
    monthly_income DECIMAL(15, 2) NOT NULL,
    credit_score INT NOT NULL,
    existing_loan_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    number_of_dependents INT NOT NULL DEFAULT 0,
    employment_experience_years DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    existing_monthly_debts DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_applicants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_age CHECK (age BETWEEN 18 AND 75),
    CONSTRAINT chk_credit_score CHECK (credit_score BETWEEN 300 AND 900)
) ENGINE=InnoDB;

-- 3. Loan Applications table
CREATE TABLE IF NOT EXISTS loan_applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_code VARCHAR(32) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    applicant_id BIGINT NOT NULL,
    loan_amount_requested DECIMAL(15, 2) NOT NULL,
    loan_term_months INT NOT NULL,
    property_area VARCHAR(32) NOT NULL,
    review_status ENUM('Pending Human Review', 'Verified', 'Needs Additional Docs') NOT NULL DEFAULT 'Pending Human Review',
    review_notes VARCHAR(500) DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_loans_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_loans_applicant FOREIGN KEY (applicant_id) REFERENCES applicants(id) ON DELETE CASCADE,
    INDEX idx_loans_created_at (created_at DESC),
    INDEX idx_loans_status (review_status)
) ENGINE=InnoDB;

-- 4. Prediction Results table (explainable output stored for audit & history)
CREATE TABLE IF NOT EXISTS prediction_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_application_id BIGINT NOT NULL UNIQUE,
    raw_score INT NOT NULL,
    approval_probability DECIMAL(5, 2) NOT NULL,
    eligibility_category VARCHAR(64) NOT NULL,
    risk_level VARCHAR(32) NOT NULL,
    estimated_annual_rate DECIMAL(5, 2) NOT NULL,
    estimated_monthly_emi DECIMAL(15, 2) NOT NULL,
    debt_to_income_ratio DECIMAL(6, 2) NOT NULL,
    loan_to_income_ratio DECIMAL(6, 2) NOT NULL,
    disposable_monthly_income DECIMAL(15, 2) NOT NULL,
    repayment_capacity_percent DECIMAL(6, 2) NOT NULL,
    summary_explanation TEXT NOT NULL,
    positive_factors_json TEXT,
    negative_factors_json TEXT,
    model_version VARCHAR(64) NOT NULL DEFAULT 'Explainable-Scorecard-Java-1.0',
    predicted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prediction_loan FOREIGN KEY (loan_application_id) REFERENCES loan_applications(id) ON DELETE CASCADE,
    INDEX idx_prediction_category (eligibility_category)
) ENGINE=InnoDB;
