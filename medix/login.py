"""
Login Screen GUI Module for Medix Laboratory Management System.

Supports both PySide6 (Modern Qt Theme) and Tkinter fallback.
"""

import sys

try:
    from PySide6.QtWidgets import (
        QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
        QLabel, QLineEdit, QPushButton, QMessageBox, QFrame
    )
    from PySide6.QtCore import Qt
    PYSIDE6_AVAILABLE = True
except ImportError:
    PYSIDE6_AVAILABLE = False
    import tkinter as tk
    from tkinter import messagebox

from medix.config import (
    APP_NAME, APP_VERSION, COLOR_PRIMARY, COLOR_PRIMARY_HOVER,
    COLOR_SECONDARY, COLOR_BG_LIGHT, COLOR_CARD_BG, COLOR_TEXT_MAIN,
    COLOR_TEXT_MUTED, COLOR_DANGER, COLOR_BORDER
)


if PYSIDE6_AVAILABLE:

    class LoginWindow(QMainWindow):
        """Secure Staff & Pathologist Login Screen (PySide6)."""

        def __init__(self, on_login_success=None):
            super().__init__()
            self.on_login_success = on_login_success
            self.init_ui()

        def init_ui(self):
            self.setWindowTitle("Medix Diagnostic Lab — Staff Login")
            self.setFixedSize(540, 520)
            self.setStyleSheet(f"background-color: {COLOR_BG_LIGHT}; font-family: 'Segoe UI', sans-serif;")

            central_widget = QWidget(self)
            self.setCentralWidget(central_widget)

            layout = QVBoxLayout(central_widget)
            layout.setContentsMargins(36, 36, 36, 36)
            layout.setSpacing(24)

            header_vbox = QVBoxLayout()
            header_vbox.setAlignment(Qt.AlignCenter)
            header_vbox.setSpacing(6)

            logo_lbl = QLabel("🔬")
            logo_lbl.setFont(self.font())
            logo_lbl.setStyleSheet("font-size: 42px;")
            logo_lbl.setAlignment(Qt.AlignCenter)

            title_lbl = QLabel("Medix Diagnostic Laboratory")
            title_lbl.setStyleSheet(f"font-size: 20px; font-weight: 700; color: {COLOR_SECONDARY};")
            title_lbl.setAlignment(Qt.AlignCenter)

            sub_lbl = QLabel("Laboratory Management System — Authorized Login")
            sub_lbl.setStyleSheet(f"font-size: 13px; color: {COLOR_TEXT_MUTED};")
            sub_lbl.setAlignment(Qt.AlignCenter)

            header_vbox.addWidget(logo_lbl)
            header_vbox.addWidget(title_lbl)
            header_vbox.addWidget(sub_lbl)

            layout.addLayout(header_vbox)

            card = QFrame()
            card.setStyleSheet(f"""
                QFrame {{
                    background-color: {COLOR_CARD_BG};
                    border: 1px solid {COLOR_BORDER};
                    border-radius: 12px;
                    padding: 24px;
                }}
            """)
            card_layout = QVBoxLayout(card)
            card_layout.setSpacing(16)

            user_lbl = QLabel("USERNAME / STAFF ID")
            user_lbl.setStyleSheet(f"font-size: 11px; font-weight: 700; color: {COLOR_TEXT_MUTED}; letter-spacing: 0.5px;")
            
            self.user_input = QLineEdit()
            self.user_input.setPlaceholderText("Enter username (default: admin)")
            self.user_input.setText("admin")
            self.user_input.setFixedHeight(42)
            self.user_input.setStyleSheet(f"""
                QLineEdit {{
                    border: 1px solid {COLOR_BORDER};
                    border-radius: 8px;
                    padding: 0 12px;
                    font-size: 14px;
                }}
                QLineEdit:focus {{
                    border: 2px solid {COLOR_PRIMARY};
                }}
            """)

            pass_lbl = QLabel("PASSWORD")
            pass_lbl.setStyleSheet(f"font-size: 11px; font-weight: 700; color: {COLOR_TEXT_MUTED}; letter-spacing: 0.5px;")
            
            self.pass_input = QLineEdit()
            self.pass_input.setEchoMode(QLineEdit.Password)
            self.pass_input.setPlaceholderText("Enter password (default: admin123)")
            self.pass_input.setText("admin123")
            self.pass_input.setFixedHeight(42)
            self.pass_input.setStyleSheet(f"""
                QLineEdit {{
                    border: 1px solid {COLOR_BORDER};
                    border-radius: 8px;
                    padding: 0 12px;
                    font-size: 14px;
                }}
                QLineEdit:focus {{
                    border: 2px solid {COLOR_PRIMARY};
                }}
            """)
            self.pass_input.returnPressed.connect(self.handle_login)

            card_layout.addWidget(user_lbl)
            card_layout.addWidget(self.user_input)
            card_layout.addWidget(pass_lbl)
            card_layout.addWidget(self.pass_input)

            self.btn_login = QPushButton("Log In to Dashboard  →")
            self.btn_login.setFixedHeight(46)
            self.btn_login.setCursor(Qt.PointingHandCursor)
            self.btn_login.setStyleSheet(f"""
                QPushButton {{
                    background-color: {COLOR_PRIMARY};
                    color: white;
                    font-size: 15px;
                    font-weight: 600;
                    border-radius: 8px;
                    border: none;
                    margin-top: 8px;
                }}
                QPushButton:hover {{
                    background-color: {COLOR_PRIMARY_HOVER};
                }}
            """)
            self.btn_login.clicked.connect(self.handle_login)

            card_layout.addWidget(self.btn_login)

            layout.addWidget(card)

            footer_lbl = QLabel("Medix Laboratory Management System")
            footer_lbl.setAlignment(Qt.AlignCenter)
            footer_lbl.setStyleSheet(f"font-size: 11px; font-weight: 600; color: {COLOR_TEXT_MUTED};")
            layout.addWidget(footer_lbl)

        def handle_login(self):
            username = self.user_input.text().strip()
            password = self.pass_input.text().strip()

            if not username or not password:
                QMessageBox.warning(self, "Login Error", "Please enter both username and password.")
                return

            if username == "admin" and password == "admin123":
                self.close()
                if self.on_login_success:
                    self.on_login_success(username)
            else:
                QMessageBox.critical(self, "Authentication Failed", "Invalid username or password.\nDefault login: admin / admin123")

else:

    class LoginWindow:
        """Fallback Login Screen (Tkinter)."""

        def __init__(self, on_login_success=None):
            self.on_login_success = on_login_success
            self.root = tk.Tk()
            self.init_ui()

        def init_ui(self):
            self.root.title("Medix Diagnostic Lab — Staff Login")
            self.root.geometry("500x460")
            self.root.configure(bg=COLOR_BG_LIGHT)
            self.root.resizable(False, False)

            lab_name = "Medix Diagnostic Laboratory"

            header_frame = tk.Frame(self.root, bg=COLOR_SECONDARY, padx=20, pady=16)
            header_frame.pack(fill="x", padx=20, pady=(20, 10))

            tk.Label(header_frame, text=f"🧪 {lab_name}", font=("Segoe UI", 16, "bold"), fg="white", bg=COLOR_SECONDARY).pack(anchor="w")
            tk.Label(header_frame, text="Authorized Staff Login", font=("Segoe UI", 10), fg="#94a3b8", bg=COLOR_SECONDARY).pack(anchor="w")

            card = tk.Frame(self.root, bg=COLOR_CARD_BG, highlightbackground=COLOR_BORDER, highlightthickness=1, padx=24, pady=20)
            card.pack(fill="both", expand=True, padx=20, pady=10)

            tk.Label(card, text="USERNAME", font=("Segoe UI", 9, "bold"), fg=COLOR_TEXT_MUTED, bg=COLOR_CARD_BG).pack(anchor="w")
            self.user_entry = tk.Entry(card, font=("Segoe UI", 12), bd=2, relief="groove")
            self.user_entry.insert(0, "admin")
            self.user_entry.pack(fill="x", pady=(4, 12), ipady=4)

            tk.Label(card, text="PASSWORD", font=("Segoe UI", 9, "bold"), fg=COLOR_TEXT_MUTED, bg=COLOR_CARD_BG).pack(anchor="w")
            self.pass_entry = tk.Entry(card, font=("Segoe UI", 12), show="*", bd=2, relief="groove")
            self.pass_entry.insert(0, "admin123")
            self.pass_entry.pack(fill="x", pady=(4, 16), ipady=4)

            btn_login = tk.Button(
                card,
                text="Log In to Dashboard",
                font=("Segoe UI", 12, "bold"),
                fg="white",
                bg=COLOR_PRIMARY,
                activebackground=COLOR_PRIMARY_HOVER,
                activeforeground="white",
                relief="flat",
                command=self.handle_login,
                pady=6
            )
            btn_login.pack(fill="x")

        def handle_login(self):
            username = self.user_entry.get().strip()
            password = self.pass_entry.get().strip()

            if username == "admin" and password == "admin123":
                self.root.destroy()
                if self.on_login_success:
                    self.on_login_success(username)
            else:
                messagebox.showerror("Authentication Failed", "Invalid username or password.\nDefault login: admin / admin123")

        def show(self):
            self.root.mainloop()
