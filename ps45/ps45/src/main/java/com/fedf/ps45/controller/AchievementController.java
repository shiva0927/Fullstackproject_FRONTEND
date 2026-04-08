package com.fedf.ps45.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import com.fedf.ps45.model.Achievement;
import com.fedf.ps45.service.AchievementService;

@RestController
@RequestMapping("/api/achievements")
@CrossOrigin(origins = "*") // allows React connection
public class AchievementController {

    @Autowired
    private AchievementService service;

    @GetMapping
    public List<Achievement> getAll() {
        return service.getAll();
    }

    @PostMapping
    public Achievement create(@RequestBody Achievement a) {
        return service.save(a);
    }

    
    @PutMapping("/{id}/approve")
    public Achievement approve(@PathVariable Long id) {
    return service.approve(id);
    }
    
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
    
}