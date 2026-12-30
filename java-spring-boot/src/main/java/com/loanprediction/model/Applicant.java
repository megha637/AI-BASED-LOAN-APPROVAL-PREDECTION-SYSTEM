package com.loanprediction.model;

import java.math.BigDecimal;
import java.time.Instant;

public class Applicant {
    private Long id;
    private Long userId;
    private String applicantName;
    private int age;
    // Stored purely for demonstration; excluded from prediction calculations
    private String genderDemo;
    private String maritalStatus;
    private String education;
    private String employmentType;
    private BigDecimal annualIncome;
    private BigDecimal monthlyIncome;
    private int creditScore;
    private BigDecimal existingLoanAmount;
    private int numberOfDependents;
    private BigDecimal employmentExperienceYears;
    private BigDecimal existingMonthlyDebts;
    private Instant createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getApplicantName() { return applicantName; }
    public void setApplicantName(String applicantName) { this.applicantName = applicantName; }
    public int getAge() { return age; }
    public void setAge(int age) { this.age = age; }
    public String getGenderDemo() { return genderDemo; }
    public void setGenderDemo(String genderDemo) { this.genderDemo = genderDemo; }
    public String getMaritalStatus() { return maritalStatus; }
    public void setMaritalStatus(String maritalStatus) { this.maritalStatus = maritalStatus; }
    public String getEducation() { return education; }
    public void setEducation(String education) { this.education = education; }
    public String getEmploymentType() { return employmentType; }
    public void setEmploymentType(String employmentType) { this.employmentType = employmentType; }
    public BigDecimal getAnnualIncome() { return annualIncome; }
    public void setAnnualIncome(BigDecimal annualIncome) { this.annualIncome = annualIncome; }
    public BigDecimal getMonthlyIncome() { return monthlyIncome; }
    public void setMonthlyIncome(BigDecimal monthlyIncome) { this.monthlyIncome = monthlyIncome; }
    public int getCreditScore() { return creditScore; }
    public void setCreditScore(int creditScore) { this.creditScore = creditScore; }
    public BigDecimal getExistingLoanAmount() { return existingLoanAmount; }
    public void setExistingLoanAmount(BigDecimal existingLoanAmount) { this.existingLoanAmount = existingLoanAmount; }
    public int getNumberOfDependents() { return numberOfDependents; }
    public void setNumberOfDependents(int numberOfDependents) { this.numberOfDependents = numberOfDependents; }
    public BigDecimal getEmploymentExperienceYears() { return employmentExperienceYears; }
    public void setEmploymentExperienceYears(BigDecimal employmentExperienceYears) { this.employmentExperienceYears = employmentExperienceYears; }
    public BigDecimal getExistingMonthlyDebts() { return existingMonthlyDebts; }
    public void setExistingMonthlyDebts(BigDecimal existingMonthlyDebts) { this.existingMonthlyDebts = existingMonthlyDebts; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
