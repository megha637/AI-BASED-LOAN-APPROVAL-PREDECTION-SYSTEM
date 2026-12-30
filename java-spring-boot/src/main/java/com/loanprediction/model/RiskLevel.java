package com.loanprediction.model;

public enum RiskLevel {
    LOW("Low Risk"),
    MODERATE("Moderate Risk"),
    HIGH("High Risk");

    private final String label;

    RiskLevel(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
