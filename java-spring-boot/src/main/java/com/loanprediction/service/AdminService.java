package com.loanprediction.service;

import com.loanprediction.dto.AdminDashboardResponse;
import com.loanprediction.exception.ResourceNotFoundException;
import com.loanprediction.model.EligibilityCategory;
import com.loanprediction.repository.LoanApplicationRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final LoanApplicationRepository repository;

    public AdminService(LoanApplicationRepository repository) {
        this.repository = repository;
    }

    public AdminDashboardResponse getDashboard(String search, String category) {
        List<Map<String, Object>> all = repository.findAllDetailed();

        long high = all.stream()
            .filter(r -> EligibilityCategory.HIGH.getLabel().equals(r.get("eligibility_category")))
            .count();
        long moderate = all.stream()
            .filter(r -> EligibilityCategory.MODERATE.getLabel().equals(r.get("eligibility_category")))
            .count();
        long low = all.stream()
            .filter(r -> EligibilityCategory.LOW.getLabel().equals(r.get("eligibility_category")))
            .count();

        double avgProb = all.isEmpty() ? 0.0 : all.stream()
            .mapToDouble(r -> ((Number) r.get("approval_probability")).doubleValue())
            .average()
            .orElse(0.0);

        BigDecimal totalRequested = all.stream()
            .map(r -> (BigDecimal) r.get("loan_amount_requested"))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        String q = search == null ? "" : search.trim().toLowerCase();
        List<Map<String, Object>> filtered = all.stream().filter(r -> {
            if (category != null && !"ALL".equalsIgnoreCase(category)
                && !category.equals(r.get("eligibility_category"))) {
                return false;
            }
            if (!q.isEmpty()) {
                String hay = (r.get("application_code") + " " + r.get("applicant_name") + " "
                    + r.get("employment_type") + " " + r.get("property_area")).toLowerCase();
                return hay.contains(q);
            }
            return true;
        }).toList();

        return new AdminDashboardResponse(
            all.size(), high, moderate, low, Math.round(avgProb * 10.0) / 10.0, totalRequested, filtered
        );
    }

    public void updateReview(Long id, String status, String notes) {
        int updated = repository.updateReview(id, status, notes == null ? "" : notes);
        if (updated == 0) {
            throw new ResourceNotFoundException("Loan application not found.");
        }
    }

    public void deleteApplication(Long id) {
        int deleted = repository.deleteById(id);
        if (deleted == 0) {
            throw new ResourceNotFoundException("Loan application not found.");
        }
    }
}
