package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.mapper.CurriculumMapper;
import com.codemy.course.module.course.repository.CategoryRepository;
import com.codemy.course.module.course.service.CategoryService;
import com.codemy.course.module.course.service.dto.CategoryDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private static final String ENTITY_NAME = "category";

    private final CategoryRepository categoryRepository;
    private final CurriculumMapper curriculumMapper;

    /**
     * Tạo mới hoặc cập nhật danh mục khóa học (kiểm tra trùng slug).
     */
    @Override
    @Transactional
    public CategoryDTO save(CategoryDTO dto) {
        if (dto.getId() == null) {
            if (categoryRepository.findOneBySlug(dto.getSlug()).isPresent()) {
                throw new DomainAlertException("Đường dẫn (slug) danh mục đã tồn tại", ENTITY_NAME, "slugexists");
            }
            Category entity = curriculumMapper.toCategoryEntity(dto);
            return curriculumMapper.toCategoryDto(categoryRepository.save(entity));
        }
        if (categoryRepository.existsBySlugAndIdNot(dto.getSlug(), dto.getId())) {
            throw new DomainAlertException("Đường dẫn (slug) danh mục đã tồn tại", ENTITY_NAME, "slugexists");
        }
        Category existing = categoryRepository.findById(dto.getId())
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy danh mục khóa học", ENTITY_NAME, "notfound"));
        existing.setName(dto.getName());
        existing.setSlug(dto.getSlug());
        existing.setDescription(dto.getDescription());
        existing.setActive(dto.isActive());
        return curriculumMapper.toCategoryDto(categoryRepository.save(existing));
    }

    /**
     * Lấy danh sách danh mục phân trang.
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CategoryDTO> findAll(Pageable pageable) {
        return categoryRepository.findAll(pageable).map(curriculumMapper::toCategoryDto);
    }

    /**
     * Tìm danh mục theo ID.
     */
    @Override
    @Transactional(readOnly = true)
    public Optional<CategoryDTO> findOne(Long id) {
        return categoryRepository.findById(id).map(curriculumMapper::toCategoryDto);
    }

    /**
     * Xóa mềm danh mục theo ID.
     */
    @Override
    @Transactional
    public void delete(Long id) {
        Category existing = categoryRepository.findById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy danh mục khóa học", ENTITY_NAME, "notfound"));
        existing.setDeletedAt(Instant.now());
        existing.setSlug(existing.getSlug() + "-deleted-" + id);
        categoryRepository.save(existing);
    }
}
