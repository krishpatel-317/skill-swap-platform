package com.skillswap.repository;

import com.skillswap.entity.Skill;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SkillRepository extends JpaRepository<Skill, Long>, JpaSpecificationExecutor<Skill> {

    boolean existsByOwnerIdAndNameIgnoreCaseAndIntent(
            Long ownerId, String name, Skill.SkillIntent intent);

    @Query("SELECT s FROM Skill s JOIN FETCH s.owner WHERE s.id = :id")
    Optional<Skill> findByIdWithOwner(@Param("id") Long id);

    @Query("SELECT s FROM Skill s JOIN FETCH s.owner WHERE s.owner.id = :ownerId ORDER BY s.createdAt DESC")
    List<Skill> findByOwnerIdWithOwner(@Param("ownerId") Long ownerId);

    @Query("SELECT s FROM Skill s JOIN FETCH s.owner")
    List<Skill> findAllWithOwner();

    @Override
    @EntityGraph(attributePaths = {"owner"})
    Page<Skill> findAll(Specification<Skill> spec, Pageable pageable);

    List<Skill> findByOwnerId(Long ownerId);

    List<Skill> findByLevel(Skill.SkillLevel level);
}
