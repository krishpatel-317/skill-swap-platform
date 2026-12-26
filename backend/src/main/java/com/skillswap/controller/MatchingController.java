package com.skillswap.controller;

import com.skillswap.dto.MatchingDTO;
import com.skillswap.service.MatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/matches")
@RequiredArgsConstructor
public class MatchingController {

    private final MatchingService matchingService;

    /**
     * Returns matches for the logged-in user: direct swaps FIRST, then 3-person circles.
     */
    @GetMapping
    public ResponseEntity<MatchingDTO.MatchesResponse> getMyMatches(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(matchingService.findMatchesForUser(userDetails.getUsername()));
    }
}
