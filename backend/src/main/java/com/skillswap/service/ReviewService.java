package com.skillswap.service;

import com.skillswap.entity.LearningSession;
import com.skillswap.entity.Review;
import com.skillswap.entity.SwapRequest;
import com.skillswap.entity.User;
import com.skillswap.repository.LearningSessionRepository;
import com.skillswap.repository.ReviewRepository;
import com.skillswap.repository.SwapRequestRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final SwapRequestRepository swapRequestRepository;
    private final LearningSessionRepository sessionRepository;
    private final UserRepository userRepository;

    /**
     * Reviews for COMPLETED sessions — BOTH participants can review once each.
     */
    @Transactional
    public Review createSessionReview(Long sessionId,
                                      String reviewerUsername,
                                      Integer rating,
                                      String comment) {
        LearningSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found with ID: " + sessionId));

        if (session.getStatus() != LearningSession.SessionStatus.COMPLETED) {
            throw new IllegalStateException("Can only review COMPLETED sessions");
        }

        User reviewer = userRepository.findByUsername(reviewerUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + reviewerUsername));

        boolean isTeacher = session.getTeacher().getId().equals(reviewer.getId());
        boolean isLearner = session.getLearner().getId().equals(reviewer.getId());
        if (!isTeacher && !isLearner) {
            throw new AccessDeniedException("Only participants of the session can leave a review");
        }

        if (reviewRepository.existsBySessionIdAndReviewerId(sessionId, reviewer.getId())) {
            throw new IllegalStateException("You have already reviewed this session");
        }

        User reviewee = isTeacher ? session.getLearner() : session.getTeacher();

        Review saved = reviewRepository.save(Review.builder()
                .session(session)
                .reviewer(reviewer)
                .reviewee(reviewee)
                .rating(rating)
                .comment(comment)
                .build());

        recalculateUserRating(reviewee);
        return reviewRepository.findByIdWithDetails(saved.getId()).orElseThrow();
    }

    /**
     * Legacy swap-request review — BOTH participants can review once each.
     */
    @Transactional
    public Review createReview(Long swapRequestId,
                               String reviewerUsername,
                               Integer rating,
                               String comment) {

        SwapRequest swapRequest = swapRequestRepository.findByIdWithDetails(swapRequestId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Swap request not found with ID: " + swapRequestId));

        if (swapRequest.getStatus() != SwapRequest.SwapStatus.ACCEPTED) {
            throw new IllegalStateException("Can only review ACCEPTED swap requests");
        }

        User reviewer = userRepository.findByUsername(reviewerUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + reviewerUsername));

        boolean isSender = swapRequest.getSender().getId().equals(reviewer.getId());
        boolean isReceiver = swapRequest.getReceiver().getId().equals(reviewer.getId());

        if (!isSender && !isReceiver) {
            throw new AccessDeniedException("Only participants of the swap can leave a review");
        }

        if (reviewRepository.existsBySwapRequestIdAndReviewerId(swapRequestId, reviewer.getId())) {
            throw new IllegalStateException("You have already reviewed this swap request");
        }

        User reviewee = isSender ? swapRequest.getReceiver() : swapRequest.getSender();

        Review saved = reviewRepository.save(Review.builder()
                .swapRequest(swapRequest)
                .reviewer(reviewer)
                .reviewee(reviewee)
                .rating(rating)
                .comment(comment)
                .build());

        recalculateUserRating(reviewee);
        return reviewRepository.findByIdWithDetails(saved.getId()).orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<Review> getReviewsForUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new IllegalArgumentException("User not found with ID: " + userId);
        }
        return reviewRepository.findByRevieweeIdWithDetails(userId);
    }

    @Transactional
    public Review updateReview(Long id, Integer rating, String comment, String requesterUsername) {
        Review review = reviewRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new IllegalArgumentException("Review not found with ID: " + id));

        if (!review.getReviewer().getUsername().equals(requesterUsername)) {
            throw new AccessDeniedException("You can only update your own reviews");
        }

        review.setRating(rating);
        review.setComment(comment);
        Review saved = reviewRepository.save(review);

        recalculateUserRating(review.getReviewee());
        return saved;
    }

    @Transactional
    public void deleteReview(Long id, String requesterUsername) {
        User requester = userRepository.findByUsername(requesterUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + requesterUsername));

        if (requester.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException("Only admin can delete reviews");
        }

        Review review = reviewRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new IllegalArgumentException("Review not found with ID: " + id));

        User reviewee = review.getReviewee();
        reviewRepository.delete(review);
        reviewRepository.flush();
        recalculateUserRating(reviewee);
    }

    /**
     * Recalculates avgRating & reviewCount from the database so it never drifts.
     */
    private void recalculateUserRating(User reviewee) {
        Double avg = reviewRepository.calculateAverageRating(reviewee.getId());
        long count = reviewRepository.countByRevieweeId(reviewee.getId());
        BigDecimal rounded = avg == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP);
        reviewee.setAvgRating(rounded);
        reviewee.setReviewCount((int) count);
        userRepository.save(reviewee);
    }
}
