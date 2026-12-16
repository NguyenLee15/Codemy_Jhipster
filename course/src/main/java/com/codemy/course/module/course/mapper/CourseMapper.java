package com.codemy.course.module.course.mapper;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.service.dto.CourseDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CourseMapper {

    @Mapping(source = "category.id", target = "categoryId")
    @Mapping(source = "category.name", target = "categoryName")
    @Mapping(target = "discountPercent", ignore = true)
    @Mapping(target = "salePrice", ignore = true)
    @Mapping(target = "studentCount", ignore = true)
    CourseDTO toDto(Course entity);

    @Mapping(target = "category", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "totalDurationSeconds", ignore = true)
    @Mapping(target = "averageRating", ignore = true)
    @Mapping(target = "totalReviews", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdDate", ignore = true)
    @Mapping(target = "lastModifiedBy", ignore = true)
    @Mapping(target = "lastModifiedDate", ignore = true)
    Course toEntity(CourseDTO dto);
}
