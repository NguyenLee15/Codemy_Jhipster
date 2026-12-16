package com.codemy.course.module.review.repository;

import com.codemy.course.module.review.domain.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findOneByUserIdAndCourseId(Long userId, Long courseId);

    Page<Review> findAllByCourseIdOrderByCreatedDateDesc(Long courseId, Pageable pageable);

    @Query("SELECT COALESCE(AVG(r.rating), 0), COUNT(r) FROM Review r WHERE r.courseId = :courseId")
    List<Object[]> computeStatsByCourseId(@Param("courseId") Long courseId);

    @Modifying
    @Query(
        value = "UPDATE reviews SET rating = :rating, comment = :comment, deleted_at = NULL, version = version + 1 "
            + "WHERE user_id = :userId AND course_id = :courseId AND deleted_at IS NOT NULL",
        nativeQuery = true
    )
    int restoreSoftDeleted(
        @Param("userId") Long userId,
        @Param("courseId") Long courseId,
        @Param("rating") Integer rating,
        @Param("comment") String comment
    );
}
