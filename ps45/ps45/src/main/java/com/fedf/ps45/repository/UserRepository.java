package com.fedf.ps45.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.fedf.ps45.model.User;

public interface UserRepository extends JpaRepository<User, Long> {
    User findByUsername(String username);
}