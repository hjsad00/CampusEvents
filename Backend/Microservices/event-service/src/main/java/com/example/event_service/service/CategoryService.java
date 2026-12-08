package com.example.event_service.service;

import com.example.event_service.dto.CategoryRequest;
import com.example.event_service.entity.Category;
import com.example.event_service.exception.BusinessConflictException;
import com.example.event_service.exception.ResourceNotFoundException;
import com.example.event_service.repository.CategoryRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> findAll() {
        return categoryRepository.findAll();
    }

    public Category findById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie introuvable avec l'id : " + id));
    }

    public Category create(CategoryRequest request) {
        String trimmed = request.label().trim();
        if (categoryRepository.existsByLabelIgnoreCase(trimmed)) {
            throw new BusinessConflictException("Une catégorie avec ce libellé existe déjà : " + trimmed);
        }
        return categoryRepository.save(new Category(trimmed));
    }

    public Category update(Long id, CategoryRequest request) {
        Category existing = findById(id);
        String trimmed = request.label().trim();
        categoryRepository.findByLabelIgnoreCase(trimmed)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new BusinessConflictException("Une catégorie avec ce libellé existe déjà : " + trimmed);
                });
        existing.setLabel(trimmed);
        return categoryRepository.save(existing);
    }

    public void delete(Long id) {
        Category existing = findById(id);
        categoryRepository.delete(existing);
    }
}
