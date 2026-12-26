package com.skillswap.repository;

import com.skillswap.entity.Circle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CircleRepository extends JpaRepository<Circle, Long> {

    @Query("""
            SELECT DISTINCT c FROM Circle c
            JOIN FETCH c.createdBy
            JOIN FETCH c.members m
            JOIN FETCH m.user
            JOIN FETCH m.teachesUser
            JOIN FETCH m.teachSkill
            WHERE c.id = :id
            """)
    Optional<Circle> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT c FROM Circle c
            JOIN FETCH c.createdBy
            JOIN FETCH c.members m
            JOIN FETCH m.user
            JOIN FETCH m.teachesUser
            JOIN FETCH m.teachSkill
            WHERE c.id IN (
                SELECT cm.circle.id FROM CircleMember cm WHERE cm.user.id = :userId
            )
            ORDER BY c.createdAt DESC
            """)
    List<Circle> findByMemberUserIdWithDetails(@Param("userId") Long userId);
}
