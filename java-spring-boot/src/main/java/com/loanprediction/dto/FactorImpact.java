package com.loanprediction.dto;

public record FactorImpact(
    String id,
    String name,
    String sentiment,
    int scoreAwarded,
    int maxScore,
    String valueLabel,
    String explanation
) {}
