-- ============================================================
-- Sample Academic Demonstration Data for loan_prediction_db
-- Run AFTER loan_prediction_db.sql
--
-- Note: Do NOT commit real personal passwords. After running the app,
-- register a user via POST /api/auth/register or generate a BCrypt hash
-- using Spring's BCryptPasswordEncoder before inserting admin credentials.
-- ============================================================

USE loan_prediction_db;

-- Example placeholder user insertion (replace <BCRYPT_HASH> with output of BCryptPasswordEncoder.encode(...))
-- INSERT INTO users (full_name, email, password_hash, role) VALUES
--   ('Project Evaluator Admin', 'admin@example.edu', '<BCRYPT_HASH>', 'ADMIN'),
--   ('Demo Student Applicant', 'student@example.edu', '<BCRYPT_HASH>', 'USER');

-- Sample applicants (assumes user id 1 exists)
-- Uncomment after registering your first user account or setting user_id accordingly:
/*
INSERT INTO applicants (
  user_id, applicant_name, age, gender_demo, marital_status, education,
  employment_type, annual_income, monthly_income, credit_score,
  existing_loan_amount, number_of_dependents, employment_experience_years, existing_monthly_debts
) VALUES
  (1, 'Aarav Kulkarni', 31, 'Prefer not to say', 'Married', 'Postgraduate', 'Salaried', 1850000.00, 154000.00, 792, 250000.00, 1, 7.5, 9000.00),
  (1, 'Rohan Deshmukh', 35, 'Prefer not to say', 'Married', 'Graduate', 'Business', 1100000.00, 91600.00, 682, 650000.00, 2, 4.5, 15000.00),
  (1, 'Vikram Menon', 26, 'Prefer not to say', 'Single', 'High School', 'Contract', 460000.00, 38300.00, 575, 420000.00, 2, 1.5, 12000.00);

INSERT INTO loan_applications (application_code, user_id, applicant_id, loan_amount_requested, loan_term_months, property_area)
VALUES
  ('APP-2026-1001', 1, 1, 2400000.00, 180, 'Urban'),
  ('APP-2026-1002', 1, 2, 2200000.00, 144, 'Urban'),
  ('APP-2026-1003', 1, 3, 1400000.00, 84, 'Rural');
*/
