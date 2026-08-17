"""
Configuration and Global Settings for Medix Laboratory Management System.
"""

import os
import sys

# Directory Setup
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_DIR = os.path.join(BASE_DIR, "database")
BACKUPS_DIR = os.path.join(BASE_DIR, "backups")
ASSETS_DIR = os.path.join(BASE_DIR, "assets")

# Ensure required directories exist
for folder in [DATABASE_DIR, BACKUPS_DIR, ASSETS_DIR]:
    os.makedirs(folder, exist_ok=True)

# App Metadata
APP_NAME = "Medix Laboratory Management System"
APP_VERSION = "2.5.0 Professional Edition"
COMPANY_NAME = "Medix Software Solutions"
SUPPORT_EMAIL = "support@medixsoftware.com"
SUPPORT_PHONE = "+92 300 1234567"

# Theme Colors (Modern Blue & White Medical Theme)
COLOR_PRIMARY = "#2563eb"        # Vibrant Blue
COLOR_PRIMARY_HOVER = "#1d4ed8"  # Darker Blue
COLOR_SECONDARY = "#0f172a"      # Deep Slate Navy
COLOR_BG_LIGHT = "#f8fafc"       # Soft Light Gray/White
COLOR_CARD_BG = "#ffffff"        # Pure White
COLOR_TEXT_MAIN = "#0f172a"      # Main Dark Text
COLOR_TEXT_MUTED = "#64748b"     # Muted Slate Text
COLOR_SUCCESS = "#16a34a"        # Medical Green
COLOR_DANGER = "#dc2626"         # Alert Red
COLOR_WARNING = "#d97706"        # Amber Warning
COLOR_BORDER = "#e2e8f0"         # Border Light Gray
