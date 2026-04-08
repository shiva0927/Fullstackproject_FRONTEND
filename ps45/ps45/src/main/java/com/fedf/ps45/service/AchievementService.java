package com.fedf.ps45.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

import com.fedf.ps45.model.Achievement;
import com.fedf.ps45.repository.AchievementRepository;

@Service
public class AchievementService {

    @Autowired
    private AchievementRepository repo;

    public List<Achievement> getAll() {
        return repo.findAll();
    }

    public Achievement save(Achievement a) {
        return repo.save(a);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }
    public Achievement approve(Long id) {
        Achievement a = repo.findById(id).orElseThrow();
        a.setStatus("Approved");
        return repo.save(a);
    }
}