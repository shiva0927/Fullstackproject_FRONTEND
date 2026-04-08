package com.fedf.ps45.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.fedf.ps45.model.User;
import com.fedf.ps45.repository.UserRepository;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin("*")
public class AuthController {

    @Autowired
    private UserRepository repo;

    @PostMapping("/login")
public User login(@RequestBody User user) {
    User existing = repo.findByUsername(user.getUsername());

    if (existing != null && existing.getPassword().equals(user.getPassword())) {
        return existing;
    }

    // ❗ instead of null → return empty user OR throw error
    return new User(); // prevents JSON error
}
}