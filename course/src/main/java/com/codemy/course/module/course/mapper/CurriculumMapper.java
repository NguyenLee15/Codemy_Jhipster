package com.codemy.course.module.course.mapper;

import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.Section;
import com.codemy.course.module.course.service.dto.CategoryDTO;
import com.codemy.course.module.course.service.dto.LessonDTO;
import com.codemy.course.module.course.service.dto.SectionDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CurriculumMapper {

    CategoryDTO toCategoryDto(Category entity);

    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdDate", ignore = true)
    @Mapping(target = "lastModifiedBy", ignore = true)
    @Mapping(target = "lastModifiedDate", ignore = true)
    Category toCategoryEntity(CategoryDTO dto);

    @Mapping(source = "course.id", target = "courseId")
    SectionDTO toSectionDto(Section entity);

    @Mapping(target = "course", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdDate", ignore = true)
    @Mapping(target = "lastModifiedBy", ignore = true)
    @Mapping(target = "lastModifiedDate", ignore = true)
    Section toSectionEntity(SectionDTO dto);

    @Mapping(source = "section.id", target = "sectionId")
    LessonDTO toLessonDto(Lesson entity);

    @Mapping(target = "section", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdDate", ignore = true)
    @Mapping(target = "lastModifiedBy", ignore = true)
    @Mapping(target = "lastModifiedDate", ignore = true)
    Lesson toLessonEntity(LessonDTO dto);
}
