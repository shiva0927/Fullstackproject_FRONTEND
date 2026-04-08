package com.fedf.ps45.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.fedf.ps45.model.Achievement;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
}