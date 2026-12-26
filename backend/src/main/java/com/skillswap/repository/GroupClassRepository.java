package com.skillswap.repository;

import com.skillswap.entity.GroupClass;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GroupClassRepository extends JpaRepository<GroupClass, Long> {

    @Query("""
            SELECT g FROM GroupClass g
            JOIN FETCH g.teacher
            JOIN FETCH g.skill
            WHERE g.id = :id
            """)
    Optional<GroupClass> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT g FROM GroupClass g
            JOIN FETCH g.teacher
            JOIN FETCH g.skill
            ORDER BY g.scheduledAt ASC
            """)
    List<GroupClass> findAllWithDetails();
}
