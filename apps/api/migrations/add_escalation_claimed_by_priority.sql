-- Migration: Add claimed_by and priority to escalations table
-- Run this if you have an existing database before deploying Phase 2/3.

ALTER TABLE escalations ADD COLUMN IF NOT EXISTS claimed_by VARCHAR(255);
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'normal';
