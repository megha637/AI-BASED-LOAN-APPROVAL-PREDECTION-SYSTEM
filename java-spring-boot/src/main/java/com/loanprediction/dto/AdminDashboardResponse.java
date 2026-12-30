package com.loanprediction.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record AdminDashboardResponse(
    long totalApplications,
    long highEligibilityCount,
    long moderateEligibilityCount,
    long lowEligibilityCount,
    double averageProbability,
    BigDecimal totalRequestedAmount,
    List<Map<String, Object>> applications
) {}
