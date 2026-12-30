package com.loanprediction.model;

public enum EligibilityCategory {
    HIGH("High Estimated Eligibility"),
    MODERATE("Moderate Estimated Eligibility"),
    LOW("Low Estimated Eligibility");

    private final String label;

    EligibilityCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
