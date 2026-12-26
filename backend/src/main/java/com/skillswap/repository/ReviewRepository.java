package com.skillswap.repository;

import com.skillswap.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.reviewer
            JOIN FETCH r.reviewee
            LEFT JOIN FETCH r.swapRequest
            LEFT JOIN FETCH r.session
            WHERE r.id = :id
            """)
    Optional<Review> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.reviewer
            JOIN FETCH r.reviewee
            LEFT JOIN FETCH r.swapRequest
            LEFT JOIN FETCH r.session
            WHERE r.reviewee.id = :revieweeId
            ORDER BY r.createdAt DESC
            """)
    List<Review> findByRevieweeIdWithDetails(@Param("revieweeId") Long revieweeId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.reviewee.id = :revieweeId")
    Double calculateAverageRating(@Param("revieweeId") Long revieweeId);

    long countByRevieweeId(Long revieweeId);

    List<Review> findByRevieweeId(Long revieweeId);

    List<Review> findByReviewerId(Long reviewerId);

    List<Review> findBySwapRequestId(Long swapRequestId);

    List<Review> findBySessionId(Long sessionId);

    Optional<Review> findBySwapRequestIdAndReviewerId(Long swapRequestId, Long reviewerId);

    boolean existsBySwapRequestIdAndReviewerId(Long swapRequestId, Long reviewerId);

    boolean existsBySessionIdAndReviewerId(Long sessionId, Long reviewerId);
}
