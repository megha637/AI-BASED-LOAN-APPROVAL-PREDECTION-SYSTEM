package com.loanprediction.controller;

import com.loanprediction.dto.LoanApplicationRequest;
import com.loanprediction.dto.PredictionResponse;
import com.loanprediction.service.LoanApplicationService;
import com.loanprediction.service.LoanPredictionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanPredictionService predictionService;
    private final LoanApplicationService applicationService;

    public LoanController(
            LoanPredictionService predictionService,
            LoanApplicationService applicationService) {
        this.predictionService = predictionService;
        this.applicationService = applicationService;
    }

    @PostMapping("/predict")
    public ResponseEntity<PredictionResponse> predict(@Valid @RequestBody LoanApplicationRequest request) {
        return ResponseEntity.ok(predictionService.evaluate(request));
    }

    @PostMapping("/apply")
    public ResponseEntity<Map<String, Object>> apply(
            Authentication authentication,
            @Valid @RequestBody LoanApplicationRequest request) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(applicationService.submitApplication(userId, request));
    }

    @GetMapping("/history")
    public ResponseEntity<Map<String, List<Map<String, Object>>>> history(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(Map.of("applications", applicationService.getUserHistory(userId)));
    }
}
