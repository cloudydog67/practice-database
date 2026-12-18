import http.server
import json
import os
import re
import sqlite3
import urllib.parse
from datetime import datetime

PORT = 8765
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ==============================================================================
# 3 COMPLETE PRACTICE CASES (Same 5-table ERD structure & 7-question quiz style)
# ==============================================================================

CASES = [
    {
        "id": "brewbucks",
        "title": "BrewBucks",
        "subtitle": "Coffee Shop — Direct Mirror of Quiz Format",
        "difficulty": "Beginner",
        "erd": {
            "tables": [
                {
                    "name": "MsCustomer",
                    "x": 20, "y": 20, "w": 225,
                    "columns": [
                        {"name": "CustomerID", "type": "char(5)", "pk": True},
                        {"name": "CustomerName", "type": "varchar(50)"},
                        {"name": "CustomerGender", "type": "varchar(6)"},
                        {"name": "CustomerAddress", "type": "varchar(100)"},
                        {"name": "CustomerDOB", "type": "date"},
                        {"name": "CustomerPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionHeader",
                    "x": 325, "y": 30, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True},
                        {"name": "CustomerID", "type": "char(5)", "fk": True},
                        {"name": "StaffID", "type": "char(5)", "fk": True},
                        {"name": "TransactionDate", "type": "date"},
                    ],
                },
                {
                    "name": "MsStaff",
                    "x": 640, "y": 20, "w": 225,
                    "columns": [
                        {"name": "StaffID", "type": "char(5)", "pk": True},
                        {"name": "StaffName", "type": "varchar(50)"},
                        {"name": "StaffGender", "type": "varchar(6)"},
                        {"name": "StaffAddress", "type": "varchar(100)"},
                        {"name": "StaffDOB", "type": "date"},
                        {"name": "StaffPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionDetail",
                    "x": 325, "y": 230, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "CoffeeID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "Quantity", "type": "integer(10)"},
                    ],
                },
                {
                    "name": "MsCoffee",
                    "x": 325, "y": 385, "w": 235,
                    "columns": [
                        {"name": "CoffeeID", "type": "char(5)", "pk": True},
                        {"name": "CoffeeName", "type": "varchar(50)"},
                        {"name": "CoffeePrice", "type": "integer(10)"},
                    ],
                },
            ],
            "relations": [
                {"from": "MsCustomer", "to": "TransactionHeader", "type": "dashed", "dir": "lr"},
                {"from": "MsStaff", "to": "TransactionHeader", "type": "dashed", "dir": "rl"},
                {"from": "TransactionHeader", "to": "TransactionDetail", "type": "solid", "dir": "tb"},
                {"from": "MsCoffee", "to": "TransactionDetail", "type": "solid", "dir": "bt"},
            ],
        },
        "schema_sql": """
            CREATE TABLE MsCustomer (
                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerName VARCHAR(50) COLLATE NOCASE,
                CustomerGender VARCHAR(6) COLLATE NOCASE,
                CustomerAddress VARCHAR(100) COLLATE NOCASE,
                CustomerDOB DATE COLLATE NOCASE,
                CustomerPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsStaff (
                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                StaffName VARCHAR(50) COLLATE NOCASE,
                StaffGender VARCHAR(6) COLLATE NOCASE,
                StaffAddress VARCHAR(100) COLLATE NOCASE,
                StaffDOB DATE COLLATE NOCASE,
                StaffPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsCoffee (
                CoffeeID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CoffeeName VARCHAR(50) COLLATE NOCASE,
                CoffeePrice INTEGER
            );
            CREATE TABLE TransactionHeader (
                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerID CHAR(5) COLLATE NOCASE,
                StaffID CHAR(5) COLLATE NOCASE,
                TransactionDate DATE COLLATE NOCASE
            );
            CREATE TABLE TransactionDetail (
                TransactionID CHAR(5) COLLATE NOCASE,
                CoffeeID CHAR(5) COLLATE NOCASE,
                Quantity INTEGER,
                PRIMARY KEY (TransactionID, CoffeeID)
            );
        """,
        "seed_sql": """
            INSERT INTO MsCustomer VALUES
            ('CU001', 'Liam Carter', 'Male', '14 Maple Street', '1997-02-18', '0812340011'),
            ('CU002', 'Maya Lin', 'Female', '88 Oak Avenue', '1993-05-12', '0812340022'),
            ('CU003', 'Noah Pratama', 'Male', '205 Pine Boulevard', '1995-03-09', '0812340033'),
            ('CU004', 'Chloe Santoso', 'Female', '77 Cedar Lane', '1999-01-25', '0812340044'),
            ('CU005', 'Ethan Wijaya', 'Male', '310 Birch Court', '1991-08-14', '0812340055'),
            ('CU006', 'Sophia Tan', 'Female', '49 Elm Street', '1996-11-30', '0812340066'),
            ('CU007', 'Lucas Hartono', 'Male', '620 Willow Drive', '2000-07-04', '0812340077'),
            ('CU008', 'Hannah Kusuma', 'Female', '19 Sunset Terrace', '1994-02-11', '0812340088');

            INSERT INTO MsStaff VALUES
            ('ST001', 'Daniel Putra', 'Male', '12 Harbor Road', '1992-04-10', '0856110001'),
            ('ST002', 'Grace Lim', 'Female', '45 Lotus Plaza', '1996-09-22', '0856110002'),
            ('ST003', 'Kevin Halim', 'Male', '98 River Park', '1994-06-15', '0856110003'),
            ('ST004', 'Nadia Putri', 'Female', '21 Hilltop Way', '1998-12-03', '0856110004'),
            ('ST005', 'Rian Setiawan', 'Male', '73 Garden Street', '1995-01-19', '0856110005');

            INSERT INTO MsCoffee VALUES
            ('CF001', 'Caramel Macchiato', 45000),
            ('CF002', 'Iced Americano', 32000),
            ('CF003', 'Matcha Latte', 48000),
            ('CF004', 'Vanilla Cold Brew', 42000),
            ('CF005', 'Hazelnut Cappuccino', 44000),
            ('CF006', 'Espresso Tonic', 39000),
            ('CF007', 'Mocha Frappe', 52000);

            INSERT INTO TransactionHeader VALUES
            ('TR001', 'CU001', 'ST001', '2024-01-14'),
            ('TR002', 'CU002', 'ST002', '2024-02-03'),
            ('TR003', 'CU003', 'ST003', '2024-03-19'),
            ('TR004', 'CU001', 'ST004', '2024-04-08'),
            ('TR005', 'CU004', 'ST001', '2024-05-21'),
            ('TR006', 'CU006', 'ST005', '2024-06-11'),
            ('TR007', 'CU005', 'ST002', '2024-07-02'),
            ('TR008', 'CU007', 'ST003', '2024-08-15'),
            ('TR009', 'CU003', 'ST005', '2024-09-27');

            INSERT INTO TransactionDetail VALUES
            ('TR001', 'CF001', 2),
            ('TR001', 'CF002', 4),
            ('TR002', 'CF003', 3),
            ('TR002', 'CF005', 1),
            ('TR003', 'CF004', 5),
            ('TR004', 'CF001', 1),
            ('TR004', 'CF006', 2),
            ('TR005', 'CF007', 4),
            ('TR005', 'CF002', 2),
            ('TR006', 'CF003', 1),
            ('TR007', 'CF005', 6),
            ('TR008', 'CF004', 2),
            ('TR008', 'CF006', 5),
            ('TR009', 'CF004', 1);
        """,
        "questions": [
            {
                "num": 1,
                "type": "select",
                "prompt": "Display CustomerName (obtained from adding 'Mr. ' in the front of CustomerName), CustomerAddress, and CustomerPhone for every male customer born in 1995 or later.",
                "hints": "(CONCAT, YEAR)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    CONCAT('Mr. ', CustomerName) AS CustomerName,\n"
                    "    CustomerAddress,\n"
                    "    CustomerPhone\n"
                    "FROM MsCustomer\n"
                    "WHERE CustomerGender = 'Male'\n"
                    "  AND YEAR(CustomerDOB) >= 1995"
                ),
                "nudge": "Use CONCAT('Mr. ', CustomerName) AS CustomerName (don't forget the capital M and the space after the dot!). Filter CustomerGender = 'Male' AND YEAR(CustomerDOB) >= 1995.",
                "explanation": [
                    "SELECT CONCAT('Mr. ', CustomerName) AS CustomerName, — glues 'Mr. ' (with a space!) before CustomerName and names the header CustomerName.",
                    "CustomerAddress, CustomerPhone — displays the other two requested columns.",
                    "FROM MsCustomer — pulls data from the MsCustomer table.",
                    "WHERE CustomerGender = 'Male' AND YEAR(CustomerDOB) >= 1995 — keeps only male customers born in 1995 or later ('or later' means >= 1995, not > 1995)."
                ],
            },
            {
                "num": 2,
                "type": "select",
                "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'CUST'), Name (obtained from CustomerName), Gender (obtained from CustomerGender) for every customer whose CustomerAddress contains 'a'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'EMP'), Name (obtained from StaffName), Gender (obtained from StaffGender) for every staff whose StaffAddress contains 'r'.",
                "hints": "(SELECT, REPLACE, UNION, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    REPLACE(CustomerID, 'CU', 'CUST') AS ID,\n"
                    "    CustomerName AS Name,\n"
                    "    CustomerGender AS Gender\n"
                    "FROM MsCustomer\n"
                    "WHERE CustomerAddress LIKE '%a%'\n\n"
                    "UNION\n\n"
                    "SELECT\n"
                    "    REPLACE(StaffID, 'ST', 'EMP') AS ID,\n"
                    "    StaffName AS Name,\n"
                    "    StaffGender AS Gender\n"
                    "FROM MsStaff\n"
                    "WHERE StaffAddress LIKE '%r%'"
                ),
                "nudge": "Write two SELECT queries with identical column headers (ID, Name, Gender) and connect them with UNION. Use REPLACE(col, 'old', 'new') and LIKE '%a%' / '%r%'.",
                "explanation": [
                    "REPLACE(CustomerID, 'CU', 'CUST') AS ID — swaps 'CU' to 'CUST' (ALL CAPS!) and aliases the header to ID.",
                    "CustomerName AS Name, CustomerGender AS Gender — renames the next two headers to match the expected table.",
                    "WHERE CustomerAddress LIKE '%a%' — '%' on both sides means 'contains a anywhere'.",
                    "UNION — vertically stacks the customer query and the staff query into one table.",
                    "The second SELECT mirrors the exact same 3 columns from MsStaff using REPLACE(StaffID, 'ST', 'EMP') and LIKE '%r%'."
                ],
            },
            {
                "num": 3,
                "type": "alter",
                "prompt": "Add 'CustomerInstagram' as new column on MsCustomer table with VARCHAR(50) data type and add a constraint named 'checkCustomerInstagram' on MsCustomer table to validate CustomerInstagram must start with '@'.",
                "hints": "(ALTER TABLE, LIKE)",
                "alter_spec": {
                    "table": "MsCustomer",
                    "column": "CustomerInstagram",
                    "type_pattern": r"^VARCHAR\s*\(\s*50\s*\)$",
                    "expected_type": "VARCHAR(50)",
                    "constraint_name": "checkCustomerInstagram",
                    "valid_tests": ["@alice", "@brew_lover99", "@a"],
                    "invalid_tests": ["alice", "bob@alice", "hello@", ""],
                    "like_tip": "For 'starts with @', put % ONLY at the end: LIKE '@%' (NOT '%@%'!).",
                },
                "reference_sql": (
                    "ALTER TABLE MsCustomer\n"
                    "ADD CustomerInstagram VARCHAR(50);\n\n"
                    "ALTER TABLE MsCustomer\n"
                    "ADD CONSTRAINT checkCustomerInstagram\n"
                    "CHECK (CustomerInstagram LIKE '@%');"
                ),
                "nudge": "Use two ALTER TABLE MsCustomer statements: first ADD CustomerInstagram VARCHAR(50), then ADD CONSTRAINT checkCustomerInstagram CHECK (CustomerInstagram LIKE '@%').",
                "explanation": [
                    "ALTER TABLE MsCustomer ADD CustomerInstagram VARCHAR(50); — adds the new text column to MsCustomer.",
                    "ALTER TABLE MsCustomer ADD CONSTRAINT checkCustomerInstagram — creates a named validation rule on MsCustomer.",
                    "CHECK (CustomerInstagram LIKE '@%'); — ensures every value starts with '@' (% only at the end means 'starts with')."
                ],
            },
            {
                "num": 4,
                "type": "select",
                "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), CoffeeName, CoffeePrice for transaction which TransactionID is in 'TR002', 'TR005', and 'TR008'. Then sort it based on quantity bought in descending format.",
                "hints": "(SELECT, LOWER, ORDER BY, IN)",
                "order_sensitive": True,
                "reference_sql": (
                    "SELECT\n"
                    "    LOWER(td.TransactionID) AS TransactionID,\n"
                    "    mc.CoffeeName,\n"
                    "    mc.CoffeePrice\n"
                    "FROM TransactionDetail td\n"
                    "JOIN MsCoffee mc ON td.CoffeeID = mc.CoffeeID\n"
                    "WHERE td.TransactionID IN ('TR002', 'TR005', 'TR008')\n"
                    "ORDER BY td.Quantity DESC"
                ),
                "nudge": "JOIN TransactionDetail (td) with MsCoffee (mc) on CoffeeID. Use LOWER(td.TransactionID) AS TransactionID, filter with IN ('TR002', 'TR005', 'TR008'), and end with ORDER BY td.Quantity DESC.",
                "explanation": [
                    "LOWER(td.TransactionID) AS TransactionID — converts TR002 to tr002 and keeps the column header TransactionID.",
                    "FROM TransactionDetail td JOIN MsCoffee mc ON td.CoffeeID = mc.CoffeeID — connects bought items to coffee names & prices using CoffeeID.",
                    "WHERE td.TransactionID IN ('TR002', 'TR005', 'TR008') — matches only those 3 specific transactions.",
                    "ORDER BY td.Quantity DESC — sorts from largest Quantity to smallest (DESC = descending), without displaying Quantity in SELECT."
                ],
            },
            {
                "num": 5,
                "type": "view",
                "view_name": "CustomerCoffeeView",
                "prompt": "Create a view named 'CustomerCoffeeView' to display CustomerName, CoffeeName, CoffeePrice for every customer who has done a transaction and was born in the first quarter of the year.",
                "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
                "order_sensitive": False,
                "reference_sql": (
                    "CREATE VIEW CustomerCoffeeView AS\n"
                    "SELECT DISTINCT\n"
                    "    mc.CustomerName,\n"
                    "    cf.CoffeeName,\n"
                    "    cf.CoffeePrice\n"
                    "FROM MsCustomer mc\n"
                    "JOIN TransactionHeader th ON mc.CustomerID = th.CustomerID\n"
                    "JOIN TransactionDetail td ON th.TransactionID = td.TransactionID\n"
                    "JOIN MsCoffee cf ON td.CoffeeID = cf.CoffeeID\n"
                    "WHERE QUARTER(mc.CustomerDOB) = 1"
                ),
                "nudge": "Start with CREATE VIEW CustomerCoffeeView AS SELECT DISTINCT ... Then walk the 4-table ERD chain (MsCustomer -> TransactionHeader -> TransactionDetail -> MsCoffee) and filter WHERE QUARTER(mc.CustomerDOB) = 1.",
                "explanation": [
                    "CREATE VIEW CustomerCoffeeView AS — saves the query under the exact view name CustomerCoffeeView.",
                    "SELECT DISTINCT — removes duplicate rows (e.g. Liam Carter bought Caramel Macchiato twice, so DISTINCT keeps it once!).",
                    "JOIN chain: MsCustomer -> TransactionHeader (CustomerID) -> TransactionDetail (TransactionID) -> MsCoffee (CoffeeID).",
                    "WHERE QUARTER(mc.CustomerDOB) = 1 — filters for customers born in Q1 (January, February, March)."
                ],
            },
            {
                "num": 6,
                "type": "update",
                "target_table": "MsCoffee",
                "prompt": "Update coffee data from MsCoffee by decreasing its price by 2000 for every coffee that has been bought by customer with quantity greater than or equals to 4.",
                "hints": "(UPDATE)",
                "order_sensitive": False,
                "reference_sql": (
                    "UPDATE MsCoffee mc\n"
                    "JOIN TransactionDetail td ON mc.CoffeeID = td.CoffeeID\n"
                    "SET mc.CoffeePrice = mc.CoffeePrice - 2000\n"
                    "WHERE td.Quantity >= 4"
                ),
                "nudge": "Join MsCoffee (mc) with TransactionDetail (td) on CoffeeID BEFORE SET. Use SET mc.CoffeePrice = mc.CoffeePrice - 2000 and WHERE td.Quantity >= 4.",
                "explanation": [
                    "UPDATE MsCoffee mc — targets MsCoffee for updating.",
                    "JOIN TransactionDetail td ON mc.CoffeeID = td.CoffeeID — connects each coffee to its transaction quantities.",
                    "SET mc.CoffeePrice = mc.CoffeePrice - 2000 — subtracts 2000 from the current price (don't write = 2000!).",
                    "WHERE td.Quantity >= 4 — only updates coffees bought with Quantity 4 or more."
                ],
            },
            {
                "num": 7,
                "type": "delete",
                "target_table": "TransactionHeader",
                "prompt": "Delete transaction data from TransactionHeader for every customer whose CustomerAddress contains 'street'.",
                "hints": "(DELETE, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "DELETE th\n"
                    "FROM TransactionHeader th\n"
                    "JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID\n"
                    "WHERE mc.CustomerAddress LIKE '%street%'"
                ),
                "nudge": "Remember to put th right after DELETE! Write DELETE th FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID WHERE mc.CustomerAddress LIKE '%street%'.",
                "explanation": [
                    "DELETE th — tells SQL to delete matching rows from TransactionHeader (th), NOT MsCustomer!",
                    "FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID — links transactions to customers via CustomerID.",
                    "WHERE mc.CustomerAddress LIKE '%street%' — deletes only transactions belonging to customers whose address contains 'street'."
                ],
            },
        ],
    },
    {
        "id": "sneakpeak",
        "title": "SneakPeak",
        "subtitle": "Sneaker Store — Dates, Staff Joins & Wildcard Variations",
        "difficulty": "Intermediate",
        "erd": {
            "tables": [
                {
                    "name": "MsCustomer",
                    "x": 20, "y": 20, "w": 225,
                    "columns": [
                        {"name": "CustomerID", "type": "char(5)", "pk": True},
                        {"name": "CustomerName", "type": "varchar(50)"},
                        {"name": "CustomerGender", "type": "varchar(6)"},
                        {"name": "CustomerAddress", "type": "varchar(100)"},
                        {"name": "CustomerDOB", "type": "date"},
                        {"name": "CustomerPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionHeader",
                    "x": 325, "y": 30, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True},
                        {"name": "CustomerID", "type": "char(5)", "fk": True},
                        {"name": "StaffID", "type": "char(5)", "fk": True},
                        {"name": "TransactionDate", "type": "date"},
                    ],
                },
                {
                    "name": "MsStaff",
                    "x": 640, "y": 20, "w": 225,
                    "columns": [
                        {"name": "StaffID", "type": "char(5)", "pk": True},
                        {"name": "StaffName", "type": "varchar(50)"},
                        {"name": "StaffGender", "type": "varchar(6)"},
                        {"name": "StaffAddress", "type": "varchar(100)"},
                        {"name": "StaffDOB", "type": "date"},
                        {"name": "StaffPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionDetail",
                    "x": 325, "y": 230, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "SneakerID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "Quantity", "type": "integer(10)"},
                    ],
                },
                {
                    "name": "MsSneaker",
                    "x": 325, "y": 385, "w": 235,
                    "columns": [
                        {"name": "SneakerID", "type": "char(5)", "pk": True},
                        {"name": "SneakerBrand", "type": "varchar(50)"},
                        {"name": "SneakerPrice", "type": "integer(10)"},
                    ],
                },
            ],
            "relations": [
                {"from": "MsCustomer", "to": "TransactionHeader", "type": "dashed", "dir": "lr"},
                {"from": "MsStaff", "to": "TransactionHeader", "type": "dashed", "dir": "rl"},
                {"from": "TransactionHeader", "to": "TransactionDetail", "type": "solid", "dir": "tb"},
                {"from": "MsSneaker", "to": "TransactionDetail", "type": "solid", "dir": "bt"},
            ],
        },
        "schema_sql": """
            CREATE TABLE MsCustomer (
                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerName VARCHAR(50) COLLATE NOCASE,
                CustomerGender VARCHAR(6) COLLATE NOCASE,
                CustomerAddress VARCHAR(100) COLLATE NOCASE,
                CustomerDOB DATE COLLATE NOCASE,
                CustomerPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsStaff (
                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                StaffName VARCHAR(50) COLLATE NOCASE,
                StaffGender VARCHAR(6) COLLATE NOCASE,
                StaffAddress VARCHAR(100) COLLATE NOCASE,
                StaffDOB DATE COLLATE NOCASE,
                StaffPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsSneaker (
                SneakerID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                SneakerBrand VARCHAR(50) COLLATE NOCASE,
                SneakerPrice INTEGER
            );
            CREATE TABLE TransactionHeader (
                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerID CHAR(5) COLLATE NOCASE,
                StaffID CHAR(5) COLLATE NOCASE,
                TransactionDate DATE COLLATE NOCASE
            );
            CREATE TABLE TransactionDetail (
                TransactionID CHAR(5) COLLATE NOCASE,
                SneakerID CHAR(5) COLLATE NOCASE,
                Quantity INTEGER,
                PRIMARY KEY (TransactionID, SneakerID)
            );
        """,
        "seed_sql": """
            INSERT INTO MsCustomer VALUES
            ('CU001', 'Aria Gunawan', 'Female', '101 Orchid Drive', '1996-04-12', '0819001101'),
            ('CU002', 'Bryan Tanoto', 'Male', '22 Palm Terrace', '1993-09-21', '0819001102'),
            ('CU003', 'Alicia Salim', 'Female', '55 Marina Way', '1998-07-08', '0819001103'),
            ('CU004', 'Darren Chandra', 'Male', '84 Clover Street', '1991-11-15', '0819001104'),
            ('CU005', 'Evelyn Goh', 'Female', '19 Pearl Court', '1995-02-28', '0819001105'),
            ('CU006', 'Andre Wibowo', 'Male', '303 Summit Road', '2001-06-19', '0819001106');

            INSERT INTO MsStaff VALUES
            ('ST001', 'Clara Wijaya', 'Female', '15 Grand Avenue', '1994-08-17', '0877220001'),
            ('ST002', 'Budi Santoso', 'Male', '48 Pine Street', '1990-10-05', '0877220002'),
            ('ST003', 'Elena Marsha', 'Female', '72 Sunset Avenue', '1997-11-29', '0877220003'),
            ('ST004', 'Fajar Nugroho', 'Male', '91 Meadow Lane', '1995-03-14', '0877220004'),
            ('ST005', 'Diana Lestari', 'Female', '33 Oak Park', '1996-05-02', '0877220005');

            INSERT INTO MsSneaker VALUES
            ('SN001', 'Nike Air Force 1', 1550000),
            ('SN002', 'Adidas Samba OG', 2200000),
            ('SN003', 'New Balance 550', 1850000),
            ('SN004', 'Converse Chuck 70', 1100000),
            ('SN005', 'Puma Palermo', 1490000),
            ('SN006', 'Asics Gel-Kayano', 2450000);

            INSERT INTO TransactionHeader VALUES
            ('TR001', 'CU001', 'ST001', '2024-07-10'),
            ('TR002', 'CU002', 'ST002', '2024-08-14'),
            ('TR003', 'CU003', 'ST001', '2024-09-02'),
            ('TR004', 'CU004', 'ST003', '2024-04-19'),
            ('TR005', 'CU005', 'ST004', '2024-07-25'),
            ('TR006', 'CU006', 'ST005', '2024-11-08'),
            ('TR007', 'CU001', 'ST002', '2024-08-29');

            INSERT INTO TransactionDetail VALUES
            ('TR001', 'SN001', 2),
            ('TR001', 'SN003', 3),
            ('TR002', 'SN002', 1),
            ('TR003', 'SN001', 1),
            ('TR003', 'SN005', 2),
            ('TR004', 'SN004', 3),
            ('TR004', 'SN006', 1),
            ('TR005', 'SN002', 3),
            ('TR006', 'SN005', 4),
            ('TR007', 'SN002', 2),
            ('TR007', 'SN004', 1);
        """,
        "questions": [
            {
                "num": 1,
                "type": "select",
                "prompt": "Display StaffName (obtained from adding 'Staff - ' in the front of StaffName), StaffAddress, and StaffPhone for every female staff born in July or later (month 7 or greater).",
                "hints": "(CONCAT, MONTH)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    CONCAT('Staff - ', StaffName) AS StaffName,\n"
                    "    StaffAddress,\n"
                    "    StaffPhone\n"
                    "FROM MsStaff\n"
                    "WHERE StaffGender = 'Female'\n"
                    "  AND MONTH(StaffDOB) >= 7"
                ),
                "nudge": "Use CONCAT('Staff - ', StaffName) AS StaffName (mind the spaces around the hyphen!). Use MONTH(StaffDOB) >= 7 on MsStaff.",
                "explanation": [
                    "CONCAT('Staff - ', StaffName) AS StaffName — puts 'Staff - ' (capital S, spaces around dash) in front of StaffName.",
                    "FROM MsStaff — reads from MsStaff (not MsCustomer!).",
                    "WHERE StaffGender = 'Female' AND MONTH(StaffDOB) >= 7 — MONTH(date) extracts 1..12, so >= 7 means July through December."
                ],
            },
            {
                "num": 2,
                "type": "select",
                "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'MEMBER-'), Name (obtained from CustomerName), Phone (obtained from CustomerPhone) for every customer whose CustomerName starts with 'A'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'STAFF-'), Name (obtained from StaffName), Phone (obtained from StaffPhone) for every staff whose StaffName ends with 'a'.",
                "hints": "(SELECT, REPLACE, UNION, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    REPLACE(CustomerID, 'CU', 'MEMBER-') AS ID,\n"
                    "    CustomerName AS Name,\n"
                    "    CustomerPhone AS Phone\n"
                    "FROM MsCustomer\n"
                    "WHERE CustomerName LIKE 'A%'\n\n"
                    "UNION\n\n"
                    "SELECT\n"
                    "    REPLACE(StaffID, 'ST', 'STAFF-') AS ID,\n"
                    "    StaffName AS Name,\n"
                    "    StaffPhone AS Phone\n"
                    "FROM MsStaff\n"
                    "WHERE StaffName LIKE '%a'"
                ),
                "nudge": "Watch the % placement! Starts with 'A' is LIKE 'A%' (% at the end), while ends with 'a' is LIKE '%a' (% at the start).",
                "explanation": [
                    "REPLACE(CustomerID, 'CU', 'MEMBER-') AS ID — turns CU001 into MEMBER-001.",
                    "WHERE CustomerName LIKE 'A%' — '%' only at the end matches names STARTING with 'A'.",
                    "UNION — combines customers and staff into one table with headers ID, Name, Phone.",
                    "WHERE StaffName LIKE '%a' — '%' only at the start matches names ENDING with 'a'."
                ],
            },
            {
                "num": 3,
                "type": "alter",
                "prompt": "Add 'StaffEmail' as new column on MsStaff table with VARCHAR(50) data type and add a constraint named 'checkStaffEmail' on MsStaff table to validate StaffEmail must end with '@sneakpeak.com'.",
                "hints": "(ALTER TABLE, LIKE)",
                "alter_spec": {
                    "table": "MsStaff",
                    "column": "StaffEmail",
                    "type_pattern": r"^VARCHAR\s*\(\s*50\s*\)$",
                    "expected_type": "VARCHAR(50)",
                    "constraint_name": "checkStaffEmail",
                    "valid_tests": ["clara@sneakpeak.com", "budi.s@sneakpeak.com"],
                    "invalid_tests": ["clara@gmail.com", "clara@sneakpeak.com.id", "sneakpeak.com", ""],
                    "like_tip": "For 'ends with @sneakpeak.com', put % ONLY at the start: LIKE '%@sneakpeak.com'.",
                },
                "reference_sql": (
                    "ALTER TABLE MsStaff\n"
                    "ADD StaffEmail VARCHAR(50);\n\n"
                    "ALTER TABLE MsStaff\n"
                    "ADD CONSTRAINT checkStaffEmail\n"
                    "CHECK (StaffEmail LIKE '%@sneakpeak.com');"
                ),
                "nudge": "Target MsStaff (not MsCustomer!). First ADD StaffEmail VARCHAR(50), then ADD CONSTRAINT checkStaffEmail CHECK (StaffEmail LIKE '%@sneakpeak.com').",
                "explanation": [
                    "ALTER TABLE MsStaff ADD StaffEmail VARCHAR(50); — adds StaffEmail column to MsStaff.",
                    "ALTER TABLE MsStaff ADD CONSTRAINT checkStaffEmail — creates the rule named checkStaffEmail.",
                    "CHECK (StaffEmail LIKE '%@sneakpeak.com'); — '%' at the front only validates that the email ENDS with '@sneakpeak.com'."
                ],
            },
            {
                "num": 4,
                "type": "select",
                "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), SneakerBrand, SneakerPrice for transaction which TransactionID is in 'TR001', 'TR004', and 'TR007'. Then sort it based on SneakerPrice in ascending format.",
                "hints": "(SELECT, LOWER, ORDER BY, IN)",
                "order_sensitive": True,
                "reference_sql": (
                    "SELECT\n"
                    "    LOWER(td.TransactionID) AS TransactionID,\n"
                    "    ms.SneakerBrand,\n"
                    "    ms.SneakerPrice\n"
                    "FROM TransactionDetail td\n"
                    "JOIN MsSneaker ms ON td.SneakerID = ms.SneakerID\n"
                    "WHERE td.TransactionID IN ('TR001', 'TR004', 'TR007')\n"
                    "ORDER BY ms.SneakerPrice ASC"
                ),
                "nudge": "JOIN TransactionDetail (td) and MsSneaker (ms) on SneakerID. Filter with IN ('TR001', 'TR004', 'TR007') and sort with ORDER BY ms.SneakerPrice ASC.",
                "explanation": [
                    "LOWER(td.TransactionID) AS TransactionID — lowercases TransactionID and keeps the exact header name.",
                    "JOIN MsSneaker ms ON td.SneakerID = ms.SneakerID — brings in SneakerBrand and SneakerPrice.",
                    "WHERE td.TransactionID IN ('TR001', 'TR004', 'TR007') — filters to those 3 transactions.",
                    "ORDER BY ms.SneakerPrice ASC — sorts from cheapest sneaker to most expensive."
                ],
            },
            {
                "num": 5,
                "type": "view",
                "view_name": "StaffSneakerView",
                "prompt": "Create a view named 'StaffSneakerView' to display StaffName, SneakerBrand, SneakerPrice for every staff who has handled a transaction in the third quarter of the year.",
                "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
                "order_sensitive": False,
                "reference_sql": (
                    "CREATE VIEW StaffSneakerView AS\n"
                    "SELECT DISTINCT\n"
                    "    st.StaffName,\n"
                    "    sn.SneakerBrand,\n"
                    "    sn.SneakerPrice\n"
                    "FROM MsStaff st\n"
                    "JOIN TransactionHeader th ON st.StaffID = th.StaffID\n"
                    "JOIN TransactionDetail td ON th.TransactionID = td.TransactionID\n"
                    "JOIN MsSneaker sn ON td.SneakerID = sn.SneakerID\n"
                    "WHERE QUARTER(th.TransactionDate) = 3"
                ),
                "nudge": "Walk the ERD from MsStaff -> TransactionHeader (StaffID) -> TransactionDetail (TransactionID) -> MsSneaker (SneakerID). Notice the quarter is on TransactionDate (not StaffDOB!) and equals 3.",
                "explanation": [
                    "CREATE VIEW StaffSneakerView AS SELECT DISTINCT — saves the view and removes duplicate Staff + Sneaker pairs (Clara sold Air Force 1 twice in Q3!).",
                    "JOIN chain: MsStaff -> TransactionHeader (StaffID) -> TransactionDetail (TransactionID) -> MsSneaker (SneakerID).",
                    "WHERE QUARTER(th.TransactionDate) = 3 — checks the transaction date (July–September = Q3), NOT StaffDOB!"
                ],
            },
            {
                "num": 6,
                "type": "update",
                "target_table": "MsSneaker",
                "prompt": "Update sneaker data from MsSneaker by increasing its price by 15000 for every sneaker that has been bought with quantity equals to 3.",
                "hints": "(UPDATE)",
                "order_sensitive": False,
                "reference_sql": (
                    "UPDATE MsSneaker ms\n"
                    "JOIN TransactionDetail td ON ms.SneakerID = td.SneakerID\n"
                    "SET ms.SneakerPrice = ms.SneakerPrice + 15000\n"
                    "WHERE td.Quantity = 3"
                ),
                "nudge": "UPDATE MsSneaker ms JOIN TransactionDetail td ON ms.SneakerID = td.SneakerID SET ms.SneakerPrice = ms.SneakerPrice + 15000 WHERE td.Quantity = 3.",
                "explanation": [
                    "UPDATE MsSneaker ms JOIN TransactionDetail td ON ms.SneakerID = td.SneakerID — links sneakers with transaction quantities.",
                    "SET ms.SneakerPrice = ms.SneakerPrice + 15000 — adds 15000 to the existing price.",
                    "WHERE td.Quantity = 3 — targets only sneakers bought with Quantity = 3."
                ],
            },
            {
                "num": 7,
                "type": "delete",
                "target_table": "TransactionHeader",
                "prompt": "Delete transaction data from TransactionHeader for every staff whose StaffAddress contains 'avenue'.",
                "hints": "(DELETE, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "DELETE th\n"
                    "FROM TransactionHeader th\n"
                    "JOIN MsStaff st ON th.StaffID = st.StaffID\n"
                    "WHERE st.StaffAddress LIKE '%avenue%'"
                ),
                "nudge": "Join TransactionHeader (th) with MsStaff (st) on StaffID — NOT MsCustomer! Put th right after DELETE so only TransactionHeader rows get deleted.",
                "explanation": [
                    "DELETE th — deletes matching rows from TransactionHeader (th) only, leaving MsStaff intact.",
                    "FROM TransactionHeader th JOIN MsStaff st ON th.StaffID = st.StaffID — connects transactions to the staff who handled them.",
                    "WHERE st.StaffAddress LIKE '%avenue%' — removes transactions handled by staff whose address contains 'avenue'."
                ],
            },
        ],
    },
    {
        "id": "bookhaven",
        "title": "BookHaven",
        "subtitle": "Bookstore — Full Quiz Dress Rehearsal",
        "difficulty": "Quiz Ready",
        "erd": {
            "tables": [
                {
                    "name": "MsCustomer",
                    "x": 20, "y": 20, "w": 225,
                    "columns": [
                        {"name": "CustomerID", "type": "char(5)", "pk": True},
                        {"name": "CustomerName", "type": "varchar(50)"},
                        {"name": "CustomerGender", "type": "varchar(6)"},
                        {"name": "CustomerAddress", "type": "varchar(100)"},
                        {"name": "CustomerDOB", "type": "date"},
                        {"name": "CustomerPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionHeader",
                    "x": 325, "y": 30, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True},
                        {"name": "CustomerID", "type": "char(5)", "fk": True},
                        {"name": "StaffID", "type": "char(5)", "fk": True},
                        {"name": "TransactionDate", "type": "date"},
                    ],
                },
                {
                    "name": "MsStaff",
                    "x": 640, "y": 20, "w": 225,
                    "columns": [
                        {"name": "StaffID", "type": "char(5)", "pk": True},
                        {"name": "StaffName", "type": "varchar(50)"},
                        {"name": "StaffGender", "type": "varchar(6)"},
                        {"name": "StaffAddress", "type": "varchar(100)"},
                        {"name": "StaffDOB", "type": "date"},
                        {"name": "StaffPhone", "type": "varchar(15)"},
                    ],
                },
                {
                    "name": "TransactionDetail",
                    "x": 325, "y": 230, "w": 235,
                    "columns": [
                        {"name": "TransactionID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "BookID", "type": "char(5)", "pk": True, "fk": True},
                        {"name": "Quantity", "type": "integer(10)"},
                    ],
                },
                {
                    "name": "MsBook",
                    "x": 325, "y": 385, "w": 235,
                    "columns": [
                        {"name": "BookID", "type": "char(5)", "pk": True},
                        {"name": "BookTitle", "type": "varchar(50)"},
                        {"name": "BookPrice", "type": "integer(10)"},
                    ],
                },
            ],
            "relations": [
                {"from": "MsCustomer", "to": "TransactionHeader", "type": "dashed", "dir": "lr"},
                {"from": "MsStaff", "to": "TransactionHeader", "type": "dashed", "dir": "rl"},
                {"from": "TransactionHeader", "to": "TransactionDetail", "type": "solid", "dir": "tb"},
                {"from": "MsBook", "to": "TransactionDetail", "type": "solid", "dir": "bt"},
            ],
        },
        "schema_sql": """
            CREATE TABLE MsCustomer (
                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerName VARCHAR(50) COLLATE NOCASE,
                CustomerGender VARCHAR(6) COLLATE NOCASE,
                CustomerAddress VARCHAR(100) COLLATE NOCASE,
                CustomerDOB DATE COLLATE NOCASE,
                CustomerPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsStaff (
                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                StaffName VARCHAR(50) COLLATE NOCASE,
                StaffGender VARCHAR(6) COLLATE NOCASE,
                StaffAddress VARCHAR(100) COLLATE NOCASE,
                StaffDOB DATE COLLATE NOCASE,
                StaffPhone VARCHAR(15) COLLATE NOCASE
            );
            CREATE TABLE MsBook (
                BookID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                BookTitle VARCHAR(50) COLLATE NOCASE,
                BookPrice INTEGER
            );
            CREATE TABLE TransactionHeader (
                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,
                CustomerID CHAR(5) COLLATE NOCASE,
                StaffID CHAR(5) COLLATE NOCASE,
                TransactionDate DATE COLLATE NOCASE
            );
            CREATE TABLE TransactionDetail (
                TransactionID CHAR(5) COLLATE NOCASE,
                BookID CHAR(5) COLLATE NOCASE,
                Quantity INTEGER,
                PRIMARY KEY (TransactionID, BookID)
            );
        """,
        "seed_sql": """
            INSERT INTO MsCustomer VALUES
            ('CU001', 'Audrey Kusuma', 'Female', '11 Clover Lane', '1992-10-14', '0813550001'),
            ('CU002', 'Gabriel Lim', 'Male', '28 Emerald Hill', '1995-12-03', '0813550002'),
            ('CU003', 'Sienna Halim', 'Female', '64 Maple Hill', '1998-06-21', '0813550003'),
            ('CU004', 'Nathaniel Tan', 'Male', '90 River Lane', '1989-11-09', '0813550004'),
            ('CU005', 'Bella Susanto', 'Female', '45 Silver Court', '2001-03-17', '0813550005'),
            ('CU006', 'Clarissa Ong', 'Female', '77 Birch Drive', '1990-11-28', '0813550006');

            INSERT INTO MsStaff VALUES
            ('ST001', 'Owen Pratama', 'Male', '18 Orchard Road', '1993-02-12', '0852990001'),
            ('ST002', 'Felicia Dewi', 'Female', '53 Sunset Plaza', '1997-07-30', '0852990002'),
            ('ST003', 'Vincent Leo', 'Male', '82 Harbor Road', '1994-09-19', '0852990003'),
            ('ST004', 'Jessica Yap', 'Female', '29 Garden Park', '1996-05-08', '0852990004');

            INSERT INTO MsBook VALUES
            ('BK001', 'Atomic Habits', 145000),
            ('BK002', 'Clean Code', 280000),
            ('BK003', 'The Pragmatic Programmer', 310000),
            ('BK004', 'Deep Work', 135000),
            ('BK005', 'Designing Data-Intensive Apps', 390000),
            ('BK006', 'Database Internals', 325000);

            INSERT INTO TransactionHeader VALUES
            ('TR001', 'CU001', 'ST001', '2024-01-20'),
            ('TR002', 'CU002', 'ST002', '2024-02-15'),
            ('TR003', 'CU003', 'ST003', '2024-03-10'),
            ('TR004', 'CU001', 'ST004', '2024-04-05'),
            ('TR005', 'CU004', 'ST001', '2024-05-18'),
            ('TR006', 'CU006', 'ST002', '2024-06-22'),
            ('TR007', 'CU005', 'ST003', '2024-07-11'),
            ('TR008', 'CU002', 'ST004', '2024-08-03');

            INSERT INTO TransactionDetail VALUES
            ('TR001', 'BK001', 2),
            ('TR001', 'BK002', 1),
            ('TR002', 'BK003', 3),
            ('TR002', 'BK004', 1),
            ('TR003', 'BK005', 2),
            ('TR004', 'BK001', 1),
            ('TR004', 'BK006', 4),
            ('TR005', 'BK002', 2),
            ('TR006', 'BK001', 3),
            ('TR006', 'BK005', 1),
            ('TR007', 'BK004', 5),
            ('TR008', 'BK003', 2);
        """,
        "questions": [
            {
                "num": 1,
                "type": "select",
                "prompt": "Display CustomerName (obtained from adding 'Mrs. ' in the front of CustomerName), CustomerDOB, and CustomerPhone for every female customer born between 1990 and 1998 (inclusive).",
                "hints": "(CONCAT, YEAR, BETWEEN)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    CONCAT('Mrs. ', CustomerName) AS CustomerName,\n"
                    "    CustomerDOB,\n"
                    "    CustomerPhone\n"
                    "FROM MsCustomer\n"
                    "WHERE CustomerGender = 'Female'\n"
                    "  AND YEAR(CustomerDOB) BETWEEN 1990 AND 1998"
                ),
                "nudge": "Use CONCAT('Mrs. ', CustomerName) AS CustomerName and WHERE CustomerGender = 'Female' AND YEAR(CustomerDOB) BETWEEN 1990 AND 1998 (or >= 1990 AND <= 1998).",
                "explanation": [
                    "CONCAT('Mrs. ', CustomerName) AS CustomerName — prepends 'Mrs. ' (with space!) and keeps header CustomerName.",
                    "CustomerDOB, CustomerPhone — displays birth date and phone.",
                    "YEAR(CustomerDOB) BETWEEN 1990 AND 1998 — BETWEEN is inclusive of both endpoints (1990 and 1998)."
                ],
            },
            {
                "num": 2,
                "type": "select",
                "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'READER'), Name (obtained from CustomerName), Gender (obtained from CustomerGender) for every customer whose CustomerAddress contains 'lane'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'LIBRARIAN'), Name (obtained from StaffName), Gender (obtained from StaffGender) for every staff whose StaffAddress contains 'road'.",
                "hints": "(SELECT, REPLACE, UNION, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "SELECT\n"
                    "    REPLACE(CustomerID, 'CU', 'READER') AS ID,\n"
                    "    CustomerName AS Name,\n"
                    "    CustomerGender AS Gender\n"
                    "FROM MsCustomer\n"
                    "WHERE CustomerAddress LIKE '%lane%'\n\n"
                    "UNION\n\n"
                    "SELECT\n"
                    "    REPLACE(StaffID, 'ST', 'LIBRARIAN') AS ID,\n"
                    "    StaffName AS Name,\n"
                    "    StaffGender AS Gender\n"
                    "FROM MsStaff\n"
                    "WHERE StaffAddress LIKE '%road%'"
                ),
                "nudge": "Two SELECT queries joined by UNION with identical headers (ID, Name, Gender). Use ALL CAPS 'READER' and 'LIBRARIAN', and '%lane%' / '%road%'.",
                "explanation": [
                    "REPLACE(CustomerID, 'CU', 'READER') AS ID — swaps CU -> READER.",
                    "WHERE CustomerAddress LIKE '%lane%' — matches addresses containing 'lane'.",
                    "UNION — stacks the two 3-column SELECT queries together.",
                    "REPLACE(StaffID, 'ST', 'LIBRARIAN') AS ID + LIKE '%road%' — handles the staff half."
                ],
            },
            {
                "num": 3,
                "type": "alter",
                "prompt": "Add 'BookISBN' as new column on MsBook table with VARCHAR(20) data type and add a constraint named 'checkBookISBN' on MsBook table to validate BookISBN must start with 'ISBN-'.",
                "hints": "(ALTER TABLE, LIKE)",
                "alter_spec": {
                    "table": "MsBook",
                    "column": "BookISBN",
                    "type_pattern": r"^VARCHAR\s*\(\s*20\s*\)$",
                    "expected_type": "VARCHAR(20)",
                    "constraint_name": "checkBookISBN",
                    "valid_tests": ["ISBN-9780132350884", "ISBN-12345"],
                    "invalid_tests": ["9780132350884", "BOOK-ISBN-123", "ISBN999", ""],
                    "like_tip": "For 'starts with ISBN-', put % ONLY at the end: LIKE 'ISBN-%' (don't forget the dash!).",
                },
                "reference_sql": (
                    "ALTER TABLE MsBook\n"
                    "ADD BookISBN VARCHAR(20);\n\n"
                    "ALTER TABLE MsBook\n"
                    "ADD CONSTRAINT checkBookISBN\n"
                    "CHECK (BookISBN LIKE 'ISBN-%');"
                ),
                "nudge": "Notice the data type is VARCHAR(20) (not 50!) on MsBook. Add constraint checkBookISBN with CHECK (BookISBN LIKE 'ISBN-%').",
                "explanation": [
                    "ALTER TABLE MsBook ADD BookISBN VARCHAR(20); — adds BookISBN with length 20 to MsBook.",
                    "ALTER TABLE MsBook ADD CONSTRAINT checkBookISBN CHECK (BookISBN LIKE 'ISBN-%'); — validates that values start with 'ISBN-'."
                ],
            },
            {
                "num": 4,
                "type": "select",
                "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), BookTitle, BookPrice for transaction which TransactionID is in 'TR002', 'TR006', and 'TR008'. Then sort it based on quantity bought in ascending format.",
                "hints": "(SELECT, LOWER, ORDER BY, IN)",
                "order_sensitive": True,
                "reference_sql": (
                    "SELECT\n"
                    "    LOWER(td.TransactionID) AS TransactionID,\n"
                    "    mb.BookTitle,\n"
                    "    mb.BookPrice\n"
                    "FROM TransactionDetail td\n"
                    "JOIN MsBook mb ON td.BookID = mb.BookID\n"
                    "WHERE td.TransactionID IN ('TR002', 'TR006', 'TR008')\n"
                    "ORDER BY td.Quantity ASC"
                ),
                "nudge": "JOIN TransactionDetail (td) and MsBook (mb) on BookID. Use LOWER(td.TransactionID) AS TransactionID, IN ('TR002', 'TR006', 'TR008'), and ORDER BY td.Quantity ASC.",
                "explanation": [
                    "LOWER(td.TransactionID) AS TransactionID — lowercases the ID and names the column TransactionID.",
                    "JOIN MsBook mb ON td.BookID = mb.BookID — pulls BookTitle and BookPrice.",
                    "WHERE td.TransactionID IN ('TR002', 'TR006', 'TR008') — selects only those 3 transactions.",
                    "ORDER BY td.Quantity ASC — sorts from smallest Quantity to largest."
                ],
            },
            {
                "num": 5,
                "type": "view",
                "view_name": "CustomerBookView",
                "prompt": "Create a view named 'CustomerBookView' to display CustomerName, BookTitle, BookPrice for every customer who has done a transaction and was born in the fourth quarter of the year.",
                "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
                "order_sensitive": False,
                "reference_sql": (
                    "CREATE VIEW CustomerBookView AS\n"
                    "SELECT DISTINCT\n"
                    "    mc.CustomerName,\n"
                    "    mb.BookTitle,\n"
                    "    mb.BookPrice\n"
                    "FROM MsCustomer mc\n"
                    "JOIN TransactionHeader th ON mc.CustomerID = th.CustomerID\n"
                    "JOIN TransactionDetail td ON th.TransactionID = td.TransactionID\n"
                    "JOIN MsBook mb ON td.BookID = mb.BookID\n"
                    "WHERE QUARTER(mc.CustomerDOB) = 4"
                ),
                "nudge": "CREATE VIEW CustomerBookView AS SELECT DISTINCT ... Join all 4 tables (MsCustomer -> TransactionHeader -> TransactionDetail -> MsBook) and filter WHERE QUARTER(mc.CustomerDOB) = 4.",
                "explanation": [
                    "CREATE VIEW CustomerBookView AS SELECT DISTINCT — saves the view and deduplicates (Audrey bought Atomic Habits twice!).",
                    "4-table JOIN chain links MsCustomer through TransactionHeader and TransactionDetail to MsBook.",
                    "WHERE QUARTER(mc.CustomerDOB) = 4 — keeps customers born in Q4 (October, November, December)."
                ],
            },
            {
                "num": 6,
                "type": "update",
                "target_table": "MsBook",
                "prompt": "Update book data from MsBook by increasing its price by 10000 for every book that has been bought with quantity equals to 2.",
                "hints": "(UPDATE)",
                "order_sensitive": False,
                "reference_sql": (
                    "UPDATE MsBook mb\n"
                    "JOIN TransactionDetail td ON mb.BookID = td.BookID\n"
                    "SET mb.BookPrice = mb.BookPrice + 10000\n"
                    "WHERE td.Quantity = 2"
                ),
                "nudge": "UPDATE MsBook mb JOIN TransactionDetail td ON mb.BookID = td.BookID SET mb.BookPrice = mb.BookPrice + 10000 WHERE td.Quantity = 2.",
                "explanation": [
                    "UPDATE MsBook mb JOIN TransactionDetail td ON mb.BookID = td.BookID — joins books with transaction quantities.",
                    "SET mb.BookPrice = mb.BookPrice + 10000 — increases the existing price by 10000.",
                    "WHERE td.Quantity = 2 — applies only to books bought with Quantity = 2."
                ],
            },
            {
                "num": 7,
                "type": "delete",
                "target_table": "TransactionHeader",
                "prompt": "Delete transaction data from TransactionHeader for every customer whose CustomerAddress contains 'hill'.",
                "hints": "(DELETE, LIKE)",
                "order_sensitive": False,
                "reference_sql": (
                    "DELETE th\n"
                    "FROM TransactionHeader th\n"
                    "JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID\n"
                    "WHERE mc.CustomerAddress LIKE '%hill%'"
                ),
                "nudge": "Don't forget th after DELETE! DELETE th FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID WHERE mc.CustomerAddress LIKE '%hill%'.",
                "explanation": [
                    "DELETE th — deletes from TransactionHeader only (not MsCustomer).",
                    "JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID — brings in CustomerAddress.",
                    "WHERE mc.CustomerAddress LIKE '%hill%' — deletes transactions of customers whose address contains 'hill'."
                ],
            },
        ],
    },
]

CASES_BY_ID = {c["id"]: c for c in CASES}


# ==============================================================================
# MYSQL-COMPATIBLE SQLITE ENGINE
# ==============================================================================

MONTH_NAMES = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]
DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def _parse_date(val):
    if val is None:
        return None
    s = str(val).strip()
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%Y-%m-%d %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            pass
    return None


def create_db(case):
    conn = sqlite3.connect(":memory:")

    def fn_concat(*args):
        if any(a is None for a in args):
            return None
        return "".join(str(a) for a in args)

    def fn_year(d):
        dt = _parse_date(d)
        return dt.year if dt else None

    def fn_month(d):
        dt = _parse_date(d)
        return dt.month if dt else None

    def fn_day(d):
        dt = _parse_date(d)
        return dt.day if dt else None

    def fn_quarter(d):
        dt = _parse_date(d)
        return ((dt.month - 1) // 3 + 1) if dt else None

    def fn_monthname(d):
        dt = _parse_date(d)
        return MONTH_NAMES[dt.month] if dt else None

    def fn_dayname(d):
        dt = _parse_date(d)
        return DAY_NAMES[dt.weekday()] if dt else None

    def fn_datediff(d1, d2):
        dt1, dt2 = _parse_date(d1), _parse_date(d2)
        return (dt1 - dt2).days if (dt1 and dt2) else None

    def fn_left(s, n):
        return None if (s is None or n is None) else str(s)[: int(n)]

    def fn_right(s, n):
        if s is None or n is None:
            return None
        n = int(n)
        return "" if n <= 0 else str(s)[-n:]

    def fn_reverse(s):
        return None if s is None else str(s)[::-1]

    def fn_locate(sub, s):
        if sub is None or s is None:
            return None
        idx = str(s).lower().find(str(sub).lower())
        return idx + 1 if idx >= 0 else 0

    conn.create_function("CONCAT", -1, fn_concat)
    conn.create_function("YEAR", 1, fn_year)
    conn.create_function("MONTH", 1, fn_month)
    conn.create_function("DAY", 1, fn_day)
    conn.create_function("QUARTER", 1, fn_quarter)
    conn.create_function("MONTHNAME", 1, fn_monthname)
    conn.create_function("DAYNAME", 1, fn_dayname)
    conn.create_function("DATEDIFF", 2, fn_datediff)
    conn.create_function("LEFT", 2, fn_left)
    conn.create_function("RIGHT", 2, fn_right)
    conn.create_function("REVERSE", 1, fn_reverse)
    conn.create_function("LOCATE", 2, fn_locate)
    conn.create_function("CHAR_LENGTH", 1, lambda s: None if s is None else len(str(s)))

    conn.executescript(case["schema_sql"])
    conn.executescript(case["seed_sql"])
    return conn


def strip_sql_comments(sql):
    sql = re.sub(r"--[^\n]*", "", sql)
    sql = re.sub(r"/\*.*?\*/", "", sql, flags=re.S)
    return sql.strip()


def split_statements(sql):
    """Split SQL into statements by semicolon, ignoring semicolons inside quotes."""
    stmts = []
    cur = []
    in_single = False
    in_double = False
    i = 0
    while i < len(sql):
        ch = sql[i]
        if ch == "'" and not in_double:
            in_single = not in_single
            cur.append(ch)
        elif ch == '"' and not in_single:
            in_double = not in_double
            cur.append(ch)
        elif ch == ";" and not in_single and not in_double:
            s = "".join(cur).strip()
            if s:
                stmts.append(s)
            cur = []
        else:
            cur.append(ch)
        i += 1
    tail = "".join(cur).strip()
    if tail:
        stmts.append(tail)
    return stmts


def _extract_table_aliases(from_join_clause):
    """Return list of (table_name, alias_or_table_name) from a FROM/JOIN chain."""
    pattern = re.compile(
        r"\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?(?!ON\b|JOIN\b|INNER\b|LEFT\b|RIGHT\b|SET\b|WHERE\b|ORDER\b|GROUP\b|UNION\b)([A-Za-z_][A-Za-z0-9_]*))?",
        re.IGNORECASE,
    )
    found = []
    for m in pattern.finditer(from_join_clause):
        tbl = m.group(1)
        alias = m.group(2) or tbl
        found.append((tbl, alias))
    return found


def rewrite_mysql_dml(stmt):
    """
    Translate MySQL multi-table UPDATE ... JOIN ... SET ... WHERE ...
    and MySQL multi-table DELETE alias FROM ... JOIN ... WHERE ...
    into SQLite-compatible SQL.
    Returns (rewritten_sql, targeted_table_or_None, friendly_error_or_None).
    """
    s = stmt.strip()

    # --- Detect common beginner mistake: DELETE FROM table alias JOIN ... (missing alias after DELETE) ---
    if re.match(r"^DELETE\s+FROM\s+", s, re.IGNORECASE) and re.search(r"\bJOIN\b", s, re.IGNORECASE):
        # Only flag if JOIN is at top-level (not inside a subquery like WHERE x IN (SELECT ... JOIN ...))
        before_where = re.split(r"\bWHERE\b", s, maxsplit=1, flags=re.IGNORECASE)[0]
        if re.search(r"\bJOIN\b", before_where, re.IGNORECASE):
            return (
                None,
                None,
                "When using DELETE with JOIN, you must put the table nickname right after DELETE! Example: DELETE th FROM TransactionHeader th JOIN ...",
            )

    # --- MySQL multi-table DELETE: DELETE <target> FROM <from_join> [WHERE <cond>] ---
    m_del = re.match(
        r"^DELETE\s+([A-Za-z_][A-Za-z0-9_]*)\s+FROM\s+(.+)$",
        s,
        re.IGNORECASE | re.DOTALL,
    )
    if m_del:
        target_ref = m_del.group(1)
        rest = m_del.group(2).strip()
        m_where = re.split(r"\bWHERE\b", rest, maxsplit=1, flags=re.IGNORECASE)
        from_join = m_where[0].strip()
        where_part = m_where[1].strip() if len(m_where) > 1 else ""
        tables = _extract_table_aliases("FROM " + from_join)
        target_table = None
        target_alias = None
        for tbl, alias in tables:
            if target_ref.lower() in (alias.lower(), tbl.lower()):
                target_table = tbl
                target_alias = alias
                break
        if not target_table:
            return (
                None,
                None,
                f"In 'DELETE {target_ref} FROM ...', '{target_ref}' doesn't match any table or nickname in your FROM / JOIN clause.",
            )
        sub_where = f" WHERE {where_part}" if where_part else ""
        rewritten = f"DELETE FROM {target_table} WHERE rowid IN (SELECT {target_alias}.rowid FROM {from_join}{sub_where})"
        return rewritten, target_table, None

    # --- MySQL multi-table UPDATE: UPDATE <tables_with_join> SET <set_clause> [WHERE <cond>] ---
    m_upd = re.match(
        r"^UPDATE\s+(.+?)\s+SET\s+(.+)$",
        s,
        re.IGNORECASE | re.DOTALL,
    )
    if m_upd:
        tables_part = m_upd.group(1).strip()
        set_and_where = m_upd.group(2).strip()
        if re.search(r"\bJOIN\b", tables_part, re.IGNORECASE):
            m_where = re.split(r"\bWHERE\b", set_and_where, maxsplit=1, flags=re.IGNORECASE)
            set_part = m_where[0].strip()
            where_part = m_where[1].strip() if len(m_where) > 1 else ""
            tables = _extract_table_aliases("FROM " + tables_part)
            if not tables:
                return None, None, "Could not identify the table to update."
            target_table, target_alias = tables[0]
            # Strip target alias/table prefix from SET clause (e.g. mc.CoffeePrice -> CoffeePrice)
            clean_set = re.sub(
                rf"\b(?:{re.escape(target_alias)}|{re.escape(target_table)})\.",
                "",
                set_part,
                flags=re.IGNORECASE,
            )
            sub_where = f" WHERE {where_part}" if where_part else ""
            rewritten = (
                f"UPDATE {target_table} SET {clean_set} "
                f"WHERE rowid IN (SELECT {target_alias}.rowid FROM {tables_part}{sub_where})"
            )
            return rewritten, target_table, None

    return s, None, None


def translate_sqlite_error(err_msg, user_sql):
    """Turn raw SQLite error messages into friendly, beginner-focused explanations."""
    low = err_msg.lower()

    m = re.search(r"no such column:\s*(.+)", err_msg, re.IGNORECASE)
    if m:
        col = m.group(1).strip()
        return (
            f"Column `{col}` was not found. Double-check the exact spelling in the ERD diagram, "
            f"or make sure you `JOIN`ed the table that owns `{col}`!"
        )

    m = re.search(r"ambiguous column name:\s*(.+)", err_msg, re.IGNORECASE)
    if m:
        col = m.group(1).strip()
        return (
            f"Ambiguous column `{col}`! More than one joined table has a column named `{col}`. "
            f"Put the table nickname in front of it (for example `td.{col}` or `th.{col}`)."
        )

    m = re.search(r"no such table:\s*(.+)", err_msg, re.IGNORECASE)
    if m:
        tbl = m.group(1).strip()
        return (
            f"Table `{tbl}` does not exist. Check the orange table headers in the ERD diagram for exact spelling "
            f"(for example `MsCustomer`, `TransactionHeader`, `TransactionDetail`)."
        )

    m = re.search(r"no such function:\s*(.+)", err_msg, re.IGNORECASE)
    if m:
        fn = m.group(1).strip()
        return f"Function `{fn}` is not recognized. Check the hint keywords in parentheses for the exact function name!"

    if "do not have the same number of result columns" in low:
        return (
            "Your `UNION` queries have a different number of columns! "
            "Golden rule of `UNION`: both `SELECT` queries MUST select the exact same number of columns."
        )

    if re.search(r",\s*FROM\b", user_sql, re.IGNORECASE):
        return (
            "Extra comma right before `FROM`! Remove the comma after the last column in your `SELECT` list."
        )

    if re.search(r";\s*UNION\b", user_sql, re.IGNORECASE):
        return (
            "Don't put a semicolon `;` before `UNION`! A semicolon ends the first query instead of combining them."
        )

    if "near \"set\"" in low and re.search(r"\bUPDATE\b", user_sql, re.IGNORECASE):
        return (
            "Syntax error near `SET`. Remember in MySQL: `JOIN` goes BEFORE `SET` — "
            "`UPDATE Table1 a JOIN Table2 b ON ... SET ... WHERE ...`."
        )

    if "syntax error" in low:
        return (
            f"SQL syntax error ({err_msg}). Check for missing commas between columns, unclosed quotes `'...'`, "
            f"missing `ON` after `JOIN`, or clauses out of order (`SELECT` -> `FROM` -> `JOIN` -> `WHERE` -> `ORDER BY`)."
        )

    return f"SQL Error: {err_msg}"


# ==============================================================================
# GRADING & SMART MISTAKE ANALYZER
# ==============================================================================

def query_to_table(cursor):
    cols = [d[0] for d in (cursor.description or [])]
    rows = [[("" if v is None else v) for v in r] for r in cursor.fetchall()]
    return {"columns": cols, "rows": rows}


def get_expected_table(case, q):
    if q["type"] == "alter":
        return None
    conn = create_db(case)
    try:
        cur = conn.cursor()
        if q["type"] == "select":
            cur.execute(q["reference_sql"])
            return query_to_table(cur)
        elif q["type"] == "view":
            cur.execute(q["reference_sql"])
            cur.execute(f"SELECT * FROM {q['view_name']}")
            return query_to_table(cur)
        elif q["type"] in ("update", "delete"):
            rewritten, _, err = rewrite_mysql_dml(q["reference_sql"])
            if err:
                raise RuntimeError(err)
            cur.execute(rewritten)
            cur.execute(f"SELECT * FROM {q['target_table']}")
            return query_to_table(cur)
    finally:
        conn.close()


def compare_tables(expected, actual, order_sensitive=False, q=None, user_sql=""):
    """Compare actual vs expected tables, returning (score 0..100, list of mistake explanations)."""
    mistakes = []
    exp_cols = expected["columns"]
    act_cols = actual["columns"]
    exp_rows = [[str(c) for c in r] for r in expected["rows"]]
    act_rows = [[str(c) for c in r] for r in actual["rows"]]

    # 1. Column header check (20 pts)
    col_score = 0
    if len(act_cols) != len(exp_cols):
        mistakes.append(
            f"Wrong number of columns: expected {len(exp_cols)} ({', '.join(exp_cols)}), "
            f"but your query returned {len(act_cols)} ({', '.join(act_cols)})."
        )
        # Check if user accidentally included ORDER BY column in SELECT
        if q and q["num"] == 4 and len(act_cols) > len(exp_cols):
            mistakes.append(
                "Tip: You can sort by a column in `ORDER BY` WITHOUT listing it in `SELECT`!"
            )
    else:
        exact_col_matches = sum(1 for e, a in zip(exp_cols, act_cols) if e == a)
        ci_col_matches = sum(1 for e, a in zip(exp_cols, act_cols) if e.lower() == a.lower())
        col_score = round(20 * exact_col_matches / len(exp_cols))
        for idx, (e, a) in enumerate(zip(exp_cols, act_cols), start=1):
            if e != a:
                if e.lower() == a.lower():
                    mistakes.append(
                        f"Column #{idx} header capitalization mismatch: expected `{e}`, got `{a}`. Use `AS {e}`."
                    )
                elif "(" in a or ")" in a:
                    mistakes.append(
                        f"Column #{idx} is missing an alias! Your header came out as `{a}` instead of `{e}`. "
                        f"Add `AS {e}` right after the function."
                    )
                else:
                    mistakes.append(
                        f"Column #{idx} header should be `{e}`, but got `{a}`. Add or fix `AS {e}`."
                    )
        if exact_col_matches < len(exp_cols) and ci_col_matches == len(exp_cols):
            col_score = max(col_score, 12)

    # If column count differs, stop detailed cell diff
    if len(act_cols) != len(exp_cols):
        return max(0, min(100, col_score)), mistakes

    # 2. Row & cell comparison (80 pts)
    exp_tuples = [tuple(r) for r in exp_rows]
    act_tuples = [tuple(r) for r in act_rows]

    # Exact match check
    if order_sensitive:
        if exp_tuples == act_tuples and col_score == 20:
            return 100, []
    else:
        if sorted(exp_tuples) == sorted(act_tuples) and col_score == 20:
            return 100, []

    # Check if rows are identical except for ORDER
    if order_sensitive and sorted(exp_tuples) == sorted(act_tuples):
        mistakes.append(
            "You got the exact right rows, just in the wrong order! "
            "Check your `ORDER BY` column and direction (`ASC` = ascending / smallest first, `DESC` = descending / largest first)."
        )
        return min(99, col_score + 68), mistakes

    # Check if user forgot DISTINCT (deduplicated actual == expected)
    if len(act_tuples) > len(exp_tuples):
        dedup_act = list(dict.fromkeys(act_tuples))
        if sorted(dedup_act) == sorted(exp_tuples):
            mistakes.append(
                f"Duplicate rows found! Expected {len(exp_tuples)} unique rows, got {len(act_tuples)}. "
                f"Add `DISTINCT` right after `SELECT` (`SELECT DISTINCT ...`)."
            )
            return min(99, col_score + 55), mistakes

    # Check if same row count — inspect cell-level diffs (case / spaces / prefix)
    if len(act_tuples) == len(exp_tuples) and len(exp_tuples) > 0:
        exp_cmp = exp_tuples if order_sensitive else sorted(exp_tuples, key=lambda r: tuple(c.lower() for c in r))
        act_cmp = act_tuples if order_sensitive else sorted(act_tuples, key=lambda r: tuple(c.lower() for c in r))

        exp_ci = [tuple(c.lower() for c in r) for r in exp_cmp]
        act_ci = [tuple(c.lower() for c in r) for r in act_cmp]

        if exp_ci == act_ci:
            # Find first case difference to show exact example!
            for er, ar in zip(exp_cmp, act_cmp):
                for col_name, ec, ac in zip(exp_cols, er, ar):
                    if ec != ac:
                        mistakes.append(
                            f"Capitalization mismatch in `{col_name}`! Your query produced `'{ac}'` instead of `'{ec}'`. "
                            f"Remember: text inside single quotes `'...'` is output literally (or check `LOWER()` / `UPPER()`)."
                        )
                        break
                if mistakes:
                    break
            # Compute realistic partial score (like 76/100!)
            total_cells = len(exp_cmp) * len(exp_cols)
            exact_cells = sum(
                1 for er, ar in zip(exp_cmp, act_cmp) for ec, ac in zip(er, ar) if ec == ac
            )
            row_score = round(50 + 30 * (exact_cells / total_cells))
            return min(95, col_score + row_score), mistakes

        # Check whitespace-only mismatch (e.g. 'Mr.Liam' vs 'Mr. Liam')
        exp_nospace = [tuple(c.replace(" ", "").lower() for c in r) for r in exp_cmp]
        act_nospace = [tuple(c.replace(" ", "").lower() for c in r) for r in act_cmp]
        if exp_nospace == act_nospace:
            for er, ar in zip(exp_cmp, act_cmp):
                for col_name, ec, ac in zip(exp_cols, er, ar):
                    if ec != ac:
                        mistakes.append(
                            f"Spacing mismatch in `{col_name}`! Your query produced `'{ac}'` instead of `'{ec}'`. "
                            f"Check for a missing or extra space inside your quotes (e.g. `'Mr. '` needs a trailing space!)."
                        )
                        break
                if mistakes:
                    break
            return min(90, col_score + 56), mistakes

    # General row-by-row overlap score
    exp_set = list(exp_tuples)
    matched = 0
    remaining_exp = list(exp_tuples)
    for r in act_tuples:
        if r in remaining_exp:
            matched += 1
            remaining_exp.remove(r)

    if len(act_tuples) == 0 and len(exp_tuples) > 0:
        mistakes.append(
            f"Your query returned 0 rows, but expected {len(exp_tuples)} rows. "
            f"Check your `WHERE` condition (for example: wrong column value, `LIKE` missing `%`, or wrong comparison sign)."
        )
        return col_score, mistakes

    if len(act_tuples) != len(exp_tuples):
        mistakes.append(
            f"Row count mismatch: expected {len(exp_tuples)} rows, but got {len(act_tuples)} rows."
        )
        if q and q["type"] == "delete" and len(act_tuples) == 0:
            mistakes.append("Careful! It looks like ALL rows were deleted—did you forget your `WHERE` clause?")
        elif q and q["type"] == "select" and "LIKE" in q.get("hints", ""):
            mistakes.append(
                "Double-check your `LIKE` wildcards: `'abc%'` = starts with, `'%abc'` = ends with, `'%abc%'` = contains."
            )
        elif q and q["num"] == 1:
            mistakes.append(
                "Double-check your date/gender filter: watch `<` vs `<=` and `>` vs `>=`, and check `CustomerGender` / `StaffGender`."
            )
    else:
        # Same row count, different values
        for er, ar in zip(exp_tuples, act_tuples):
            if er != ar:
                diffs = [
                    f"`{c}`: got `{a}`, expected `{e}`"
                    for c, e, a in zip(exp_cols, er, ar)
                    if e != a
                ]
                if diffs:
                    mistakes.append("Value mismatch — e.g. " + "; ".join(diffs[:2]) + ".")
                    break
        if q and q["type"] == "update":
            mistakes.append(
                "Check your `SET` formula (e.g. `Price = Price + 500`, NOT `Price = 500`) and make sure your `WHERE` condition targets the exact right `Quantity`!"
            )

    denom = max(len(exp_tuples), len(act_tuples), 1)
    row_score = round(80 * (matched / denom))
    if order_sensitive and matched == len(exp_tuples) and len(act_tuples) == len(exp_tuples):
        row_score = min(row_score, 70)
    total = max(0, min(99, col_score + row_score))
    return total, mistakes


def grade_alter_question(case, q, user_sql):
    """Parse and genuinely test ALTER TABLE ADD column + ADD CONSTRAINT CHECK."""
    spec = q["alter_spec"]
    cleaned = strip_sql_comments(user_sql)
    stmts = split_statements(cleaned)
    mistakes = []

    if not stmts:
        return 0, ["Please write an `ALTER TABLE` statement first!"]

    # Also support two ALTER TABLE statements written without a semicolon between them
    expanded = []
    for st in stmts:
        parts = re.split(r"(?i)(?=\bALTER\s+TABLE\b)", st)
        for p in parts:
            if p.strip():
                expanded.append(p.strip())
    stmts = expanded

    found_tables = []
    added_col = None
    added_type = None
    constraint_name = None
    check_expr = None

    for st in stmts:
        m_tbl = re.match(r"^ALTER\s+TABLE\s+([A-Za-z_][A-Za-z0-9_]*)\s+(.+)$", st, re.IGNORECASE | re.DOTALL)
        if not m_tbl:
            mistakes.append(f"Expected `ALTER TABLE {spec['table']} ...`, but got: `{st[:60]}`.")
            continue
        tbl = m_tbl.group(1)
        body = m_tbl.group(2).strip()
        found_tables.append(tbl)

        # Look for ADD CONSTRAINT <name> CHECK (<expr>) or inline CONSTRAINT <name> CHECK (<expr>)
        m_chk = re.search(
            r"(?:ADD\s+)?CONSTRAINT\s+([A-Za-z_][A-Za-z0-9_]*)\s+CHECK\s*\((.+)\)\s*$",
            body,
            re.IGNORECASE | re.DOTALL,
        )
        if m_chk:
            constraint_name = m_chk.group(1)
            check_expr = m_chk.group(2).strip()
            # Remove the constraint part to see if a column was ALSO added in the same statement
            body_before_chk = body[: m_chk.start()].strip().rstrip(",").strip()
            if body_before_chk:
                m_col = re.match(
                    r"^ADD\s+(?:COLUMN\s+)?([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z0-9_]+\s*(?:\(\s*\d+\s*\))?)$",
                    body_before_chk,
                    re.IGNORECASE,
                )
                if m_col:
                    added_col = m_col.group(1)
                    added_type = m_col.group(2).strip()
            continue

        # Look for unnamed CHECK(...)
        m_unchk = re.search(r"CHECK\s*\((.+)\)\s*$", body, re.IGNORECASE | re.DOTALL)
        if m_unchk:
            check_expr = m_unchk.group(1).strip()
            mistakes.append(
                f"You wrote `CHECK (...)` without naming the constraint! Add `CONSTRAINT {spec['constraint_name']}` before `CHECK`."
            )
            continue

        # Look for ADD [COLUMN] <col> <type>
        m_col = re.match(
            r"^ADD\s+(?:COLUMN\s+)?([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z0-9_]+\s*(?:\(\s*\d+\s*\))?)$",
            body,
            re.IGNORECASE,
        )
        if m_col:
            added_col = m_col.group(1)
            added_type = m_col.group(2).strip()
        else:
            mistakes.append(
                f"Could not understand `ALTER TABLE` clause: `{body[:80]}`. "
                f"Use `ADD {spec['column']} {spec['expected_type']}` and `ADD CONSTRAINT {spec['constraint_name']} CHECK (...)`."
            )

    score = 0

    # 1. Target table (20 pts)
    if found_tables and all(t.lower() == spec["table"].lower() for t in found_tables):
        score += 20
    elif found_tables:
        wrong = [t for t in found_tables if t.lower() != spec["table"].lower()]
        mistakes.append(f"Wrong table name `{wrong[0]}` — this question asks to alter **`{spec['table']}`**.")

    # 2. Column name & type (30 pts)
    if added_col:
        if added_col == spec["column"]:
            score += 15
        elif added_col.lower() == spec["column"].lower():
            score += 10
            mistakes.append(
                f"Column name capitalization mismatch: got `{added_col}`, expected exact casing `{spec['column']}`."
            )
        else:
            mistakes.append(f"Wrong column name `{added_col}` — expected `{spec['column']}`.")

        if added_type and re.match(spec["type_pattern"], added_type, re.IGNORECASE):
            score += 15
        else:
            mistakes.append(
                f"Wrong data type `{added_type}` — the question specifies **`{spec['expected_type']}`**."
            )
    else:
        mistakes.append(
            f"Missing the new column! Add `ALTER TABLE {spec['table']} ADD {spec['column']} {spec['expected_type']};`."
        )

    # 3. Constraint name (20 pts)
    if constraint_name:
        if constraint_name == spec["constraint_name"]:
            score += 20
        elif constraint_name.lower() == spec["constraint_name"].lower():
            score += 12
            mistakes.append(
                f"Constraint name capitalization mismatch: got `{constraint_name}`, expected exact casing `{spec['constraint_name']}`."
            )
        else:
            mistakes.append(
                f"Wrong constraint name `{constraint_name}` — expected **`{spec['constraint_name']}`**."
            )
    else:
        mistakes.append(
            f"Missing the constraint `{spec['constraint_name']}`! Add `ALTER TABLE {spec['table']} ADD CONSTRAINT {spec['constraint_name']} CHECK (...)`."
        )

    # 4. Actually test CHECK expression in SQLite against valid & invalid values (30 pts)
    if check_expr:
        conn = create_db(case)
        try:
            col_ident = added_col or spec["column"]
            valid_ok = True
            invalid_ok = True
            for val in spec["valid_tests"]:
                row = conn.execute(
                    f"SELECT CASE WHEN ({check_expr}) THEN 1 ELSE 0 END FROM (SELECT ? AS {col_ident})",
                    (val,),
                ).fetchone()
                if not row or row[0] != 1:
                    valid_ok = False
                    mistakes.append(
                        f"Your CHECK rule rejected a VALID value `'{val}'`! {spec['like_tip']}"
                    )
                    break
            for val in spec["invalid_tests"]:
                row = conn.execute(
                    f"SELECT CASE WHEN ({check_expr}) THEN 1 ELSE 0 END FROM (SELECT ? AS {col_ident})",
                    (val,),
                ).fetchone()
                if row and row[0] == 1:
                    invalid_ok = False
                    mistakes.append(
                        f"Your CHECK rule wrongly ALLOWED an INVALID value `'{val}'`! {spec['like_tip']}"
                    )
                    break
            if valid_ok and invalid_ok:
                score += 30
            elif valid_ok or invalid_ok:
                score += 12
        except sqlite3.Error as e:
            mistakes.append(f"Error inside your CHECK expression: {translate_sqlite_error(str(e), user_sql)}")
        finally:
            conn.close()
    else:
        mistakes.append(f"Missing `CHECK (...)` rule. {spec['like_tip']}")

    if score == 100:
        mistakes = []
    return score, mistakes


def evaluate_query(case_id, q_num, user_sql):
    case = CASES_BY_ID.get(case_id)
    if not case:
        return {"error": "Unknown case ID."}
    q = next((x for x in case["questions"] if x["num"] == q_num), None)
    if not q:
        return {"error": "Unknown question number."}

    cleaned = strip_sql_comments(user_sql or "")
    if not cleaned:
        return {
            "score": 0,
            "result": None,
            "error": None,
            "mistakes": ["Your query box is empty! Type your SQL query and click Run Query."],
        }

    # Special handler for ALTER TABLE questions
    if q["type"] == "alter":
        score, mistakes = grade_alter_question(case, q, user_sql)
        status_table = {
            "columns": ["Check", "Status"],
            "rows": [
                ["ALTER TABLE & Constraint", "Passed (100/100)" if score == 100 else f"Needs Fix ({score}/100)"],
            ],
        }
        return {"score": score, "result": status_table, "error": None, "mistakes": mistakes}

    expected = get_expected_table(case, q)
    conn = create_db(case)
    try:
        cur = conn.cursor()
        stmts = split_statements(cleaned)
        if not stmts:
            return {"score": 0, "result": None, "error": None, "mistakes": ["Please enter a valid SQL statement."]}

        if q["type"] == "select":
            if len(stmts) > 1:
                if re.search(r"\bUNION\b", cleaned, re.IGNORECASE):
                    return {
                        "score": 0,
                        "result": None,
                        "error": "Semicolon before UNION",
                        "mistakes": [
                            "Don't put a semicolon `;` between the two `SELECT` statements in a `UNION`! Remove the middle `;`."
                        ],
                    }
            cur.execute(stmts[0])
            actual = query_to_table(cur)
            score, mistakes = compare_tables(
                expected, actual, order_sensitive=q.get("order_sensitive", False), q=q, user_sql=user_sql
            )
            return {"score": score, "result": actual, "error": None, "mistakes": mistakes}

        elif q["type"] == "view":
            m_view = re.match(r"^CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+([A-Za-z_][A-Za-z0-9_]*)\s+AS\s+", stmts[0], re.IGNORECASE)
            if not m_view:
                return {
                    "score": 0,
                    "result": None,
                    "error": "Missing CREATE VIEW",
                    "mistakes": [
                        f"This question asks you to create a view! Start your query with `CREATE VIEW {q['view_name']} AS SELECT ...`"
                    ],
                }
            actual_view_name = m_view.group(1)
            sql_to_run = re.sub(r"^CREATE\s+OR\s+REPLACE\s+VIEW\b", "CREATE VIEW", stmts[0], flags=re.IGNORECASE)
            cur.execute(sql_to_run)
            cur.execute(f"SELECT * FROM {actual_view_name}")
            actual = query_to_table(cur)
            score, mistakes = compare_tables(
                expected, actual, order_sensitive=q.get("order_sensitive", False), q=q, user_sql=user_sql
            )
            if actual_view_name != q["view_name"]:
                mistakes.insert(
                    0,
                    f"View name mismatch: you named it `{actual_view_name}`, but the question asks for **`{q['view_name']}`** (exact capitalization!).",
                )
                score = min(score, 75)
            return {"score": score, "result": actual, "error": None, "mistakes": mistakes}

        elif q["type"] in ("update", "delete"):
            if q["type"] == "update" and not re.match(r"^UPDATE\b", stmts[0], re.IGNORECASE):
                return {
                    "score": 0,
                    "result": None,
                    "error": "Expected UPDATE statement",
                    "mistakes": [f"This question asks you to update data. Start with `UPDATE {q['target_table']} ...`."],
                }
            if q["type"] == "delete" and not re.match(r"^DELETE\b", stmts[0], re.IGNORECASE):
                return {
                    "score": 0,
                    "result": None,
                    "error": "Expected DELETE statement",
                    "mistakes": [f"This question asks you to delete data. Start with `DELETE th FROM {q['target_table']} th ...`."],
                }

            rewritten, targeted_tbl, friendly_err = rewrite_mysql_dml(stmts[0])
            if friendly_err:
                return {"score": 0, "result": None, "error": "Syntax Error", "mistakes": [friendly_err]}

            cur.execute(rewritten)
            cur.execute(f"SELECT * FROM {q['target_table']}")
            actual = query_to_table(cur)
            score, mistakes = compare_tables(expected, actual, order_sensitive=False, q=q, user_sql=user_sql)

            if targeted_tbl and targeted_tbl.lower() != q["target_table"].lower():
                mistakes.insert(
                    0,
                    f"You targeted `{targeted_tbl}` instead of **`{q['target_table']}`**! "
                    f"Make sure your `DELETE` / `UPDATE` modifies `{q['target_table']}`.",
                )
                score = min(score, 20)

            return {"score": score, "result": actual, "error": None, "mistakes": mistakes}

    except sqlite3.Error as e:
        return {
            "score": 0,
            "result": None,
            "error": str(e),
            "mistakes": [translate_sqlite_error(str(e), user_sql)],
        }
    finally:
        conn.close()


def get_case_payload(case_id):
    case = CASES_BY_ID[case_id]
    conn = create_db(case)
    raw_tables = {}
    try:
        for t in case["erd"]["tables"]:
            cur = conn.execute(f"SELECT * FROM {t['name']}")
            raw_tables[t["name"]] = query_to_table(cur)
    finally:
        conn.close()

    questions_out = []
    for q in case["questions"]:
        questions_out.append({
            "num": q["num"],
            "type": q["type"],
            "prompt": q["prompt"],
            "hints": q["hints"],
            "expected": get_expected_table(case, q),
            "nudge": q["nudge"],
            "reference_sql": q["reference_sql"],
            "explanation": q["explanation"],
        })

    return {
        "id": case["id"],
        "title": case["title"],
        "subtitle": case["subtitle"],
        "difficulty": case["difficulty"],
        "erd": case["erd"],
        "questions": questions_out,
        "raw_tables": raw_tables,
        "all_cases": [
            {"id": c["id"], "title": c["title"], "subtitle": c["subtitle"], "difficulty": c["difficulty"]}
            for c in CASES
        ],
    }


# ==============================================================================
# HTTP SERVER
# ==============================================================================

class QuizHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/case":
            qs = urllib.parse.parse_qs(parsed.query)
            case_id = qs.get("id", [CASES[0]["id"]])[0]
            if case_id not in CASES_BY_ID:
                self._send_json({"error": "Case not found"}, 404)
                return
            self._send_json(get_case_payload(case_id))
            return
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/run":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length).decode("utf-8")
            try:
                payload = json.loads(raw)
                res = evaluate_query(
                    payload.get("case_id", CASES[0]["id"]),
                    int(payload.get("question_num", 1)),
                    payload.get("sql", ""),
                )
                self._send_json(res)
            except Exception as e:
                self._send_json({"score": 0, "error": str(e), "mistakes": [f"Server error: {e}"]}, 500)
            return
        self._send_json({"error": "Not found"}, 404)

    def log_message(self, format, *args):
        pass  # Keep console clean


if __name__ == "__main__":
    import socket

    def get_lan_ip():
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            s.close()
            return ip
        except Exception:
            return "127.0.0.1"

    lan_ip = get_lan_ip()
    server = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), QuizHandler)
    print(f"SQL Quiz Practice running:")
    print(f"  This PC:    http://127.0.0.1:{PORT}")
    print(f"  Same Wi-Fi: http://{lan_ip}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
