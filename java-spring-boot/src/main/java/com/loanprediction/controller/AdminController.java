package com.loanprediction.controller;

import com.loanprediction.dto.AdminDashboardResponse;
import com.loanprediction.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> dashboard(
            @RequestParam(required = false, defaultValue = "") String search,
            @RequestParam(required = false, defaultValue = "ALL") String category) {
        return ResponseEntity.ok(adminService.getDashboard(search, category));
    }

    @PatchMapping("/loans/{id}/review")
    public ResponseEntity<Map<String, String>> review(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        adminService.updateReview(id, body.get("reviewStatus"), body.get("reviewNotes"));
        return ResponseEntity.ok(Map.of("status", "updated"));
    }

    @DeleteMapping("/loans/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        adminService.deleteApplication(id);
        return ResponseEntity.ok(Map.of("status", "deleted"));
    }
}
