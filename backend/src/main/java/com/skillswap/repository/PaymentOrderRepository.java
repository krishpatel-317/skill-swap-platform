package com.skillswap.repository;

import com.skillswap.entity.PaymentOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentOrderRepository extends JpaRepository<PaymentOrder, Long> {

    @Query("SELECT p FROM PaymentOrder p JOIN FETCH p.user WHERE p.razorpayOrderId = :orderId")
    Optional<PaymentOrder> findByRazorpayOrderIdWithUser(@Param("orderId") String orderId);

    List<PaymentOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
}
