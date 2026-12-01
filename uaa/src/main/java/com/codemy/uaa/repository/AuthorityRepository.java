package com.codemy.uaa.repository;

import com.codemy.uaa.domain.Authority;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository cho thực thể {@link Authority}.
 */
public interface AuthorityRepository extends JpaRepository<Authority, String> {
}
