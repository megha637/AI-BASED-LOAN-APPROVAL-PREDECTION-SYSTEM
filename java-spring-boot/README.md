# AI-Based Loan Approval Prediction System (Java Spring Boot + MySQL)

Complete Java Spring Boot 3.3, Spring MVC, REST API, Spring Security (BCrypt + JWT), JDBC (`JdbcTemplate`), and MySQL 8.0 academic mini-project.

## 1. Prerequisites
- **JDK 17+** (check with `java -version`)
- **Maven 3.8+** (or use VS Code / IntelliJ bundled Maven)
- **MySQL Server 8.0+** (or XAMPP / MySQL Workbench)
- **IntelliJ IDEA** or **Visual Studio Code** with *Extension Pack for Java* and *Spring Boot Extension Pack*

## 2. Configure MySQL Database
1. Open MySQL Workbench (or terminal `mysql -u root -p`).
2. Execute the schema script:
   ```sql
   SOURCE database/loan_prediction_db.sql;
   ```
   This creates `loan_prediction_db` with four normalized tables:
   - `users` (BCrypt hashed passwords, `USER` / `ADMIN` roles)
   - `applicants` (personal & financial profile)
   - `loan_applications` (requested amount, term, area, review status)
   - `prediction_results` (explainable score, probability, category, risk level, financial ratios)
3. Optionally review `database/sample_data.sql` after registering your first user account.

## 3. Set Environment Variables
Never commit passwords or JWT secrets to source control. Export these in your terminal or IDE Run Configuration:

**Linux / macOS:**
```bash
export DB_URL="jdbc:mysql://localhost:3306/loan_prediction_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"
export JWT_SECRET="replace-with-a-random-32-character-minimum-secret"
```

**Windows PowerShell:**
```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/loan_prediction_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="replace-with-a-random-32-character-minimum-secret"
```

## 4. Run in IntelliJ IDEA
1. **File -> Open** and select this `java-spring-boot` folder (`pom.xml`).
2. Allow Maven to download dependencies.
3. Open **Run -> Edit Configurations -> LoanPredictionApplication**.
4. Add `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` in **Environment variables**.
5. Click **Run** and open `http://localhost:8080`.

## 5. Run in Visual Studio Code
1. Open this `java-spring-boot` folder in VS Code.
2. Open the integrated terminal and set environment variables (Step 3).
3. Run:
   ```bash
   mvn spring-boot:run
   ```
4. Open `http://localhost:8080` in your browser.

## 6. REST API Endpoints
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register new applicant (`USER` role, BCrypt hash) |
| POST | `/api/auth/login` | Public | Authenticate user and receive JWT Bearer token |
| POST | `/api/loans/predict` | Public | Run explainable eligibility prediction |
| POST | `/api/loans/apply` | Authenticated | Persist applicant, loan & prediction in MySQL |
| GET | `/api/loans/history` | Authenticated | Retrieve authenticated user's history |
| GET | `/api/admin/dashboard` | `ADMIN` Role | Aggregate KPIs, search & filter applications |
| PATCH | `/api/admin/loans/{id}/review` | `ADMIN` Role | Update manual human review status & notes |
| DELETE | `/api/admin/loans/{id}` | `ADMIN` Role | Remove an application record |

## 7. Explainable Scoring Model (Viva Summary)
Implemented inside `LoanPredictionService.java` (100-point weighted scorecard mapped via a logistic sigmoid curve):
- **Credit Score (30 pts)**
- **Debt-to-Income Ratio (24 pts)**
- **Loan-to-Income & Repayment Capacity (18 pts)**
- **Employment Stability & Experience (14 pts)**
- **Existing Obligations & Property Area (8 pts)**
- **Household Dependents & Education (6 pts)**

**Fairness Guarantee:** Protected traits (`gender`, religion, caste, race) are strictly excluded from scoring.
**Disclaimer:** Output is an educational estimate for academic demonstration, not an actual bank approval.

## 8. Test Scenarios
1. **High Estimated Eligibility:** Monthly Income `150000`, Credit Score `790`, Loan `2000000`, Term `180`, Existing Debts `5000`, Salaried `7 yrs`, Urban -> Score ~86–94, Low Risk.
2. **Moderate Estimated Eligibility:** Monthly Income `90000`, Credit Score `685`, Loan `2200000`, Term `144`, Existing Debts `15000`, Business `4 yrs`, Urban -> Moderate Risk.
3. **Low Estimated Eligibility:** Monthly Income `40000`, Credit Score `575`, Loan `1500000`, Term `84`, Existing Debts `12000`, Contract `1 yr`, Rural -> High Risk.
