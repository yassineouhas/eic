-- MySQL schema for EIC Construction App
-- Run with: mysql -u <user> -p < server/schema.sql

-- Database
CREATE DATABASE IF NOT EXISTS `eic_construction_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `eic_construction_db`;

-- Projects
CREATE TABLE IF NOT EXISTS `projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `clientName` VARCHAR(255) NOT NULL,
  `projectName` VARCHAR(255) NOT NULL,
  `startDate` DATE NULL,
  `endDate` DATE NULL,
  `description` TEXT NULL,
  `niveau` VARCHAR(10) NOT NULL
) ENGINE=InnoDB;

-- Sub-projects
CREATE TABLE IF NOT EXISTS `sub_projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `projectId` INT NOT NULL,
  `description` TEXT NULL,
  CONSTRAINT `fk_sub_projects_project` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Users
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `role` ENUM('user','admin') NOT NULL DEFAULT 'user',
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NULL,
  `status` ENUM('pending','active','inactive') NOT NULL DEFAULT 'pending'
) ENGINE=InnoDB;

-- Tasks
CREATE TABLE IF NOT EXISTS `tasks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `identifier` VARCHAR(100) NOT NULL,
  `codification` VARCHAR(255) NOT NULL,
  `projectId` INT NOT NULL,
  `subProjectId` INT NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `description` TEXT NULL,
  CONSTRAINT `fk_tasks_project` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tasks_subproject` FOREIGN KEY (`subProjectId`) REFERENCES `sub_projects`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Hours entries
CREATE TABLE IF NOT EXISTS `hours_entries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `projectId` INT NOT NULL,
  `subProjectId` INT NOT NULL,
  `taskId` INT NOT NULL,
  `userId` VARCHAR(64) NOT NULL,
  `indice` VARCHAR(10) NULL,
  `hoursSpent` DECIMAL(6,2) NOT NULL,
  `description` TEXT NULL,
  `date` DATE NOT NULL,
  `numero` INT NULL,
  `workItem` VARCHAR(50) NULL,
  `prevu` BOOLEAN NULL,
  `planchesA0` INT NULL,
  `dateDiffusion` DATE NULL,
  `tempsPrevu` DECIMAL(6,2) NULL,
  `tempsControle` DECIMAL(6,2) NULL,
  CONSTRAINT `fk_hours_project` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hours_subproject` FOREIGN KEY (`subProjectId`) REFERENCES `sub_projects`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hours_task` FOREIGN KEY (`taskId`) REFERENCES `tasks`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hours_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Leave requests
CREATE TABLE IF NOT EXISTS `leave_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` VARCHAR(64) NOT NULL,
  `userName` VARCHAR(255) NOT NULL,
  `startDate` DATE NOT NULL,
  `endDate` DATE NOT NULL,
  `numberOfDays` DECIMAL(6,2) NOT NULL,
  `reason` TEXT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'en cours',
  `requestDate` DATE NOT NULL,
  `reviewedBy` VARCHAR(255) NULL,
  `reviewedAt` DATE NULL,
  `adminComment` TEXT NULL,
  CONSTRAINT `fk_leave_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Leave days (one row per day in a request)
CREATE TABLE IF NOT EXISTS `leave_days` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `leaveRequestId` INT NOT NULL,
  `date` DATE NOT NULL,
  `type` VARCHAR(32) NOT NULL,
  `period` VARCHAR(32) NULL,
  CONSTRAINT `fk_leave_day_request` FOREIGN KEY (`leaveRequestId`) REFERENCES `leave_requests`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Optional seed users
INSERT INTO `users` (`id`,`name`,`role`,`email`) VALUES
  ('admin1','Admin User','admin','admin@eic.com')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
