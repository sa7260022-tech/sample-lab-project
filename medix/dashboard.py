"""
Main Dashboard GUI Module for Medix Laboratory Management System.

Supports both PySide6 (Modern Qt Theme) and Tkinter fallback.
"""

import sys

try:
    from PySide6.QtWidgets import (
        QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
        QLabel, QPushButton, QTableWidget, QTableWidgetItem, QHeaderView,
        QFrame, QStatusBar
    )
    from PySide6.QtCore import Qt
    from PySide6.QtGui import QColor
    PYSIDE6_AVAILABLE = True
except ImportError:
    PYSIDE6_AVAILABLE = False
    import tkinter as tk
    from tkinter import ttk

from medix.config import (
    APP_NAME, APP_VERSION, COLOR_PRIMARY, COLOR_PRIMARY_HOVER,
    COLOR_SECONDARY, COLOR_BG_LIGHT, COLOR_CARD_BG, COLOR_TEXT_MAIN,
    COLOR_TEXT_MUTED, COLOR_SUCCESS, COLOR_BORDER
)


if PYSIDE6_AVAILABLE:

    class DashboardWindow(QMainWindow):
        """Main Medix Laboratory Dashboard Application Window (PySide6)."""

        def __init__(self, username: str = "Admin"):
            super().__init__()
            self.username = username
            self.init_ui()

        def init_ui(self):
            lab_title = "Medix Diagnostic Laboratory"
            self.setWindowTitle(f"{lab_title} — {APP_NAME}")
            self.resize(1100, 720)
            self.setMinimumSize(960, 600)
            self.setStyleSheet(f"background-color: {COLOR_BG_LIGHT}; font-family: 'Segoe UI', sans-serif;")

            central_widget = QWidget(self)
            self.setCentralWidget(central_widget)

            main_layout = QVBoxLayout(central_widget)
            main_layout.setContentsMargins(24, 20, 24, 20)
            main_layout.setSpacing(20)

            # Top Navbar Header
            nav_frame = QFrame()
            nav_frame.setStyleSheet(f"""
                QFrame {{
                    background-color: {COLOR_SECONDARY};
                    border-radius: 10px;
                    padding: 12px 20px;
                }}
            """)
            nav_layout = QHBoxLayout(nav_frame)

            brand_lbl = QLabel(f"🧪 {lab_title}")
            brand_lbl.setStyleSheet("color: white; font-size: 18px; font-weight: 700;")

            user_info_lbl = QLabel(f"Logged in as: <b>{self.username}</b>")
            user_info_lbl.setStyleSheet("color: #cbd5e1; font-size: 13px;")

            btn_logout = QPushButton("Log Out")
            btn_logout.setCursor(Qt.PointingHandCursor)
            btn_logout.setStyleSheet("""
                QPushButton {
                    background-color: #334155;
                    color: white;
                    font-size: 12px;
                    font-weight: 600;
                    padding: 6px 14px;
                    border-radius: 6px;
                    border: none;
                }
                QPushButton:hover {
                    background-color: #475569;
                }
            """)
            btn_logout.clicked.connect(self.close)

            nav_layout.addWidget(brand_lbl)
            nav_layout.addStretch()
            nav_layout.addWidget(user_info_lbl)
            nav_layout.addSpacing(16)
            nav_layout.addWidget(btn_logout)

            main_layout.addWidget(nav_frame)

            # Key Metrics Summary Cards
            cards_layout = QHBoxLayout()
            cards_layout.setSpacing(16)

            def create_card(title, value, subtitle, icon, accent_color):
                card = QFrame()
                card.setStyleSheet(f"""
                    QFrame {{
                        background-color: {COLOR_CARD_BG};
                        border: 1px solid {COLOR_BORDER};
                        border-left: 5px solid {accent_color};
                        border-radius: 8px;
                        padding: 16px;
                    }}
                """)
                c_layout = QVBoxLayout(card)
                c_layout.setSpacing(4)

                top_row = QHBoxLayout()
                t_lbl = QLabel(title)
                t_lbl.setStyleSheet(f"font-size: 12px; font-weight: 700; color: {COLOR_TEXT_MUTED};")
                i_lbl = QLabel(icon)
                i_lbl.setStyleSheet("font-size: 20px;")
                top_row.addWidget(t_lbl)
                top_row.addStretch()
                top_row.addWidget(i_lbl)

                v_lbl = QLabel(value)
                v_lbl.setStyleSheet(f"font-size: 24px; font-weight: 800; color: {COLOR_TEXT_MAIN}; margin-top: 4px;")

                s_lbl = QLabel(subtitle)
                s_lbl.setStyleSheet("font-size: 11px; color: #64748b;")

                c_layout.addLayout(top_row)
                c_layout.addWidget(v_lbl)
                c_layout.addWidget(s_lbl)
                return card

            cards_layout.addWidget(create_card("TODAY'S PATIENTS", "24", "+18% from yesterday", "👥", COLOR_PRIMARY))
            cards_layout.addWidget(create_card("PENDING REPORTS", "5", "Requires results entry", "⏳", "#d97706"))
            cards_layout.addWidget(create_card("COMPLETED REPORTS", "19", "Printed & Delivered", "✅", COLOR_SUCCESS))
            cards_layout.addWidget(create_card("REVENUE TODAY", "$1,450", "Cash & Online", "💰", "#0284c7"))

            main_layout.addLayout(cards_layout)

            # Main Table Card
            table_card = QFrame()
            table_card.setStyleSheet(f"""
                QFrame {{
                    background-color: {COLOR_CARD_BG};
                    border: 1px solid {COLOR_BORDER};
                    border-radius: 10px;
                    padding: 16px;
                }}
            """)
            table_layout = QVBoxLayout(table_card)
            table_layout.setSpacing(12)

            header_row = QHBoxLayout()
            table_title = QLabel("Recent Patient Records & Laboratory Orders")
            table_title.setStyleSheet(f"font-size: 16px; font-weight: 700; color: {COLOR_TEXT_MAIN};")
            
            btn_new = QPushButton("+ New Patient Entry")
            btn_new.setFixedHeight(36)
            btn_new.setCursor(Qt.PointingHandCursor)
            btn_new.setStyleSheet(f"""
                QPushButton {{
                    background-color: {COLOR_PRIMARY};
                    color: white;
                    font-size: 13px;
                    font-weight: 600;
                    padding: 0 16px;
                    border-radius: 6px;
                    border: none;
                }}
                QPushButton:hover {{
                    background-color: {COLOR_PRIMARY_HOVER};
                }}
            """)
            header_row.addWidget(table_title)
            header_row.addStretch()
            header_row.addWidget(btn_new)

            table_layout.addLayout(header_row)

            self.table = QTableWidget(5, 6)
            self.table.setHorizontalHeaderLabels(["Lab No", "Patient Name", "Age / Gender", "Tests Ordered", "Date", "Status"])
            self.table.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
            self.table.verticalHeader().setVisible(False)
            self.table.setAlternatingRowColors(True)
            self.table.setStyleSheet(f"""
                QTableWidget {{
                    background-color: white;
                    alternate-background-color: #f8fafc;
                    gridline-color: #e2e8f0;
                    border: 1px solid #e2e8f0;
                    font-size: 13px;
                }}
                QHeaderView::section {{
                    background-color: #f1f5f9;
                    color: {COLOR_TEXT_MAIN};
                    font-weight: 700;
                    font-size: 12px;
                    padding: 8px;
                    border: none;
                    border-bottom: 2px solid #cbd5e1;
                }}
            """)

            sample_records = [
                ("LAB-2026-001", "Muhammad Tariq", "45 Y / Male", "CBC, Lipid Profile, FBS", "2026-08-01", "COMPLETED"),
                ("LAB-2026-002", "Fatima Zahra", "32 Y / Female", "Thyroid Profile (T3, T4, TSH)", "2026-08-01", "COMPLETED"),
                ("LAB-2026-003", "Ahmed Hassan", "28 Y / Male", "Liver Function Test (LFT)", "2026-08-01", "PENDING"),
                ("LAB-2026-004", "Zainab Bibi", "60 Y / Female", "HbA1c, Renal Profile", "2026-08-01", "PENDING"),
                ("LAB-2026-005", "Usman Ali", "19 Y / Male", "Urine Routine Examination", "2026-08-01", "COMPLETED"),
            ]

            for row, rec in enumerate(sample_records):
                for col, val in enumerate(rec):
                    item = QTableWidgetItem(val)
                    item.setTextAlignment(Qt.AlignCenter if col in [0, 2, 4, 5] else Qt.AlignLeft | Qt.AlignVCenter)
                    if col == 5:
                        item.setForeground(QColor("#16a34a") if val == "COMPLETED" else QColor("#d97706"))
                        font = item.font()
                        font.setBold(True)
                        item.setFont(font)
                    self.table.setItem(row, col, item)

            table_layout.addWidget(self.table)
            main_layout.addWidget(table_card)

            status_bar = QStatusBar()
            status_bar.showMessage(f"System Status: Ready  |  App Version: {APP_VERSION}")
            status_bar.setStyleSheet(f"font-size: 11px; color: {COLOR_TEXT_MUTED}; background-color: #f1f5f9; padding: 4px;")
            self.setStatusBar(status_bar)

else:

    class DashboardWindow:
        """Fallback Main Dashboard Window (Tkinter)."""

        def __init__(self, username: str = "Admin"):
            self.username = username
            self.root = tk.Tk()
            self.init_ui()

        def init_ui(self):
            lab_title = "Medix Diagnostic Laboratory"
            self.root.title(f"{lab_title} — {APP_NAME}")
            self.root.geometry("1000x650")
            self.root.configure(bg=COLOR_BG_LIGHT)

            # Top Header
            header = tk.Frame(self.root, bg=COLOR_SECONDARY, padx=20, pady=14)
            header.pack(fill="x")

            tk.Label(header, text=f"🧪 {lab_title}", font=("Segoe UI", 16, "bold"), fg="white", bg=COLOR_SECONDARY).pack(side="left")

            tk.Button(header, text="Log Out", font=("Segoe UI", 9, "bold"), fg="white", bg="#334155", activebackground="#475569", activeforeground="white", relief="flat", command=self.root.destroy).pack(side="right")
            tk.Label(header, text=f"Logged in: {self.username}  ", font=("Segoe UI", 10), fg="#cbd5e1", bg=COLOR_SECONDARY).pack(side="right")

            # Content Frame
            content = tk.Frame(self.root, bg=COLOR_BG_LIGHT, padx=20, pady=16)
            content.pack(fill="both", expand=True)

            tk.Label(content, text="Recent Patient Records & Laboratory Orders", font=("Segoe UI", 14, "bold"), fg=COLOR_TEXT_MAIN, bg=COLOR_BG_LIGHT).pack(anchor="w", pady=(0, 10))

            # Treeview Table
            tree = ttk.Treeview(content, columns=("lab_no", "name", "age_gender", "tests", "date", "status"), show="headings")
            tree.heading("lab_no", text="Lab No")
            tree.heading("name", text="Patient Name")
            tree.heading("age_gender", text="Age / Gender")
            tree.heading("tests", text="Tests Ordered")
            tree.heading("date", text="Date")
            tree.heading("status", text="Status")

            tree.column("lab_no", width=120, anchor="center")
            tree.column("name", width=180, anchor="w")
            tree.column("age_gender", width=110, anchor="center")
            tree.column("tests", width=260, anchor="w")
            tree.column("date", width=110, anchor="center")
            tree.column("status", width=110, anchor="center")

            sample_records = [
                ("LAB-2026-001", "Muhammad Tariq", "45 Y / Male", "CBC, Lipid Profile, FBS", "2026-08-01", "COMPLETED"),
                ("LAB-2026-002", "Fatima Zahra", "32 Y / Female", "Thyroid Profile (T3, T4, TSH)", "2026-08-01", "COMPLETED"),
                ("LAB-2026-003", "Ahmed Hassan", "28 Y / Male", "Liver Function Test (LFT)", "2026-08-01", "PENDING"),
                ("LAB-2026-004", "Zainab Bibi", "60 Y / Female", "HbA1c, Renal Profile", "2026-08-01", "PENDING"),
                ("LAB-2026-005", "Usman Ali", "19 Y / Male", "Urine Routine Examination", "2026-08-01", "COMPLETED"),
            ]

            for row in sample_records:
                tree.insert("", "end", values=row)

            tree.pack(fill="both", expand=True)

            # Footer
            footer = tk.Label(self.root, text=f"System Status: Ready  |  App Version: {APP_VERSION}", font=("Segoe UI", 9), fg=COLOR_TEXT_MUTED, bg="#f1f5f9", pady=4)
            footer.pack(fill="x", side="bottom")

        def show(self):
            self.root.mainloop()
