package com.loanprediction.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.loanprediction.dto.LoanApplicationRequest;
import com.loanprediction.dto.PredictionResponse;
import com.loanprediction.model.Applicant;
import com.loanprediction.model.LoanApplication;
import com.loanprediction.model.PredictionResult;
import com.loanprediction.repository.ApplicantRepository;
import com.loanprediction.repository.LoanApplicationRepository;
import com.loanprediction.repository.PredictionResultRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Year;
import java.util.List;
import java.util.Map;

@Service
public class LoanApplicationService {

    private final ApplicantRepository applicantRepository;
    private final LoanApplicationRepository loanApplicationRepository;
    private final PredictionResultRepository predictionResultRepository;
    private final LoanPredictionService predictionService;
    private final ObjectMapper objectMapper;

    public LoanApplicationService(
            ApplicantRepository applicantRepository,
            LoanApplicationRepository loanApplicationRepository,
            PredictionResultRepository predictionResultRepository,
            LoanPredictionService predictionService,
            ObjectMapper objectMapper) {
        this.applicantRepository = applicantRepository;
        this.loanApplicationRepository = loanApplicationRepository;
        this.predictionResultRepository = predictionResultRepository;
        this.predictionService = predictionService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Map<String, Object> submitApplication(Long userId, LoanApplicationRequest req) {
        Applicant applicant = new Applicant();
        applicant.setUserId(userId);
        applicant.setApplicantName(req.applicantName().trim());
        applicant.setAge(req.age());
        applicant.setGenderDemo(req.gender() == null ? "Prefer not to say" : req.gender());
        applicant.setMaritalStatus(req.maritalStatus());
        applicant.setEducation(req.education());
        applicant.setEmploymentType(req.employmentType());
        applicant.setAnnualIncome(req.annualIncome());
        applicant.setMonthlyIncome(req.monthlyIncome());
        applicant.setCreditScore(req.creditScore());
        applicant.setExistingLoanAmount(req.existingLoanAmount());
        applicant.setNumberOfDependents(req.numberOfDependents());
        applicant.setEmploymentExperienceYears(req.employmentExperienceYears());
        applicant.setExistingMonthlyDebts(req.existingMonthlyDebts());

        Long applicantId = applicantRepository.save(applicant);
        PredictionResponse prediction = predictionService.evaluate(req);

        LoanApplication loan = new LoanApplication();
        String code = "APP-" + Year.now().getValue() + "-" + String.format("%04d", 1000 + applicantId);
        loan.setApplicationCode(code);
        loan.setUserId(userId);
        loan.setApplicantId(applicantId);
        loan.setLoanAmountRequested(req.loanAmountRequested());
        loan.setLoanTermMonths(req.loanTermMonths());
        loan.setPropertyArea(req.propertyArea());
        loan.setReviewStatus("Pending Human Review");
        loan.setReviewNotes("");

        Long loanId = loanApplicationRepository.save(loan);

        PredictionResult pr = new PredictionResult();
        pr.setLoanApplicationId(loanId);
        pr.setRawScore(prediction.rawScore());
        pr.setApprovalProbability(BigDecimal.valueOf(prediction.approvalProbability()));
        pr.setEligibilityCategory(prediction.eligibilityCategory());
        pr.setRiskLevel(prediction.riskLevel());
        pr.setEstimatedAnnualRate(BigDecimal.valueOf(prediction.estimatedAnnualRate()));
        pr.setEstimatedMonthlyEmi(prediction.estimatedMonthlyEmi());
        pr.setDebtToIncomeRatio(BigDecimal.valueOf(prediction.debtToIncomeRatio()));
        pr.setLoanToIncomeRatio(BigDecimal.valueOf(prediction.loanToIncomeRatio()));
        pr.setDisposableMonthlyIncome(prediction.disposableMonthlyIncome());
        pr.setRepaymentCapacityPercent(BigDecimal.valueOf(prediction.repaymentCapacityPercent()));
        pr.setSummaryExplanation(prediction.summaryExplanation());
        pr.setPositiveFactorsJson(toJson(prediction.positiveFactors()));
        pr.setNegativeFactorsJson(toJson(prediction.negativeFactors()));
        predictionResultRepository.save(pr);

        return Map.of(
            "id", loanId,
            "applicationCode", code,
            "applicantName", req.applicantName().trim(),
            "prediction", prediction
        );
    }

    public List<Map<String, Object>> getUserHistory(Long userId) {
        return loanApplicationRepository.findHistoryByUserId(userId);
    }

    private String toJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (JsonProcessingException e) {
            return "[]";
        }
    }
}
