package com.skillswap.repository;

import com.skillswap.entity.CircleMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CircleMemberRepository extends JpaRepository<CircleMember, Long> {
}
