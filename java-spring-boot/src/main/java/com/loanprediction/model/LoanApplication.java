package com.loanprediction.model;

import java.math.BigDecimal;
import java.time.Instant;

public class LoanApplication {
    private Long id;
    private String applicationCode;
    private Long userId;
    private Long applicantId;
    private BigDecimal loanAmountRequested;
    private int loanTermMonths;
    private String propertyArea;
    private String reviewStatus;
    private String reviewNotes;
    private Instant createdAt;
    private Instant updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getApplicationCode() { return applicationCode; }
    public void setApplicationCode(String applicationCode) { this.applicationCode = applicationCode; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getApplicantId() { return applicantId; }
    public void setApplicantId(Long applicantId) { this.applicantId = applicantId; }
    public BigDecimal getLoanAmountRequested() { return loanAmountRequested; }
    public void setLoanAmountRequested(BigDecimal loanAmountRequested) { this.loanAmountRequested = loanAmountRequested; }
    public int getLoanTermMonths() { return loanTermMonths; }
    public void setLoanTermMonths(int loanTermMonths) { this.loanTermMonths = loanTermMonths; }
    public String getPropertyArea() { return propertyArea; }
    public void setPropertyArea(String propertyArea) { this.propertyArea = propertyArea; }
    public String getReviewStatus() { return reviewStatus; }
    public void setReviewStatus(String reviewStatus) { this.reviewStatus = reviewStatus; }
    public String getReviewNotes() { return reviewNotes; }
    public void setReviewNotes(String reviewNotes) { this.reviewNotes = reviewNotes; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
