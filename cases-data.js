window.QUIZ_CASES = [
  {
    "id": "brewbucks",
    "title": "BrewBucks",
    "subtitle": "Coffee Shop \u2014 Direct Mirror of Quiz Format",
    "difficulty": "Beginner",
    "erd": {
      "tables": [
        {
          "name": "MsCustomer",
          "x": 20,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "CustomerID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerName",
              "type": "varchar(50)"
            },
            {
              "name": "CustomerGender",
              "type": "varchar(6)"
            },
            {
              "name": "CustomerAddress",
              "type": "varchar(100)"
            },
            {
              "name": "CustomerDOB",
              "type": "date"
            },
            {
              "name": "CustomerPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionHeader",
          "x": 325,
          "y": 30,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "StaffID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "TransactionDate",
              "type": "date"
            }
          ]
        },
        {
          "name": "MsStaff",
          "x": 640,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "StaffID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "StaffName",
              "type": "varchar(50)"
            },
            {
              "name": "StaffGender",
              "type": "varchar(6)"
            },
            {
              "name": "StaffAddress",
              "type": "varchar(100)"
            },
            {
              "name": "StaffDOB",
              "type": "date"
            },
            {
              "name": "StaffPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionDetail",
          "x": 325,
          "y": 230,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "CoffeeID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "Quantity",
              "type": "integer(10)"
            }
          ]
        },
        {
          "name": "MsCoffee",
          "x": 325,
          "y": 385,
          "w": 235,
          "columns": [
            {
              "name": "CoffeeID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CoffeeName",
              "type": "varchar(50)"
            },
            {
              "name": "CoffeePrice",
              "type": "integer(10)"
            }
          ]
        }
      ],
      "relations": [
        {
          "from": "MsCustomer",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "lr"
        },
        {
          "from": "MsStaff",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "rl"
        },
        {
          "from": "TransactionHeader",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "tb"
        },
        {
          "from": "MsCoffee",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "bt"
        }
      ]
    },
    "schema_sql": "\n            CREATE TABLE MsCustomer (\n                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerName VARCHAR(50) COLLATE NOCASE,\n                CustomerGender VARCHAR(6) COLLATE NOCASE,\n                CustomerAddress VARCHAR(100) COLLATE NOCASE,\n                CustomerDOB DATE COLLATE NOCASE,\n                CustomerPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsStaff (\n                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                StaffName VARCHAR(50) COLLATE NOCASE,\n                StaffGender VARCHAR(6) COLLATE NOCASE,\n                StaffAddress VARCHAR(100) COLLATE NOCASE,\n                StaffDOB DATE COLLATE NOCASE,\n                StaffPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsCoffee (\n                CoffeeID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CoffeeName VARCHAR(50) COLLATE NOCASE,\n                CoffeePrice INTEGER\n            );\n            CREATE TABLE TransactionHeader (\n                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerID CHAR(5) COLLATE NOCASE,\n                StaffID CHAR(5) COLLATE NOCASE,\n                TransactionDate DATE COLLATE NOCASE\n            );\n            CREATE TABLE TransactionDetail (\n                TransactionID CHAR(5) COLLATE NOCASE,\n                CoffeeID CHAR(5) COLLATE NOCASE,\n                Quantity INTEGER,\n                PRIMARY KEY (TransactionID, CoffeeID)\n            );\n        ",
    "seed_sql": "\n            INSERT INTO MsCustomer VALUES\n            ('CU001', 'Liam Carter', 'Male', '14 Maple Street', '1997-02-18', '0812340011'),\n            ('CU002', 'Maya Lin', 'Female', '88 Oak Avenue', '1993-05-12', '0812340022'),\n            ('CU003', 'Noah Pratama', 'Male', '205 Pine Boulevard', '1995-03-09', '0812340033'),\n            ('CU004', 'Chloe Santoso', 'Female', '77 Cedar Lane', '1999-01-25', '0812340044'),\n            ('CU005', 'Ethan Wijaya', 'Male', '310 Birch Court', '1991-08-14', '0812340055'),\n            ('CU006', 'Sophia Tan', 'Female', '49 Elm Street', '1996-11-30', '0812340066'),\n            ('CU007', 'Lucas Hartono', 'Male', '620 Willow Drive', '2000-07-04', '0812340077'),\n            ('CU008', 'Hannah Kusuma', 'Female', '19 Sunset Terrace', '1994-02-11', '0812340088');\n\n            INSERT INTO MsStaff VALUES\n            ('ST001', 'Daniel Putra', 'Male', '12 Harbor Road', '1992-04-10', '0856110001'),\n            ('ST002', 'Grace Lim', 'Female', '45 Lotus Plaza', '1996-09-22', '0856110002'),\n            ('ST003', 'Kevin Halim', 'Male', '98 River Park', '1994-06-15', '0856110003'),\n            ('ST004', 'Nadia Putri', 'Female', '21 Hilltop Way', '1998-12-03', '0856110004'),\n            ('ST005', 'Rian Setiawan', 'Male', '73 Garden Street', '1995-01-19', '0856110005');\n\n            INSERT INTO MsCoffee VALUES\n            ('CF001', 'Caramel Macchiato', 45000),\n            ('CF002', 'Iced Americano', 32000),\n            ('CF003', 'Matcha Latte', 48000),\n            ('CF004', 'Vanilla Cold Brew', 42000),\n            ('CF005', 'Hazelnut Cappuccino', 44000),\n            ('CF006', 'Espresso Tonic', 39000),\n            ('CF007', 'Mocha Frappe', 52000);\n\n            INSERT INTO TransactionHeader VALUES\n            ('TR001', 'CU001', 'ST001', '2024-01-14'),\n            ('TR002', 'CU002', 'ST002', '2024-02-03'),\n            ('TR003', 'CU003', 'ST003', '2024-03-19'),\n            ('TR004', 'CU001', 'ST004', '2024-04-08'),\n            ('TR005', 'CU004', 'ST001', '2024-05-21'),\n            ('TR006', 'CU006', 'ST005', '2024-06-11'),\n            ('TR007', 'CU005', 'ST002', '2024-07-02'),\n            ('TR008', 'CU007', 'ST003', '2024-08-15'),\n            ('TR009', 'CU003', 'ST005', '2024-09-27');\n\n            INSERT INTO TransactionDetail VALUES\n            ('TR001', 'CF001', 2),\n            ('TR001', 'CF002', 4),\n            ('TR002', 'CF003', 3),\n            ('TR002', 'CF005', 1),\n            ('TR003', 'CF004', 5),\n            ('TR004', 'CF001', 1),\n            ('TR004', 'CF006', 2),\n            ('TR005', 'CF007', 4),\n            ('TR005', 'CF002', 2),\n            ('TR006', 'CF003', 1),\n            ('TR007', 'CF005', 6),\n            ('TR008', 'CF004', 2),\n            ('TR008', 'CF006', 5),\n            ('TR009', 'CF004', 1);\n        ",
    "questions": [
      {
        "num": 1,
        "type": "select",
        "prompt": "Display CustomerName (obtained from adding 'Mr. ' in the front of CustomerName), CustomerAddress, and CustomerPhone for every male customer born in 1995 or later.",
        "hints": "(CONCAT, YEAR)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    CONCAT('Mr. ', CustomerName) AS CustomerName,\n    CustomerAddress,\n    CustomerPhone\nFROM MsCustomer\nWHERE CustomerGender = 'Male'\n  AND YEAR(CustomerDOB) >= 1995",
        "nudge": "Use CONCAT('Mr. ', CustomerName) AS CustomerName (don't forget the capital M and the space after the dot!). Filter CustomerGender = 'Male' AND YEAR(CustomerDOB) >= 1995.",
        "explanation": [
          "SELECT CONCAT('Mr. ', CustomerName) AS CustomerName, \u2014 glues 'Mr. ' (with a space!) before CustomerName and names the header CustomerName.",
          "CustomerAddress, CustomerPhone \u2014 displays the other two requested columns.",
          "FROM MsCustomer \u2014 pulls data from the MsCustomer table.",
          "WHERE CustomerGender = 'Male' AND YEAR(CustomerDOB) >= 1995 \u2014 keeps only male customers born in 1995 or later ('or later' means >= 1995, not > 1995)."
        ]
      },
      {
        "num": 2,
        "type": "select",
        "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'CUST'), Name (obtained from CustomerName), Gender (obtained from CustomerGender) for every customer whose CustomerAddress contains 'a'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'EMP'), Name (obtained from StaffName), Gender (obtained from StaffGender) for every staff whose StaffAddress contains 'r'.",
        "hints": "(SELECT, REPLACE, UNION, LIKE)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    REPLACE(CustomerID, 'CU', 'CUST') AS ID,\n    CustomerName AS Name,\n    CustomerGender AS Gender\nFROM MsCustomer\nWHERE CustomerAddress LIKE '%a%'\n\nUNION\n\nSELECT\n    REPLACE(StaffID, 'ST', 'EMP') AS ID,\n    StaffName AS Name,\n    StaffGender AS Gender\nFROM MsStaff\nWHERE StaffAddress LIKE '%r%'",
        "nudge": "Write two SELECT queries with identical column headers (ID, Name, Gender) and connect them with UNION. Use REPLACE(col, 'old', 'new') and LIKE '%a%' / '%r%'.",
        "explanation": [
          "REPLACE(CustomerID, 'CU', 'CUST') AS ID \u2014 swaps 'CU' to 'CUST' (ALL CAPS!) and aliases the header to ID.",
          "CustomerName AS Name, CustomerGender AS Gender \u2014 renames the next two headers to match the expected table.",
          "WHERE CustomerAddress LIKE '%a%' \u2014 '%' on both sides means 'contains a anywhere'.",
          "UNION \u2014 vertically stacks the customer query and the staff query into one table.",
          "The second SELECT mirrors the exact same 3 columns from MsStaff using REPLACE(StaffID, 'ST', 'EMP') and LIKE '%r%'."
        ]
      },
      {
        "num": 3,
        "type": "alter",
        "prompt": "Add 'CustomerInstagram' as new column on MsCustomer table with VARCHAR(50) data type and add a constraint named 'checkCustomerInstagram' on MsCustomer table to validate CustomerInstagram must start with '@'.",
        "hints": "(ALTER TABLE, LIKE)",
        "alter_spec": {
          "table": "MsCustomer",
          "column": "CustomerInstagram",
          "type_pattern": "^VARCHAR\\s*\\(\\s*50\\s*\\)$",
          "expected_type": "VARCHAR(50)",
          "constraint_name": "checkCustomerInstagram",
          "valid_tests": [
            "@alice",
            "@brew_lover99",
            "@a"
          ],
          "invalid_tests": [
            "alice",
            "bob@alice",
            "hello@",
            ""
          ],
          "like_tip": "For 'starts with @', put % ONLY at the end: LIKE '@%' (NOT '%@%'!)."
        },
        "reference_sql": "ALTER TABLE MsCustomer\nADD CustomerInstagram VARCHAR(50);\n\nALTER TABLE MsCustomer\nADD CONSTRAINT checkCustomerInstagram\nCHECK (CustomerInstagram LIKE '@%');",
        "nudge": "Use two ALTER TABLE MsCustomer statements: first ADD CustomerInstagram VARCHAR(50), then ADD CONSTRAINT checkCustomerInstagram CHECK (CustomerInstagram LIKE '@%').",
        "explanation": [
          "ALTER TABLE MsCustomer ADD CustomerInstagram VARCHAR(50); \u2014 adds the new text column to MsCustomer.",
          "ALTER TABLE MsCustomer ADD CONSTRAINT checkCustomerInstagram \u2014 creates a named validation rule on MsCustomer.",
          "CHECK (CustomerInstagram LIKE '@%'); \u2014 ensures every value starts with '@' (% only at the end means 'starts with')."
        ]
      },
      {
        "num": 4,
        "type": "select",
        "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), CoffeeName, CoffeePrice for transaction which TransactionID is in 'TR002', 'TR005', and 'TR008'. Then sort it based on quantity bought in descending format.",
        "hints": "(SELECT, LOWER, ORDER BY, IN)",
        "order_sensitive": true,
        "reference_sql": "SELECT\n    LOWER(td.TransactionID) AS TransactionID,\n    mc.CoffeeName,\n    mc.CoffeePrice\nFROM TransactionDetail td\nJOIN MsCoffee mc ON td.CoffeeID = mc.CoffeeID\nWHERE td.TransactionID IN ('TR002', 'TR005', 'TR008')\nORDER BY td.Quantity DESC",
        "nudge": "JOIN TransactionDetail (td) with MsCoffee (mc) on CoffeeID. Use LOWER(td.TransactionID) AS TransactionID, filter with IN ('TR002', 'TR005', 'TR008'), and end with ORDER BY td.Quantity DESC.",
        "explanation": [
          "LOWER(td.TransactionID) AS TransactionID \u2014 converts TR002 to tr002 and keeps the column header TransactionID.",
          "FROM TransactionDetail td JOIN MsCoffee mc ON td.CoffeeID = mc.CoffeeID \u2014 connects bought items to coffee names & prices using CoffeeID.",
          "WHERE td.TransactionID IN ('TR002', 'TR005', 'TR008') \u2014 matches only those 3 specific transactions.",
          "ORDER BY td.Quantity DESC \u2014 sorts from largest Quantity to smallest (DESC = descending), without displaying Quantity in SELECT."
        ]
      },
      {
        "num": 5,
        "type": "view",
        "view_name": "CustomerCoffeeView",
        "prompt": "Create a view named 'CustomerCoffeeView' to display CustomerName, CoffeeName, CoffeePrice for every customer who has done a transaction and was born in the first quarter of the year.",
        "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
        "order_sensitive": false,
        "reference_sql": "CREATE VIEW CustomerCoffeeView AS\nSELECT DISTINCT\n    mc.CustomerName,\n    cf.CoffeeName,\n    cf.CoffeePrice\nFROM MsCustomer mc\nJOIN TransactionHeader th ON mc.CustomerID = th.CustomerID\nJOIN TransactionDetail td ON th.TransactionID = td.TransactionID\nJOIN MsCoffee cf ON td.CoffeeID = cf.CoffeeID\nWHERE QUARTER(mc.CustomerDOB) = 1",
        "nudge": "Start with CREATE VIEW CustomerCoffeeView AS SELECT DISTINCT ... Then walk the 4-table ERD chain (MsCustomer -> TransactionHeader -> TransactionDetail -> MsCoffee) and filter WHERE QUARTER(mc.CustomerDOB) = 1.",
        "explanation": [
          "CREATE VIEW CustomerCoffeeView AS \u2014 saves the query under the exact view name CustomerCoffeeView.",
          "SELECT DISTINCT \u2014 removes duplicate rows (e.g. Liam Carter bought Caramel Macchiato twice, so DISTINCT keeps it once!).",
          "JOIN chain: MsCustomer -> TransactionHeader (CustomerID) -> TransactionDetail (TransactionID) -> MsCoffee (CoffeeID).",
          "WHERE QUARTER(mc.CustomerDOB) = 1 \u2014 filters for customers born in Q1 (January, February, March)."
        ]
      },
      {
        "num": 6,
        "type": "update",
        "target_table": "MsCoffee",
        "prompt": "Update coffee data from MsCoffee by decreasing its price by 2000 for every coffee that has been bought by customer with quantity greater than or equals to 4.",
        "hints": "(UPDATE)",
        "order_sensitive": false,
        "reference_sql": "UPDATE MsCoffee mc\nJOIN TransactionDetail td ON mc.CoffeeID = td.CoffeeID\nSET mc.CoffeePrice = mc.CoffeePrice - 2000\nWHERE td.Quantity >= 4",
        "nudge": "Join MsCoffee (mc) with TransactionDetail (td) on CoffeeID BEFORE SET. Use SET mc.CoffeePrice = mc.CoffeePrice - 2000 and WHERE td.Quantity >= 4.",
        "explanation": [
          "UPDATE MsCoffee mc \u2014 targets MsCoffee for updating.",
          "JOIN TransactionDetail td ON mc.CoffeeID = td.CoffeeID \u2014 connects each coffee to its transaction quantities.",
          "SET mc.CoffeePrice = mc.CoffeePrice - 2000 \u2014 subtracts 2000 from the current price (don't write = 2000!).",
          "WHERE td.Quantity >= 4 \u2014 only updates coffees bought with Quantity 4 or more."
        ]
      },
      {
        "num": 7,
        "type": "delete",
        "target_table": "TransactionHeader",
        "prompt": "Delete transaction data from TransactionHeader for every customer whose CustomerAddress contains 'street'.",
        "hints": "(DELETE, LIKE)",
        "order_sensitive": false,
        "reference_sql": "DELETE th\nFROM TransactionHeader th\nJOIN MsCustomer mc ON th.CustomerID = mc.CustomerID\nWHERE mc.CustomerAddress LIKE '%street%'",
        "nudge": "Remember to put th right after DELETE! Write DELETE th FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID WHERE mc.CustomerAddress LIKE '%street%'.",
        "explanation": [
          "DELETE th \u2014 tells SQL to delete matching rows from TransactionHeader (th), NOT MsCustomer!",
          "FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID \u2014 links transactions to customers via CustomerID.",
          "WHERE mc.CustomerAddress LIKE '%street%' \u2014 deletes only transactions belonging to customers whose address contains 'street'."
        ]
      }
    ]
  },
  {
    "id": "sneakpeak",
    "title": "SneakPeak",
    "subtitle": "Sneaker Store \u2014 Dates, Staff Joins & Wildcard Variations",
    "difficulty": "Intermediate",
    "erd": {
      "tables": [
        {
          "name": "MsCustomer",
          "x": 20,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "CustomerID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerName",
              "type": "varchar(50)"
            },
            {
              "name": "CustomerGender",
              "type": "varchar(6)"
            },
            {
              "name": "CustomerAddress",
              "type": "varchar(100)"
            },
            {
              "name": "CustomerDOB",
              "type": "date"
            },
            {
              "name": "CustomerPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionHeader",
          "x": 325,
          "y": 30,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "StaffID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "TransactionDate",
              "type": "date"
            }
          ]
        },
        {
          "name": "MsStaff",
          "x": 640,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "StaffID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "StaffName",
              "type": "varchar(50)"
            },
            {
              "name": "StaffGender",
              "type": "varchar(6)"
            },
            {
              "name": "StaffAddress",
              "type": "varchar(100)"
            },
            {
              "name": "StaffDOB",
              "type": "date"
            },
            {
              "name": "StaffPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionDetail",
          "x": 325,
          "y": 230,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "SneakerID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "Quantity",
              "type": "integer(10)"
            }
          ]
        },
        {
          "name": "MsSneaker",
          "x": 325,
          "y": 385,
          "w": 235,
          "columns": [
            {
              "name": "SneakerID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "SneakerBrand",
              "type": "varchar(50)"
            },
            {
              "name": "SneakerPrice",
              "type": "integer(10)"
            }
          ]
        }
      ],
      "relations": [
        {
          "from": "MsCustomer",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "lr"
        },
        {
          "from": "MsStaff",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "rl"
        },
        {
          "from": "TransactionHeader",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "tb"
        },
        {
          "from": "MsSneaker",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "bt"
        }
      ]
    },
    "schema_sql": "\n            CREATE TABLE MsCustomer (\n                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerName VARCHAR(50) COLLATE NOCASE,\n                CustomerGender VARCHAR(6) COLLATE NOCASE,\n                CustomerAddress VARCHAR(100) COLLATE NOCASE,\n                CustomerDOB DATE COLLATE NOCASE,\n                CustomerPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsStaff (\n                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                StaffName VARCHAR(50) COLLATE NOCASE,\n                StaffGender VARCHAR(6) COLLATE NOCASE,\n                StaffAddress VARCHAR(100) COLLATE NOCASE,\n                StaffDOB DATE COLLATE NOCASE,\n                StaffPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsSneaker (\n                SneakerID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                SneakerBrand VARCHAR(50) COLLATE NOCASE,\n                SneakerPrice INTEGER\n            );\n            CREATE TABLE TransactionHeader (\n                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerID CHAR(5) COLLATE NOCASE,\n                StaffID CHAR(5) COLLATE NOCASE,\n                TransactionDate DATE COLLATE NOCASE\n            );\n            CREATE TABLE TransactionDetail (\n                TransactionID CHAR(5) COLLATE NOCASE,\n                SneakerID CHAR(5) COLLATE NOCASE,\n                Quantity INTEGER,\n                PRIMARY KEY (TransactionID, SneakerID)\n            );\n        ",
    "seed_sql": "\n            INSERT INTO MsCustomer VALUES\n            ('CU001', 'Aria Gunawan', 'Female', '101 Orchid Drive', '1996-04-12', '0819001101'),\n            ('CU002', 'Bryan Tanoto', 'Male', '22 Palm Terrace', '1993-09-21', '0819001102'),\n            ('CU003', 'Alicia Salim', 'Female', '55 Marina Way', '1998-07-08', '0819001103'),\n            ('CU004', 'Darren Chandra', 'Male', '84 Clover Street', '1991-11-15', '0819001104'),\n            ('CU005', 'Evelyn Goh', 'Female', '19 Pearl Court', '1995-02-28', '0819001105'),\n            ('CU006', 'Andre Wibowo', 'Male', '303 Summit Road', '2001-06-19', '0819001106');\n\n            INSERT INTO MsStaff VALUES\n            ('ST001', 'Clara Wijaya', 'Female', '15 Grand Avenue', '1994-08-17', '0877220001'),\n            ('ST002', 'Budi Santoso', 'Male', '48 Pine Street', '1990-10-05', '0877220002'),\n            ('ST003', 'Elena Marsha', 'Female', '72 Sunset Avenue', '1997-11-29', '0877220003'),\n            ('ST004', 'Fajar Nugroho', 'Male', '91 Meadow Lane', '1995-03-14', '0877220004'),\n            ('ST005', 'Diana Lestari', 'Female', '33 Oak Park', '1996-05-02', '0877220005');\n\n            INSERT INTO MsSneaker VALUES\n            ('SN001', 'Nike Air Force 1', 1550000),\n            ('SN002', 'Adidas Samba OG', 2200000),\n            ('SN003', 'New Balance 550', 1850000),\n            ('SN004', 'Converse Chuck 70', 1100000),\n            ('SN005', 'Puma Palermo', 1490000),\n            ('SN006', 'Asics Gel-Kayano', 2450000);\n\n            INSERT INTO TransactionHeader VALUES\n            ('TR001', 'CU001', 'ST001', '2024-07-10'),\n            ('TR002', 'CU002', 'ST002', '2024-08-14'),\n            ('TR003', 'CU003', 'ST001', '2024-09-02'),\n            ('TR004', 'CU004', 'ST003', '2024-04-19'),\n            ('TR005', 'CU005', 'ST004', '2024-07-25'),\n            ('TR006', 'CU006', 'ST005', '2024-11-08'),\n            ('TR007', 'CU001', 'ST002', '2024-08-29');\n\n            INSERT INTO TransactionDetail VALUES\n            ('TR001', 'SN001', 2),\n            ('TR001', 'SN003', 3),\n            ('TR002', 'SN002', 1),\n            ('TR003', 'SN001', 1),\n            ('TR003', 'SN005', 2),\n            ('TR004', 'SN004', 3),\n            ('TR004', 'SN006', 1),\n            ('TR005', 'SN002', 3),\n            ('TR006', 'SN005', 4),\n            ('TR007', 'SN002', 2),\n            ('TR007', 'SN004', 1);\n        ",
    "questions": [
      {
        "num": 1,
        "type": "select",
        "prompt": "Display StaffName (obtained from adding 'Staff - ' in the front of StaffName), StaffAddress, and StaffPhone for every female staff born in July or later (month 7 or greater).",
        "hints": "(CONCAT, MONTH)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    CONCAT('Staff - ', StaffName) AS StaffName,\n    StaffAddress,\n    StaffPhone\nFROM MsStaff\nWHERE StaffGender = 'Female'\n  AND MONTH(StaffDOB) >= 7",
        "nudge": "Use CONCAT('Staff - ', StaffName) AS StaffName (mind the spaces around the hyphen!). Use MONTH(StaffDOB) >= 7 on MsStaff.",
        "explanation": [
          "CONCAT('Staff - ', StaffName) AS StaffName \u2014 puts 'Staff - ' (capital S, spaces around dash) in front of StaffName.",
          "FROM MsStaff \u2014 reads from MsStaff (not MsCustomer!).",
          "WHERE StaffGender = 'Female' AND MONTH(StaffDOB) >= 7 \u2014 MONTH(date) extracts 1..12, so >= 7 means July through December."
        ]
      },
      {
        "num": 2,
        "type": "select",
        "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'MEMBER-'), Name (obtained from CustomerName), Phone (obtained from CustomerPhone) for every customer whose CustomerName starts with 'A'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'STAFF-'), Name (obtained from StaffName), Phone (obtained from StaffPhone) for every staff whose StaffName ends with 'a'.",
        "hints": "(SELECT, REPLACE, UNION, LIKE)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    REPLACE(CustomerID, 'CU', 'MEMBER-') AS ID,\n    CustomerName AS Name,\n    CustomerPhone AS Phone\nFROM MsCustomer\nWHERE CustomerName LIKE 'A%'\n\nUNION\n\nSELECT\n    REPLACE(StaffID, 'ST', 'STAFF-') AS ID,\n    StaffName AS Name,\n    StaffPhone AS Phone\nFROM MsStaff\nWHERE StaffName LIKE '%a'",
        "nudge": "Watch the % placement! Starts with 'A' is LIKE 'A%' (% at the end), while ends with 'a' is LIKE '%a' (% at the start).",
        "explanation": [
          "REPLACE(CustomerID, 'CU', 'MEMBER-') AS ID \u2014 turns CU001 into MEMBER-001.",
          "WHERE CustomerName LIKE 'A%' \u2014 '%' only at the end matches names STARTING with 'A'.",
          "UNION \u2014 combines customers and staff into one table with headers ID, Name, Phone.",
          "WHERE StaffName LIKE '%a' \u2014 '%' only at the start matches names ENDING with 'a'."
        ]
      },
      {
        "num": 3,
        "type": "alter",
        "prompt": "Add 'StaffEmail' as new column on MsStaff table with VARCHAR(50) data type and add a constraint named 'checkStaffEmail' on MsStaff table to validate StaffEmail must end with '@sneakpeak.com'.",
        "hints": "(ALTER TABLE, LIKE)",
        "alter_spec": {
          "table": "MsStaff",
          "column": "StaffEmail",
          "type_pattern": "^VARCHAR\\s*\\(\\s*50\\s*\\)$",
          "expected_type": "VARCHAR(50)",
          "constraint_name": "checkStaffEmail",
          "valid_tests": [
            "clara@sneakpeak.com",
            "budi.s@sneakpeak.com"
          ],
          "invalid_tests": [
            "clara@gmail.com",
            "clara@sneakpeak.com.id",
            "sneakpeak.com",
            ""
          ],
          "like_tip": "For 'ends with @sneakpeak.com', put % ONLY at the start: LIKE '%@sneakpeak.com'."
        },
        "reference_sql": "ALTER TABLE MsStaff\nADD StaffEmail VARCHAR(50);\n\nALTER TABLE MsStaff\nADD CONSTRAINT checkStaffEmail\nCHECK (StaffEmail LIKE '%@sneakpeak.com');",
        "nudge": "Target MsStaff (not MsCustomer!). First ADD StaffEmail VARCHAR(50), then ADD CONSTRAINT checkStaffEmail CHECK (StaffEmail LIKE '%@sneakpeak.com').",
        "explanation": [
          "ALTER TABLE MsStaff ADD StaffEmail VARCHAR(50); \u2014 adds StaffEmail column to MsStaff.",
          "ALTER TABLE MsStaff ADD CONSTRAINT checkStaffEmail \u2014 creates the rule named checkStaffEmail.",
          "CHECK (StaffEmail LIKE '%@sneakpeak.com'); \u2014 '%' at the front only validates that the email ENDS with '@sneakpeak.com'."
        ]
      },
      {
        "num": 4,
        "type": "select",
        "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), SneakerBrand, SneakerPrice for transaction which TransactionID is in 'TR001', 'TR004', and 'TR007'. Then sort it based on SneakerPrice in ascending format.",
        "hints": "(SELECT, LOWER, ORDER BY, IN)",
        "order_sensitive": true,
        "reference_sql": "SELECT\n    LOWER(td.TransactionID) AS TransactionID,\n    ms.SneakerBrand,\n    ms.SneakerPrice\nFROM TransactionDetail td\nJOIN MsSneaker ms ON td.SneakerID = ms.SneakerID\nWHERE td.TransactionID IN ('TR001', 'TR004', 'TR007')\nORDER BY ms.SneakerPrice ASC",
        "nudge": "JOIN TransactionDetail (td) and MsSneaker (ms) on SneakerID. Filter with IN ('TR001', 'TR004', 'TR007') and sort with ORDER BY ms.SneakerPrice ASC.",
        "explanation": [
          "LOWER(td.TransactionID) AS TransactionID \u2014 lowercases TransactionID and keeps the exact header name.",
          "JOIN MsSneaker ms ON td.SneakerID = ms.SneakerID \u2014 brings in SneakerBrand and SneakerPrice.",
          "WHERE td.TransactionID IN ('TR001', 'TR004', 'TR007') \u2014 filters to those 3 transactions.",
          "ORDER BY ms.SneakerPrice ASC \u2014 sorts from cheapest sneaker to most expensive."
        ]
      },
      {
        "num": 5,
        "type": "view",
        "view_name": "StaffSneakerView",
        "prompt": "Create a view named 'StaffSneakerView' to display StaffName, SneakerBrand, SneakerPrice for every staff who has handled a transaction in the third quarter of the year.",
        "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
        "order_sensitive": false,
        "reference_sql": "CREATE VIEW StaffSneakerView AS\nSELECT DISTINCT\n    st.StaffName,\n    sn.SneakerBrand,\n    sn.SneakerPrice\nFROM MsStaff st\nJOIN TransactionHeader th ON st.StaffID = th.StaffID\nJOIN TransactionDetail td ON th.TransactionID = td.TransactionID\nJOIN MsSneaker sn ON td.SneakerID = sn.SneakerID\nWHERE QUARTER(th.TransactionDate) = 3",
        "nudge": "Walk the ERD from MsStaff -> TransactionHeader (StaffID) -> TransactionDetail (TransactionID) -> MsSneaker (SneakerID). Notice the quarter is on TransactionDate (not StaffDOB!) and equals 3.",
        "explanation": [
          "CREATE VIEW StaffSneakerView AS SELECT DISTINCT \u2014 saves the view and removes duplicate Staff + Sneaker pairs (Clara sold Air Force 1 twice in Q3!).",
          "JOIN chain: MsStaff -> TransactionHeader (StaffID) -> TransactionDetail (TransactionID) -> MsSneaker (SneakerID).",
          "WHERE QUARTER(th.TransactionDate) = 3 \u2014 checks the transaction date (July\u2013September = Q3), NOT StaffDOB!"
        ]
      },
      {
        "num": 6,
        "type": "update",
        "target_table": "MsSneaker",
        "prompt": "Update sneaker data from MsSneaker by increasing its price by 15000 for every sneaker that has been bought with quantity equals to 3.",
        "hints": "(UPDATE)",
        "order_sensitive": false,
        "reference_sql": "UPDATE MsSneaker ms\nJOIN TransactionDetail td ON ms.SneakerID = td.SneakerID\nSET ms.SneakerPrice = ms.SneakerPrice + 15000\nWHERE td.Quantity = 3",
        "nudge": "UPDATE MsSneaker ms JOIN TransactionDetail td ON ms.SneakerID = td.SneakerID SET ms.SneakerPrice = ms.SneakerPrice + 15000 WHERE td.Quantity = 3.",
        "explanation": [
          "UPDATE MsSneaker ms JOIN TransactionDetail td ON ms.SneakerID = td.SneakerID \u2014 links sneakers with transaction quantities.",
          "SET ms.SneakerPrice = ms.SneakerPrice + 15000 \u2014 adds 15000 to the existing price.",
          "WHERE td.Quantity = 3 \u2014 targets only sneakers bought with Quantity = 3."
        ]
      },
      {
        "num": 7,
        "type": "delete",
        "target_table": "TransactionHeader",
        "prompt": "Delete transaction data from TransactionHeader for every staff whose StaffAddress contains 'avenue'.",
        "hints": "(DELETE, LIKE)",
        "order_sensitive": false,
        "reference_sql": "DELETE th\nFROM TransactionHeader th\nJOIN MsStaff st ON th.StaffID = st.StaffID\nWHERE st.StaffAddress LIKE '%avenue%'",
        "nudge": "Join TransactionHeader (th) with MsStaff (st) on StaffID \u2014 NOT MsCustomer! Put th right after DELETE so only TransactionHeader rows get deleted.",
        "explanation": [
          "DELETE th \u2014 deletes matching rows from TransactionHeader (th) only, leaving MsStaff intact.",
          "FROM TransactionHeader th JOIN MsStaff st ON th.StaffID = st.StaffID \u2014 connects transactions to the staff who handled them.",
          "WHERE st.StaffAddress LIKE '%avenue%' \u2014 removes transactions handled by staff whose address contains 'avenue'."
        ]
      }
    ]
  },
  {
    "id": "bookhaven",
    "title": "BookHaven",
    "subtitle": "Bookstore \u2014 Full Quiz Dress Rehearsal",
    "difficulty": "Quiz Ready",
    "erd": {
      "tables": [
        {
          "name": "MsCustomer",
          "x": 20,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "CustomerID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerName",
              "type": "varchar(50)"
            },
            {
              "name": "CustomerGender",
              "type": "varchar(6)"
            },
            {
              "name": "CustomerAddress",
              "type": "varchar(100)"
            },
            {
              "name": "CustomerDOB",
              "type": "date"
            },
            {
              "name": "CustomerPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionHeader",
          "x": 325,
          "y": 30,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "CustomerID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "StaffID",
              "type": "char(5)",
              "fk": true
            },
            {
              "name": "TransactionDate",
              "type": "date"
            }
          ]
        },
        {
          "name": "MsStaff",
          "x": 640,
          "y": 20,
          "w": 225,
          "columns": [
            {
              "name": "StaffID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "StaffName",
              "type": "varchar(50)"
            },
            {
              "name": "StaffGender",
              "type": "varchar(6)"
            },
            {
              "name": "StaffAddress",
              "type": "varchar(100)"
            },
            {
              "name": "StaffDOB",
              "type": "date"
            },
            {
              "name": "StaffPhone",
              "type": "varchar(15)"
            }
          ]
        },
        {
          "name": "TransactionDetail",
          "x": 325,
          "y": 230,
          "w": 235,
          "columns": [
            {
              "name": "TransactionID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "BookID",
              "type": "char(5)",
              "pk": true,
              "fk": true
            },
            {
              "name": "Quantity",
              "type": "integer(10)"
            }
          ]
        },
        {
          "name": "MsBook",
          "x": 325,
          "y": 385,
          "w": 235,
          "columns": [
            {
              "name": "BookID",
              "type": "char(5)",
              "pk": true
            },
            {
              "name": "BookTitle",
              "type": "varchar(50)"
            },
            {
              "name": "BookPrice",
              "type": "integer(10)"
            }
          ]
        }
      ],
      "relations": [
        {
          "from": "MsCustomer",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "lr"
        },
        {
          "from": "MsStaff",
          "to": "TransactionHeader",
          "type": "dashed",
          "dir": "rl"
        },
        {
          "from": "TransactionHeader",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "tb"
        },
        {
          "from": "MsBook",
          "to": "TransactionDetail",
          "type": "solid",
          "dir": "bt"
        }
      ]
    },
    "schema_sql": "\n            CREATE TABLE MsCustomer (\n                CustomerID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerName VARCHAR(50) COLLATE NOCASE,\n                CustomerGender VARCHAR(6) COLLATE NOCASE,\n                CustomerAddress VARCHAR(100) COLLATE NOCASE,\n                CustomerDOB DATE COLLATE NOCASE,\n                CustomerPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsStaff (\n                StaffID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                StaffName VARCHAR(50) COLLATE NOCASE,\n                StaffGender VARCHAR(6) COLLATE NOCASE,\n                StaffAddress VARCHAR(100) COLLATE NOCASE,\n                StaffDOB DATE COLLATE NOCASE,\n                StaffPhone VARCHAR(15) COLLATE NOCASE\n            );\n            CREATE TABLE MsBook (\n                BookID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                BookTitle VARCHAR(50) COLLATE NOCASE,\n                BookPrice INTEGER\n            );\n            CREATE TABLE TransactionHeader (\n                TransactionID CHAR(5) PRIMARY KEY COLLATE NOCASE,\n                CustomerID CHAR(5) COLLATE NOCASE,\n                StaffID CHAR(5) COLLATE NOCASE,\n                TransactionDate DATE COLLATE NOCASE\n            );\n            CREATE TABLE TransactionDetail (\n                TransactionID CHAR(5) COLLATE NOCASE,\n                BookID CHAR(5) COLLATE NOCASE,\n                Quantity INTEGER,\n                PRIMARY KEY (TransactionID, BookID)\n            );\n        ",
    "seed_sql": "\n            INSERT INTO MsCustomer VALUES\n            ('CU001', 'Audrey Kusuma', 'Female', '11 Clover Lane', '1992-10-14', '0813550001'),\n            ('CU002', 'Gabriel Lim', 'Male', '28 Emerald Hill', '1995-12-03', '0813550002'),\n            ('CU003', 'Sienna Halim', 'Female', '64 Maple Hill', '1998-06-21', '0813550003'),\n            ('CU004', 'Nathaniel Tan', 'Male', '90 River Lane', '1989-11-09', '0813550004'),\n            ('CU005', 'Bella Susanto', 'Female', '45 Silver Court', '2001-03-17', '0813550005'),\n            ('CU006', 'Clarissa Ong', 'Female', '77 Birch Drive', '1990-11-28', '0813550006');\n\n            INSERT INTO MsStaff VALUES\n            ('ST001', 'Owen Pratama', 'Male', '18 Orchard Road', '1993-02-12', '0852990001'),\n            ('ST002', 'Felicia Dewi', 'Female', '53 Sunset Plaza', '1997-07-30', '0852990002'),\n            ('ST003', 'Vincent Leo', 'Male', '82 Harbor Road', '1994-09-19', '0852990003'),\n            ('ST004', 'Jessica Yap', 'Female', '29 Garden Park', '1996-05-08', '0852990004');\n\n            INSERT INTO MsBook VALUES\n            ('BK001', 'Atomic Habits', 145000),\n            ('BK002', 'Clean Code', 280000),\n            ('BK003', 'The Pragmatic Programmer', 310000),\n            ('BK004', 'Deep Work', 135000),\n            ('BK005', 'Designing Data-Intensive Apps', 390000),\n            ('BK006', 'Database Internals', 325000);\n\n            INSERT INTO TransactionHeader VALUES\n            ('TR001', 'CU001', 'ST001', '2024-01-20'),\n            ('TR002', 'CU002', 'ST002', '2024-02-15'),\n            ('TR003', 'CU003', 'ST003', '2024-03-10'),\n            ('TR004', 'CU001', 'ST004', '2024-04-05'),\n            ('TR005', 'CU004', 'ST001', '2024-05-18'),\n            ('TR006', 'CU006', 'ST002', '2024-06-22'),\n            ('TR007', 'CU005', 'ST003', '2024-07-11'),\n            ('TR008', 'CU002', 'ST004', '2024-08-03');\n\n            INSERT INTO TransactionDetail VALUES\n            ('TR001', 'BK001', 2),\n            ('TR001', 'BK002', 1),\n            ('TR002', 'BK003', 3),\n            ('TR002', 'BK004', 1),\n            ('TR003', 'BK005', 2),\n            ('TR004', 'BK001', 1),\n            ('TR004', 'BK006', 4),\n            ('TR005', 'BK002', 2),\n            ('TR006', 'BK001', 3),\n            ('TR006', 'BK005', 1),\n            ('TR007', 'BK004', 5),\n            ('TR008', 'BK003', 2);\n        ",
    "questions": [
      {
        "num": 1,
        "type": "select",
        "prompt": "Display CustomerName (obtained from adding 'Mrs. ' in the front of CustomerName), CustomerDOB, and CustomerPhone for every female customer born between 1990 and 1998 (inclusive).",
        "hints": "(CONCAT, YEAR, BETWEEN)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    CONCAT('Mrs. ', CustomerName) AS CustomerName,\n    CustomerDOB,\n    CustomerPhone\nFROM MsCustomer\nWHERE CustomerGender = 'Female'\n  AND YEAR(CustomerDOB) BETWEEN 1990 AND 1998",
        "nudge": "Use CONCAT('Mrs. ', CustomerName) AS CustomerName and WHERE CustomerGender = 'Female' AND YEAR(CustomerDOB) BETWEEN 1990 AND 1998 (or >= 1990 AND <= 1998).",
        "explanation": [
          "CONCAT('Mrs. ', CustomerName) AS CustomerName \u2014 prepends 'Mrs. ' (with space!) and keeps header CustomerName.",
          "CustomerDOB, CustomerPhone \u2014 displays birth date and phone.",
          "YEAR(CustomerDOB) BETWEEN 1990 AND 1998 \u2014 BETWEEN is inclusive of both endpoints (1990 and 1998)."
        ]
      },
      {
        "num": 2,
        "type": "select",
        "prompt": "Display ID (obtained from replacing 'CU' in CustomerID with 'READER'), Name (obtained from CustomerName), Gender (obtained from CustomerGender) for every customer whose CustomerAddress contains 'lane'. Then, combine it with ID (obtained from replacing 'ST' in StaffID with 'LIBRARIAN'), Name (obtained from StaffName), Gender (obtained from StaffGender) for every staff whose StaffAddress contains 'road'.",
        "hints": "(SELECT, REPLACE, UNION, LIKE)",
        "order_sensitive": false,
        "reference_sql": "SELECT\n    REPLACE(CustomerID, 'CU', 'READER') AS ID,\n    CustomerName AS Name,\n    CustomerGender AS Gender\nFROM MsCustomer\nWHERE CustomerAddress LIKE '%lane%'\n\nUNION\n\nSELECT\n    REPLACE(StaffID, 'ST', 'LIBRARIAN') AS ID,\n    StaffName AS Name,\n    StaffGender AS Gender\nFROM MsStaff\nWHERE StaffAddress LIKE '%road%'",
        "nudge": "Two SELECT queries joined by UNION with identical headers (ID, Name, Gender). Use ALL CAPS 'READER' and 'LIBRARIAN', and '%lane%' / '%road%'.",
        "explanation": [
          "REPLACE(CustomerID, 'CU', 'READER') AS ID \u2014 swaps CU -> READER.",
          "WHERE CustomerAddress LIKE '%lane%' \u2014 matches addresses containing 'lane'.",
          "UNION \u2014 stacks the two 3-column SELECT queries together.",
          "REPLACE(StaffID, 'ST', 'LIBRARIAN') AS ID + LIKE '%road%' \u2014 handles the staff half."
        ]
      },
      {
        "num": 3,
        "type": "alter",
        "prompt": "Add 'BookISBN' as new column on MsBook table with VARCHAR(20) data type and add a constraint named 'checkBookISBN' on MsBook table to validate BookISBN must start with 'ISBN-'.",
        "hints": "(ALTER TABLE, LIKE)",
        "alter_spec": {
          "table": "MsBook",
          "column": "BookISBN",
          "type_pattern": "^VARCHAR\\s*\\(\\s*20\\s*\\)$",
          "expected_type": "VARCHAR(20)",
          "constraint_name": "checkBookISBN",
          "valid_tests": [
            "ISBN-9780132350884",
            "ISBN-12345"
          ],
          "invalid_tests": [
            "9780132350884",
            "BOOK-ISBN-123",
            "ISBN999",
            ""
          ],
          "like_tip": "For 'starts with ISBN-', put % ONLY at the end: LIKE 'ISBN-%' (don't forget the dash!)."
        },
        "reference_sql": "ALTER TABLE MsBook\nADD BookISBN VARCHAR(20);\n\nALTER TABLE MsBook\nADD CONSTRAINT checkBookISBN\nCHECK (BookISBN LIKE 'ISBN-%');",
        "nudge": "Notice the data type is VARCHAR(20) (not 50!) on MsBook. Add constraint checkBookISBN with CHECK (BookISBN LIKE 'ISBN-%').",
        "explanation": [
          "ALTER TABLE MsBook ADD BookISBN VARCHAR(20); \u2014 adds BookISBN with length 20 to MsBook.",
          "ALTER TABLE MsBook ADD CONSTRAINT checkBookISBN CHECK (BookISBN LIKE 'ISBN-%'); \u2014 validates that values start with 'ISBN-'."
        ]
      },
      {
        "num": 4,
        "type": "select",
        "prompt": "Display TransactionID (obtained from TransactionID in lowercase format), BookTitle, BookPrice for transaction which TransactionID is in 'TR002', 'TR006', and 'TR008'. Then sort it based on quantity bought in ascending format.",
        "hints": "(SELECT, LOWER, ORDER BY, IN)",
        "order_sensitive": true,
        "reference_sql": "SELECT\n    LOWER(td.TransactionID) AS TransactionID,\n    mb.BookTitle,\n    mb.BookPrice\nFROM TransactionDetail td\nJOIN MsBook mb ON td.BookID = mb.BookID\nWHERE td.TransactionID IN ('TR002', 'TR006', 'TR008')\nORDER BY td.Quantity ASC",
        "nudge": "JOIN TransactionDetail (td) and MsBook (mb) on BookID. Use LOWER(td.TransactionID) AS TransactionID, IN ('TR002', 'TR006', 'TR008'), and ORDER BY td.Quantity ASC.",
        "explanation": [
          "LOWER(td.TransactionID) AS TransactionID \u2014 lowercases the ID and names the column TransactionID.",
          "JOIN MsBook mb ON td.BookID = mb.BookID \u2014 pulls BookTitle and BookPrice.",
          "WHERE td.TransactionID IN ('TR002', 'TR006', 'TR008') \u2014 selects only those 3 transactions.",
          "ORDER BY td.Quantity ASC \u2014 sorts from smallest Quantity to largest."
        ]
      },
      {
        "num": 5,
        "type": "view",
        "view_name": "CustomerBookView",
        "prompt": "Create a view named 'CustomerBookView' to display CustomerName, BookTitle, BookPrice for every customer who has done a transaction and was born in the fourth quarter of the year.",
        "hints": "(CREATE VIEW, DISTINCT, SELECT, QUARTER)",
        "order_sensitive": false,
        "reference_sql": "CREATE VIEW CustomerBookView AS\nSELECT DISTINCT\n    mc.CustomerName,\n    mb.BookTitle,\n    mb.BookPrice\nFROM MsCustomer mc\nJOIN TransactionHeader th ON mc.CustomerID = th.CustomerID\nJOIN TransactionDetail td ON th.TransactionID = td.TransactionID\nJOIN MsBook mb ON td.BookID = mb.BookID\nWHERE QUARTER(mc.CustomerDOB) = 4",
        "nudge": "CREATE VIEW CustomerBookView AS SELECT DISTINCT ... Join all 4 tables (MsCustomer -> TransactionHeader -> TransactionDetail -> MsBook) and filter WHERE QUARTER(mc.CustomerDOB) = 4.",
        "explanation": [
          "CREATE VIEW CustomerBookView AS SELECT DISTINCT \u2014 saves the view and deduplicates (Audrey bought Atomic Habits twice!).",
          "4-table JOIN chain links MsCustomer through TransactionHeader and TransactionDetail to MsBook.",
          "WHERE QUARTER(mc.CustomerDOB) = 4 \u2014 keeps customers born in Q4 (October, November, December)."
        ]
      },
      {
        "num": 6,
        "type": "update",
        "target_table": "MsBook",
        "prompt": "Update book data from MsBook by increasing its price by 10000 for every book that has been bought with quantity equals to 2.",
        "hints": "(UPDATE)",
        "order_sensitive": false,
        "reference_sql": "UPDATE MsBook mb\nJOIN TransactionDetail td ON mb.BookID = td.BookID\nSET mb.BookPrice = mb.BookPrice + 10000\nWHERE td.Quantity = 2",
        "nudge": "UPDATE MsBook mb JOIN TransactionDetail td ON mb.BookID = td.BookID SET mb.BookPrice = mb.BookPrice + 10000 WHERE td.Quantity = 2.",
        "explanation": [
          "UPDATE MsBook mb JOIN TransactionDetail td ON mb.BookID = td.BookID \u2014 joins books with transaction quantities.",
          "SET mb.BookPrice = mb.BookPrice + 10000 \u2014 increases the existing price by 10000.",
          "WHERE td.Quantity = 2 \u2014 applies only to books bought with Quantity = 2."
        ]
      },
      {
        "num": 7,
        "type": "delete",
        "target_table": "TransactionHeader",
        "prompt": "Delete transaction data from TransactionHeader for every customer whose CustomerAddress contains 'hill'.",
        "hints": "(DELETE, LIKE)",
        "order_sensitive": false,
        "reference_sql": "DELETE th\nFROM TransactionHeader th\nJOIN MsCustomer mc ON th.CustomerID = mc.CustomerID\nWHERE mc.CustomerAddress LIKE '%hill%'",
        "nudge": "Don't forget th after DELETE! DELETE th FROM TransactionHeader th JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID WHERE mc.CustomerAddress LIKE '%hill%'.",
        "explanation": [
          "DELETE th \u2014 deletes from TransactionHeader only (not MsCustomer).",
          "JOIN MsCustomer mc ON th.CustomerID = mc.CustomerID \u2014 brings in CustomerAddress.",
          "WHERE mc.CustomerAddress LIKE '%hill%' \u2014 deletes transactions of customers whose address contains 'hill'."
        ]
      }
    ]
  }
];
