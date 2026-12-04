import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { 
  User, 
  UserRole, 
  Company, 
  Employee, 
  Attendance, 
  LeaveApplication, 
  PayrollRun, 
  AuditLog, 
  CompanySettings,
  LeaveBalance
} from "./src/types";

// Setup application port
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

// Helper for generating UUIDs
function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

// In-Memory Database State with persistent load/save
let db: {
  companies: Company[];
  users: User[];
  employees: Employee[];
  attendance: Attendance[];
  leaves: LeaveApplication[];
  leaveBalances: LeaveBalance[];
  payroll: PayrollRun[];
  settings: Record<string, CompanySettings>; // keyed by companyId
  auditLogs: AuditLog[];
} = {
  companies: [],
  users: [],
  employees: [],
  attendance: [],
  leaves: [],
  leaveBalances: [],
  payroll: [],
  settings: {},
  auditLogs: []
};

// Log action helper
function logAction(userId: string, userName: string, role: string, module: string, action: string, details: string) {
  const log: AuditLog = {
    id: generateId(),
    userId,
    userName,
    userRole: role,
    module,
    action,
    details,
    timestamp: new Date().toISOString()
  };
  db.auditLogs.unshift(log);
  saveDb();
}

// Load Database from Disk
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const fileData = fs.readFileSync(DB_FILE, "utf-8");
      db = JSON.parse(fileData);
      console.log("Database loaded successfully with", db.employees.length, "employees.");
    } else {
      initializeMockData();
    }
  } catch (e) {
    console.error("Error loading database, initializing clean mock data:", e);
    initializeMockData();
  }
}

// Save Database to Disk
function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write to db.json", e);
  }
}

// Initialize rich mock data
function initializeMockData() {
  console.log("Initializing database with complete production-ready mock dataset...");
  const companyId = "co_default";
  
  // Default Company (Indian Location)
  const defaultCompany: Company = {
    id: companyId,
    name: "Acme Tech Solutions Private Limited",
    registrationNumber: "REG-IN-2026-98765",
    email: "info@acmetech.co.in",
    phone: "+91 80 4123 4567",
    address: "Plot No. 42, Sector 18, Electronic City, Bengaluru, Karnataka - 560100",
    logoUrl: "",
    createdAt: new Date().toISOString()
  };
  
  // Default Users for all Roles
  const users: User[] = [
    {
      id: "usr_super",
      email: "admin@salary.com",
      name: "Sarah Jenkins",
      role: UserRole.SUPER_ADMIN,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_hr",
      email: "hr@salary.com",
      name: "Michael Chang",
      role: UserRole.HR_ADMIN,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_payroll",
      email: "payroll@salary.com",
      name: "Elena Rostova",
      role: UserRole.PAYROLL_MANAGER,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_emp1",
      email: "employee@salary.com",
      name: "Aarav Sharma",
      role: UserRole.EMPLOYEE,
      companyId,
      employeeProfileId: "emp_1",
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_emp2",
      email: "jane@salary.com",
      name: "Priya Patel",
      role: UserRole.EMPLOYEE,
      companyId,
      employeeProfileId: "emp_2",
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_faculty",
      email: "faculty@salary.com",
      name: "Prof. Arthur Pendelton",
      role: UserRole.FACULTY_ADMIN,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_accountant",
      email: "accountant@salary.com",
      name: "Elena Rostova",
      role: UserRole.ACCOUNTANT,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_auditor",
      email: "auditor@salary.com",
      name: "Marcus Vance",
      role: UserRole.AUDITOR,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_viewer",
      email: "viewer@salary.com",
      name: "Clara Oswald",
      role: UserRole.AUTHORIZED_VIEWER,
      companyId,
      isVerified: true,
      createdAt: new Date().toISOString()
    }
  ];

  // Default Company Settings
  const defaultSettings: CompanySettings = {
    company: defaultCompany,
    departments: [
      { id: "dept_eng", name: "Engineering", code: "ENG", managerName: "Sarah Jenkins" },
      { id: "dept_hr", name: "Human Resources", code: "HR", managerName: "Michael Chang" },
      { id: "dept_sales", name: "Sales & Marketing", code: "MKT", managerName: "John Sellers" },
      { id: "dept_finance", name: "Finance & Accounting", code: "FIN", managerName: "Elena Rostova" }
    ],
    designations: [
      { id: "des_se", name: "Senior Software Engineer", departmentId: "dept_eng", grade: "G4" },
      { id: "des_je", name: "Junior Software Engineer", departmentId: "dept_eng", grade: "G2" },
      { id: "des_hrm", name: "HR Manager", departmentId: "dept_hr", grade: "G5" },
      { id: "des_sa", name: "Sales Executive", departmentId: "dept_sales", grade: "G3" },
      { id: "des_pa", name: "Payroll Accountant", departmentId: "dept_finance", grade: "G4" }
    ],
    holidays: [
      { id: "h1", companyId, date: "2026-01-01", name: "New Year's Day", isRecurring: true },
      { id: "h2", companyId, date: "2026-07-04", name: "Independence Day", isRecurring: true },
      { id: "h3", companyId, date: "2026-11-26", name: "Thanksgiving Day", isRecurring: true },
      { id: "h4", companyId, date: "2026-12-25", name: "Christmas Day", isRecurring: true }
    ],
    taxRules: {
      pfRate: 12, // 12% of Basic
      esiRate: 0.75, // 0.75% of Basic
      profTaxThreshold: 15000,
      profTaxAmount: 200,
      incomeTaxSlabs: [
        { min: 0, max: 250000, rate: 0 },
        { min: 250001, max: 500000, rate: 5 },
        { min: 500001, max: 1000000, rate: 10 },
        { min: 1000001, max: 99999999, rate: 20 }
      ]
    },
    weekendRules: {
      saturdayOff: true,
      sundayOff: true
    }
  };

  // Mock Employees with Realistic Monthly INR Salaries (conforming to range instructions)
  const employees: Employee[] = [
    {
      id: "emp_1",
      companyId,
      userId: "usr_emp1",
      employeeId: "EMP-2026-001",
      firstName: "Aarav",
      lastName: "Sharma",
      email: "employee@salary.com",
      phone: "+91 98765 43210",
      department: "Engineering",
      designation: "Senior Software Engineer",
      joiningDate: "2024-03-15",
      status: "Active",
      photoUrl: "",
      bankName: "State Bank of India",
      accountNumber: "30123456789",
      ifscCode: "SBIN0000123",
      branchName: "MG Road Branch, Bangalore",
      salaryStructure: {
        basic: 110000, // SSE Range: ₹80,000 - ₹1,50,000
        hra: 44000,
        da: 11000,
        ta: 0,
        specialAllowance: 15000,
        bonus: 8000,
        pf: 13200,
        esi: 0,
        profTax: 200,
        incomeTax: 16500,
        loanDeduction: 5000,
        otherDeductions: 1000,
        workingDays: 26,
        presentDays: 26,
        absentDays: 0,
        overtimeHours: 8,
        pan: "DFGPM1234E",
        uan: "100912345678",
        pfNumber: "MH/BAN/0012345/000/0001111"
      }
    },
    {
      id: "emp_2",
      companyId,
      userId: "usr_emp2",
      employeeId: "EMP-2026-002",
      firstName: "Priya",
      lastName: "Patel",
      email: "jane@salary.com",
      phone: "+91 99887 76655",
      department: "Human Resources",
      designation: "HR Manager",
      joiningDate: "2023-08-01",
      status: "Active",
      photoUrl: "",
      bankName: "HDFC Bank",
      accountNumber: "501002233445",
      ifscCode: "HDFC0000012",
      branchName: "Palo Alto Square, Mumbai",
      salaryStructure: {
        basic: 45000, // HR Range: ₹30,000 - ₹60,000
        hra: 18000,
        da: 4500,
        ta: 0,
        specialAllowance: 5000,
        bonus: 4000,
        pf: 5400,
        esi: 0,
        profTax: 200,
        incomeTax: 2500,
        loanDeduction: 0,
        otherDeductions: 1500,
        workingDays: 26,
        presentDays: 25,
        absentDays: 1,
        overtimeHours: 0,
        pan: "ABKPD5678B",
        uan: "100987654321",
        pfNumber: "MH/BAN/0012345/000/0002222"
      }
    },
    {
      id: "emp_3",
      companyId,
      employeeId: "EMP-2026-003",
      firstName: "Rajesh",
      lastName: "Kumar",
      email: "rajesh@acme.com",
      phone: "+91 91234 56789",
      department: "Sales & Marketing",
      designation: "Sales Executive",
      joiningDate: "2025-01-10",
      status: "Active",
      photoUrl: "",
      bankName: "ICICI Bank",
      accountNumber: "001234567890",
      ifscCode: "ICIC0000023",
      branchName: "Koramangala, Bangalore",
      salaryStructure: {
        basic: 35000, // Jr / Support Range: ₹25,000 - ₹45,000
        hra: 14000,
        da: 3500,
        ta: 0,
        specialAllowance: 4000,
        bonus: 3000,
        pf: 4200,
        esi: 0,
        profTax: 200,
        incomeTax: 1500,
        loanDeduction: 2000,
        otherDeductions: 500,
        workingDays: 26,
        presentDays: 26,
        absentDays: 0,
        overtimeHours: 12,
        pan: "RJKPK9876K",
        uan: "100976543210",
        pfNumber: "MH/BAN/0012345/000/0003333"
      }
    },
    {
      id: "emp_4",
      companyId,
      employeeId: "EMP-2026-004",
      firstName: "Divya",
      lastName: "Rao",
      email: "sophia@acme.com",
      phone: "+91 95432 10987",
      department: "Engineering",
      designation: "Junior Software Engineer",
      joiningDate: "2025-05-18",
      status: "Active",
      photoUrl: "",
      bankName: "Axis Bank",
      accountNumber: "912010034567",
      ifscCode: "UTIB0000055",
      branchName: "Whitefield, Bangalore",
      salaryStructure: {
        basic: 35000, // Junior Developer Range: ₹25,000 - ₹45,000
        hra: 14000,
        da: 3500,
        ta: 0,
        specialAllowance: 4000,
        bonus: 3000,
        pf: 4200,
        esi: 0,
        profTax: 200,
        incomeTax: 1500,
        loanDeduction: 0,
        otherDeductions: 0,
        workingDays: 26,
        presentDays: 24,
        absentDays: 2,
        overtimeHours: 4,
        pan: "SPHMT4321M",
        uan: "100965432109",
        pfNumber: "MH/BAN/0012345/000/0004444"
      }
    },
    {
      id: "emp_5",
      companyId,
      employeeId: "EMP-2026-005",
      firstName: "Vikram",
      lastName: "Malhotra",
      email: "alex@acme.com",
      phone: "+91 93210 98765",
      department: "Finance & Accounting",
      designation: "Payroll Accountant",
      joiningDate: "2024-11-01",
      status: "Active",
      photoUrl: "",
      bankName: "Punjab National Bank",
      accountNumber: "123456789012",
      ifscCode: "PUNB0123400",
      branchName: "Connaught Place, Delhi",
      salaryStructure: {
        basic: 50000, // Accountant Range: ₹35,000 - ₹70,000
        hra: 20000,
        da: 5000,
        ta: 0,
        specialAllowance: 6000,
        bonus: 5000,
        pf: 6000,
        esi: 0,
        profTax: 200,
        incomeTax: 3000,
        loanDeduction: 3000,
        otherDeductions: 1000,
        workingDays: 26,
        presentDays: 26,
        absentDays: 0,
        overtimeHours: 6,
        pan: "AXWGT8765A",
        uan: "100954321098",
        pfNumber: "MH/BAN/0012345/000/0005555"
      }
    }
  ];

  // Default Leave Balances
  const leaveBalances: LeaveBalance[] = employees.map(emp => ({
    employeeId: emp.id,
    Annual: 15,
    Sick: 10,
    Casual: 8,
    Maternity: 0
  }));

  // Default Leave Applications
  const leaves: LeaveApplication[] = [
    {
      id: "leave_1",
      companyId,
      employeeId: "emp_1",
      employeeName: "Aarav Sharma",
      leaveType: "Annual",
      startDate: "2026-07-10",
      endDate: "2026-07-14",
      totalDays: 5,
      reason: "Family vacation trip",
      status: "Approved",
      appliedDate: "2026-06-20",
      approvedBy: "Michael Chang",
      comments: "Approved. Enjoy your vacation!"
    },
    {
      id: "leave_2",
      companyId,
      employeeId: "emp_3",
      employeeName: "Rajesh Kumar",
      leaveType: "Sick",
      startDate: "2026-06-25",
      endDate: "2026-06-26",
      totalDays: 2,
      reason: "Severe viral fever",
      status: "Approved",
      appliedDate: "2026-06-24",
      approvedBy: "Michael Chang",
      comments: "Get well soon."
    },
    {
      id: "leave_3",
      companyId,
      employeeId: "emp_4",
      employeeName: "Divya Rao",
      leaveType: "Casual",
      startDate: "2026-07-02",
      endDate: "2026-07-02",
      totalDays: 1,
      reason: "Personal urgent bank appointment",
      status: "Pending",
      appliedDate: "2026-06-28"
    }
  ];

  // Generates complete attendance for the current month up to yesterday
  const attendance: Attendance[] = [];
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth(); // Current month index
  
  // Create attendance records for the last 15 days
  for (let d = 1; d < today.getDate(); d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dateObj = new Date(year, month, d);
    const dayOfWeek = dateObj.getDay();
    
    // Skip weekends based on default settings
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    employees.forEach(emp => {
      // Small random variations (Late, Sick leave etc.)
      const rand = Math.random();
      let status: "Present" | "Absent" | "Late" | "Half Day" | "On Leave" = "Present";
      let clockIn = "09:00";
      let clockOut = "18:00";
      let totalHours = 9;

      if (rand < 0.03) {
        status = "Absent";
        clockIn = "";
        clockOut = "";
        totalHours = 0;
      } else if (rand < 0.12) {
        status = "Late";
        clockIn = "09:45";
        totalHours = 8.25;
      } else if (rand < 0.15) {
        status = "Half Day";
        clockIn = "09:00";
        clockOut = "13:00";
        totalHours = 4;
      }

      // Overwrite if they had approved sick leave on June 25 or 26 for Rajesh
      if (emp.id === "emp_3" && (d === 25 || d === 26)) {
        status = "On Leave";
        clockIn = "";
        clockOut = "";
        totalHours = 0;
      }

      attendance.push({
        id: generateId(),
        companyId,
        employeeId: emp.id,
        date: dateStr,
        status,
        clockIn,
        clockOut,
        totalHours
      });
    });
  }

  // Pre-calculated Payroll Runs for May 2026
  const payroll: PayrollRun[] = employees.map(emp => {
    const basic = emp.salaryStructure.basic;
    const hra = emp.salaryStructure.hra;
    const da = emp.salaryStructure.da;
    const specialAllowance = emp.salaryStructure.specialAllowance;
    const bonus = emp.salaryStructure.bonus;
    const overtimeHours = emp.salaryStructure.overtimeHours;
    
    const hourlyRate = basic / 26 / 8;
    const overtimePay = hourlyRate * overtimeHours;

    const totalEarnings = basic + hra + da + specialAllowance + bonus + overtimePay;
    
    const pf = emp.salaryStructure.pf;
    const profTax = emp.salaryStructure.profTax;
    const incomeTax = emp.salaryStructure.incomeTax;
    const loan = emp.salaryStructure.loanDeduction;
    const other = emp.salaryStructure.otherDeductions;

    const totalDeductions = pf + profTax + incomeTax + loan + other;
    const netSalary = Math.max(0, totalEarnings - totalDeductions);

    return {
      id: "pay_" + generateId(),
      companyId,
      employeeId: emp.id,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      employeeCode: emp.employeeId,
      department: emp.department,
      designation: emp.designation,
      month: 5, // May
      year: 2026,
      lopDays: 0,
      attendanceSummary: {
        present: 26,
        absent: 0,
        leave: 0,
        halfDay: 0
      },
      earnings: {
        basic,
        hra,
        da,
        ta: 0,
        specialAllowance,
        bonus,
        incentives: 0,
        overtime: Number(overtimePay.toFixed(2)),
        totalEarnings: Number(totalEarnings.toFixed(2))
      },
      deductions: {
        pf,
        esi: 0,
        profTax,
        incomeTax,
        loan,
        other,
        lopDeduction: 0,
        totalDeductions: Number(totalDeductions.toFixed(2))
      },
      netSalary: Number(netSalary.toFixed(2)),
      status: "Paid",
      paymentDate: "2026-05-31",
      paymentMethod: "Bank Transfer",
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=PAYSLIP-${emp.employeeId}-05-2026`,
      digitalSignature: "ACME-SIGN-KEY-" + generateId().toUpperCase() + "-SHA256",
      createdAt: new Date().toISOString()
    };
  });

  const auditLogs: AuditLog[] = [
    {
      id: generateId(),
      userId: "usr_super",
      userName: "Sarah Jenkins",
      userRole: "Super Admin",
      module: "System Initialization",
      action: "Database Initialized",
      details: "Seed system data configured correctly for company Acme Tech Solutions.",
      timestamp: new Date().toISOString()
    }
  ];

  db = {
    companies: [defaultCompany],
    users,
    employees,
    attendance,
    leaves,
    leaveBalances,
    payroll,
    settings: { [companyId]: defaultSettings },
    auditLogs
  };
  
  saveDb();
}

// Ensure database state is loaded
loadDb();

// Setup API routes
const app = express();
app.use(express.json());

// ---------------- AUTH API ----------------

// Login API
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  // For demo: match password to '123' at the end of pre-defined usernames, or let any user login with 'password'
  const isValidDemoPass = 
    (email === "admin@salary.com" && password === "admin123") ||
    (email === "hr@salary.com" && password === "hr123") ||
    (email === "payroll@salary.com" && password === "payroll123") ||
    (email === "employee@salary.com" && password === "emp123") ||
    (email === "jane@salary.com" && password === "emp123") ||
    (email === "faculty@salary.com" && password === "faculty123") ||
    (email === "accountant@salary.com" && password === "acc123") ||
    (email === "auditor@salary.com" && password === "audit123") ||
    (email === "viewer@salary.com" && password === "view123") ||
    (password === "password");

  if (!user || !isValidDemoPass) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  logAction(user.id, user.name, user.role, "Authentication", "User Login", `Logged in successfully via web interface.`);
  res.json({ user });
});

// Company & Super Admin Registration
app.post("/api/auth/register", (req: Request, res: Response) => {
  const { companyName, registrationNumber, email, phone, address, adminName, adminEmail, adminPassword } = req.body;

  if (!companyName || !email || !adminName || !adminEmail || !adminPassword) {
    res.status(400).json({ error: "All required company and admin information must be provided" });
    return;
  }

  const emailExists = db.users.some(u => u.email.toLowerCase() === adminEmail.toLowerCase());
  if (emailExists) {
    res.status(400).json({ error: "Admin email address already registered" });
    return;
  }

  const newCompanyId = "co_" + generateId();
  const newCompany: Company = {
    id: newCompanyId,
    name: companyName,
    registrationNumber,
    email,
    phone,
    address,
    createdAt: new Date().toISOString()
  };

  const newUser: User = {
    id: "usr_" + generateId(),
    email: adminEmail,
    name: adminName,
    role: UserRole.SUPER_ADMIN,
    companyId: newCompanyId,
    isVerified: false, // will require verification trigger
    createdAt: new Date().toISOString()
  };

  // Add default settings for newly registered company
  const defaultSettings: CompanySettings = {
    company: newCompany,
    departments: [
      { id: "dept_gen", name: "General Administration", code: "GEN" }
    ],
    designations: [
      { id: "des_staff", name: "Staff Member", departmentId: "dept_gen", grade: "G1" }
    ],
    holidays: [],
    taxRules: {
      pfRate: 12,
      esiRate: 0.75,
      profTaxThreshold: 15000,
      profTaxAmount: 200,
      incomeTaxSlabs: [
        { min: 0, max: 250000, rate: 0 },
        { min: 250001, max: 99999999, rate: 10 }
      ]
    },
    weekendRules: {
      saturdayOff: true,
      sundayOff: true
    }
  };

  db.companies.push(newCompany);
  db.users.push(newUser);
  db.settings[newCompanyId] = defaultSettings;
  saveDb();

  logAction(newUser.id, newUser.name, newUser.role, "Authentication", "Company Registration", `Created company ${companyName} and Super Admin user.`);
  res.status(201).json({ user: newUser, company: newCompany });
});

// Mock Forgot Password / Reset Password
app.post("/api/auth/forgot-password", (req: Request, res: Response) => {
  const { email } = req.body;
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    res.status(404).json({ error: "Email address not found in system." });
    return;
  }
  res.json({ message: "Verification link sent successfully. Check your mock inbox." });
});

app.post("/api/auth/reset-password", (req: Request, res: Response) => {
  const { email, newPassword } = req.body;
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  logAction(user.id, user.name, user.role, "Authentication", "Password Reset", "Changed account password successfully.");
  res.json({ message: "Password updated successfully. You can now login with your new credentials." });
});

app.post("/api/auth/verify-email", (req: Request, res: Response) => {
  const { userId } = req.body;
  const user = db.users.find(u => u.id === userId);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  user.isVerified = true;
  saveDb();
  logAction(user.id, user.name, user.role, "Authentication", "Email Verification", "Verified user email successfully.");
  res.json({ user, message: "Email verification successful." });
});


// ---------------- EMPLOYEES API ----------------

// GET Employees list with search, filter, pagination
app.get("/api/employees", (req: Request, res: Response) => {
  const { companyId, search, department, designation, status, page = 1, limit = 10 } = req.query;
  
  let list = db.employees.filter(e => e.companyId === (companyId || "co_default"));

  if (search) {
    const s = String(search).toLowerCase();
    list = list.filter(e => 
      e.firstName.toLowerCase().includes(s) || 
      e.lastName.toLowerCase().includes(s) || 
      e.email.toLowerCase().includes(s) || 
      e.employeeId.toLowerCase().includes(s)
    );
  }

  if (department && department !== "All") {
    list = list.filter(e => e.department === department);
  }

  if (designation && designation !== "All") {
    list = list.filter(e => e.designation === designation);
  }

  if (status && status !== "All") {
    list = list.filter(e => e.status === status);
  }

  // Pagination
  const p = Number(page);
  const l = Number(limit);
  const total = list.length;
  const paginated = list.slice((p - 1) * l, p * l);

  res.json({
    data: paginated,
    total,
    page: p,
    limit: l,
    totalPages: Math.ceil(total / l)
  });
});

// GET single employee profile
app.get("/api/employees/:id", (req: Request, res: Response) => {
  const emp = db.employees.find(e => e.id === req.params.id);
  if (!emp) {
    res.status(404).json({ error: "Employee not found." });
    return;
  }
  const balance = db.leaveBalances.find(b => b.employeeId === emp.id) || { Annual: 15, Sick: 10, Casual: 8, Maternity: 0 };
  res.json({ employee: emp, leaveBalance: balance });
});

// CREATE employee
app.post("/api/employees", (req: Request, res: Response) => {
  const empData: Partial<Employee> = req.body;
  if (!empData.firstName || !empData.lastName || !empData.email || !empData.employeeId) {
    res.status(400).json({ error: "Missing required employee fields" });
    return;
  }

  const id = "emp_" + generateId();
  const companyId = empData.companyId || "co_default";

  // Check unique email and employee code
  const codeExists = db.employees.some(e => e.companyId === companyId && e.employeeId === empData.employeeId);
  if (codeExists) {
    res.status(400).json({ error: "Employee Code already exists inside company" });
    return;
  }

  const newEmployee: Employee = {
    id,
    companyId,
    employeeId: empData.employeeId,
    firstName: empData.firstName,
    lastName: empData.lastName,
    email: empData.email,
    phone: empData.phone || "",
    department: empData.department || "General Administration",
    designation: empData.designation || "Staff Member",
    joiningDate: empData.joiningDate || new Date().toISOString().split("T")[0],
    status: empData.status || "Active",
    photoUrl: empData.photoUrl || "",
    bankName: empData.bankName || "",
    accountNumber: empData.accountNumber || "",
    ifscCode: empData.ifscCode || "",
    branchName: empData.branchName || "",
    salaryStructure: empData.salaryStructure || {
      basic: 30000,
      hra: 12000,
      da: 3000,
      ta: 1500,
      bonus: 0,
      incentives: 0,
      pf: 3600,
      esi: 225,
      profTax: 200,
      incomeTax: 1500
    }
  };

  // Create an Employee Portal login user automatically
  const loginUser: User = {
    id: "usr_" + generateId(),
    email: newEmployee.email,
    name: `${newEmployee.firstName} ${newEmployee.lastName}`,
    role: UserRole.EMPLOYEE,
    companyId,
    employeeProfileId: id,
    isVerified: true,
    createdAt: new Date().toISOString()
  };

  newEmployee.userId = loginUser.id;

  db.employees.push(newEmployee);
  db.users.push(loginUser);
  db.leaveBalances.push({
    employeeId: id,
    Annual: 15,
    Sick: 10,
    Casual: 8,
    Maternity: 0
  });

  saveDb();

  logAction("system", "System Engine", "System", "Employee Module", "Create Employee", `Registered Employee ${newEmployee.firstName} ${newEmployee.lastName} (${newEmployee.employeeId})`);
  res.status(201).json(newEmployee);
});

// UPDATE Employee
app.put("/api/employees/:id", (req: Request, res: Response) => {
  const empIndex = db.employees.findIndex(e => e.id === req.params.id);
  if (empIndex === -1) {
    res.status(404).json({ error: "Employee not found." });
    return;
  }

  const updated = { ...db.employees[empIndex], ...req.body };
  db.employees[empIndex] = updated;
  saveDb();

  logAction("system", "System Engine", "System", "Employee Module", "Update Employee", `Updated Details for ${updated.firstName} ${updated.lastName}`);
  res.json(updated);
});

// DELETE Employee
app.delete("/api/employees/:id", (req: Request, res: Response) => {
  const emp = db.employees.find(e => e.id === req.params.id);
  if (!emp) {
    res.status(404).json({ error: "Employee not found." });
    return;
  }

  // Remove Employee profile, leave balances, logins
  db.employees = db.employees.filter(e => e.id !== req.params.id);
  db.users = db.users.filter(u => u.employeeProfileId !== req.params.id);
  db.leaveBalances = db.leaveBalances.filter(b => b.employeeId !== req.params.id);
  saveDb();

  logAction("system", "System Engine", "System", "Employee Module", "Delete Employee", `Removed employee record of ${emp.firstName} ${emp.lastName}`);
  res.json({ message: "Employee successfully deleted" });
});


// ---------------- ATTENDANCE API ----------------

// GET Attendance for specific date and filters
app.get("/api/attendance", (req: Request, res: Response) => {
  const { date, companyId = "co_default" } = req.query;
  const targetDate = String(date || new Date().toISOString().split("T")[0]);

  // Find all active employees to ensure we have list
  const activeEmps = db.employees.filter(e => e.companyId === companyId && e.status === "Active");
  
  // Find or generate missing records on the fly for the UI
  const records = activeEmps.map(emp => {
    let rec = db.attendance.find(a => a.employeeId === emp.id && a.date === targetDate);
    if (!rec) {
      // Return unlogged draft structure
      rec = {
        id: "",
        companyId: String(companyId),
        employeeId: emp.id,
        date: targetDate,
        status: "Absent",
        clockIn: "",
        clockOut: "",
        totalHours: 0
      };
    }
    return {
      ...rec,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      department: emp.department,
      designation: emp.designation,
      employeeCode: emp.employeeId
    };
  });

  res.json(records);
});

// Save Daily Attendance
app.post("/api/attendance/bulk", (req: Request, res: Response) => {
  const { records } = req.body; // Array of items
  if (!Array.isArray(records)) {
    res.status(400).json({ error: "Expected array of records." });
    return;
  }

  records.forEach((rec: Partial<Attendance>) => {
    if (!rec.employeeId || !rec.date) return;

    // Remove old matching record
    db.attendance = db.attendance.filter(a => !(a.employeeId === rec.employeeId && a.date === rec.date));

    db.attendance.push({
      id: rec.id || generateId(),
      companyId: rec.companyId || "co_default",
      employeeId: rec.employeeId,
      date: rec.date,
      status: rec.status || "Present",
      clockIn: rec.clockIn || "",
      clockOut: rec.clockOut || "",
      totalHours: Number(rec.totalHours) || 0,
      remarks: rec.remarks || ""
    });
  });

  saveDb();
  res.json({ message: "Attendance logs saved successfully." });
});

// Single clock-in/out for Employee Portal
app.post("/api/attendance/clock", (req: Request, res: Response) => {
  const { employeeId, date, time, type } = req.body; // type: 'in' | 'out'
  if (!employeeId || !date || !time) {
    res.status(400).json({ error: "Missing clock-in data" });
    return;
  }

  let record = db.attendance.find(a => a.employeeId === employeeId && a.date === date);

  if (!record) {
    record = {
      id: generateId(),
      companyId: "co_default",
      employeeId,
      date,
      status: "Present",
      clockIn: "",
      clockOut: "",
      totalHours: 0
    };
    db.attendance.push(record);
  }

  if (type === "in") {
    record.clockIn = time;
    record.status = "Present";
    // Check if after 09:30 for 'Late' flag
    const [h, m] = time.split(":").map(Number);
    if (h > 9 || (h === 9 && m > 30)) {
      record.status = "Late";
    }
  } else {
    record.clockOut = time;
    if (record.clockIn) {
      const [inH, inM] = record.clockIn.split(":").map(Number);
      const [outH, outM] = time.split(":").map(Number);
      const hrs = (outH - inH) + (outM - inM) / 60;
      record.totalHours = Math.round(hrs * 100) / 100;
      if (record.totalHours < 4) {
        record.status = "Half Day";
      }
    }
  }

  saveDb();
  res.json(record);
});

// CSV Attendance Import Mock Parsing
app.post("/api/attendance/import-csv", (req: Request, res: Response) => {
  const { csvText, date, companyId = "co_default" } = req.body;
  if (!csvText || !date) {
    res.status(400).json({ error: "No data or target date provided." });
    return;
  }

  const lines = String(csvText).split("\n");
  let importCount = 0;

  lines.forEach(line => {
    const parts = line.split(",").map(p => p.trim());
    if (parts.length < 2) return;
    const empCode = parts[0];
    const status = parts[1] as any; // 'Present', 'Absent', etc.

    const emp = db.employees.find(e => e.companyId === companyId && e.employeeId === empCode);
    if (emp) {
      db.attendance = db.attendance.filter(a => !(a.employeeId === emp.id && a.date === date));
      db.attendance.push({
        id: generateId(),
        companyId,
        employeeId: emp.id,
        date,
        status: ["Present", "Absent", "Late", "Half Day"].includes(status) ? status : "Present",
        clockIn: status === "Present" ? "09:00" : "",
        clockOut: status === "Present" ? "18:00" : "",
        totalHours: status === "Present" ? 9 : 0
      });
      importCount++;
    }
  });

  saveDb();
  res.json({ message: `Successfully imported logs for ${importCount} employees.` });
});


// ---------------- LEAVE API ----------------

// GET Leave list
app.get("/api/leaves", (req: Request, res: Response) => {
  const { companyId = "co_default" } = req.query;
  const list = db.leaves.filter(l => l.companyId === companyId);
  res.json(list);
});

// Apply Leave
app.post("/api/leaves", (req: Request, res: Response) => {
  const { employeeId, leaveType, startDate, endDate, reason, companyId = "co_default" } = req.body;
  if (!employeeId || !leaveType || !startDate || !endDate) {
    res.status(400).json({ error: "Missing leave parameters." });
    return;
  }

  const emp = db.employees.find(e => e.id === employeeId);
  if (!emp) {
    res.status(404).json({ error: "Employee profile not found" });
    return;
  }

  // Calculate days
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  const newLeave: LeaveApplication = {
    id: "leave_" + generateId(),
    companyId,
    employeeId,
    employeeName: `${emp.firstName} ${emp.lastName}`,
    leaveType,
    startDate,
    endDate,
    totalDays,
    reason: reason || "",
    status: "Pending",
    appliedDate: new Date().toISOString().split("T")[0]
  };

  db.leaves.unshift(newLeave);
  saveDb();

  logAction(emp.userId || "system", `${emp.firstName} ${emp.lastName}`, "Employee", "Leave Module", "Apply Leave", `Requested ${totalDays} days of ${leaveType} leave.`);
  res.status(201).json(newLeave);
});

// Approve/Reject Leave
app.post("/api/leaves/:id/review", (req: Request, res: Response) => {
  const { status, comments, reviewerName } = req.body;
  if (!status || !reviewerName) {
    res.status(400).json({ error: "Missing review status or author." });
    return;
  }

  const leave = db.leaves.find(l => l.id === req.params.id);
  if (!leave) {
    res.status(404).json({ error: "Leave application not found." });
    return;
  }

  leave.status = status;
  leave.comments = comments || "";
  leave.approvedBy = reviewerName;

  // If approved, deduct leave balance
  if (status === "Approved") {
    const bal = db.leaveBalances.find(b => b.employeeId === leave.employeeId);
    if (bal) {
      const typeKey = leave.leaveType as keyof LeaveBalance;
      if (typeof bal[typeKey] === "number") {
        (bal[typeKey] as number) = Math.max(0, (bal[typeKey] as number) - leave.totalDays);
      }
    }
    // Also log attendance override for leave days
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      // Mark as On Leave on those days
      db.attendance = db.attendance.filter(a => !(a.employeeId === leave.employeeId && a.date === dateStr));
      db.attendance.push({
        id: generateId(),
        companyId: leave.companyId,
        employeeId: leave.employeeId,
        date: dateStr,
        status: "On Leave",
        clockIn: "",
        clockOut: "",
        totalHours: 0
      });
    }
  }

  saveDb();
  logAction("system", reviewerName, "Admin Reviewer", "Leave Module", "Review Leave", `Reviewed and marked leave request leave_1 ${status}.`);
  res.json(leave);
});


// ---------------- PAYROLL API ----------------

// GET Payroll run list for a specific period
app.get("/api/payroll", (req: Request, res: Response) => {
  const { month, year, companyId = "co_default" } = req.query;
  let list = db.payroll.filter(p => p.companyId === companyId);
  if (month) list = list.filter(p => p.month === Number(month));
  if (year) list = list.filter(p => p.year === Number(year));
  res.json(list);
});

// Calculate Salary Breakdown preview for single/all active employees before confirming
app.post("/api/payroll/calculate-preview", (req: Request, res: Response) => {
  const { employeeId, month, year, companyId = "co_default" } = req.body;
  if (!month || !year) {
    res.status(400).json({ error: "Month and Year are required." });
    return;
  }

  const m = Number(month);
  const y = Number(year);

  // Filter employees
  let targetEmployees = db.employees.filter(e => e.companyId === companyId && e.status === "Active");
  if (employeeId && employeeId !== "All") {
    targetEmployees = targetEmployees.filter(e => e.id === employeeId);
  }

  const previews = targetEmployees.map(emp => {
    // Count attendance logs if they exist
    const attendanceRecords = db.attendance.filter(a => 
      a.employeeId === emp.id && 
      a.date.startsWith(`${y}-${String(m).padStart(2, "0")}`)
    );

    let workingDays = Number(emp.salaryStructure.workingDays || 26);
    let absentDays = 0;
    let leaveDays = 0;
    let halfDays = 0;
    let presentDays = workingDays;
    let overtimeHours = Number(emp.salaryStructure.overtimeHours || 0);

    if (attendanceRecords.length > 0) {
      absentDays = attendanceRecords.filter(a => a.status === "Absent").length;
      leaveDays = attendanceRecords.filter(a => a.status === "On Leave").length;
      halfDays = attendanceRecords.filter(a => a.status === "Half Day").length;
      
      // Calculate loss of pay days: Absent days + (Half days * 0.5)
      const lopDays = absentDays + (halfDays * 0.5);
      presentDays = Math.max(0, workingDays - lopDays);

      // Sum overtime hours: each day totalHours exceeding 8
      let sumOvertime = 0;
      attendanceRecords.forEach(a => {
        if (a.totalHours > 8) {
          sumOvertime += (a.totalHours - 8);
        }
      });
      if (sumOvertime > 0) {
        overtimeHours = sumOvertime;
      }
    } else {
      // No attendance logs for this month yet, use employee's structural values
      presentDays = Number(emp.salaryStructure.presentDays !== undefined ? emp.salaryStructure.presentDays : workingDays);
      absentDays = Number(emp.salaryStructure.absentDays !== undefined ? emp.salaryStructure.absentDays : (workingDays - presentDays));
      overtimeHours = Number(emp.salaryStructure.overtimeHours || 0);
    }

    const lopDays = workingDays - presentDays;
    const basicSalary = Number(emp.salaryStructure.basic);
    
    // Explicit LOP Deduction itemized
    const lopDeduction = Math.round((basicSalary / workingDays) * lopDays);

    const hra = Number(emp.salaryStructure.hra);
    const da = Number(emp.salaryStructure.da);
    const specialAllowance = Number(emp.salaryStructure.specialAllowance || 0);
    const bonus = Number(emp.salaryStructure.bonus || 0);

    // Overtime Pay (Grounded hourly)
    const hourlyRate = basicSalary / 26 / 8;
    const overtimePay = Math.round(hourlyRate * overtimeHours);

    // Gross Salary = Basic + HRA + DA + Special Allowance + Bonus + Overtime
    const totalEarnings = basicSalary + hra + da + specialAllowance + bonus + overtimePay;

    // Deductions
    const pf = Math.round((basicSalary - lopDeduction) * 0.12); // 12% of earned basic salary
    const profTax = 200;
    const incomeTax = Number(emp.salaryStructure.incomeTax || 0);
    const loan = Number(emp.salaryStructure.loanDeduction || 0);
    const other = Number(emp.salaryStructure.otherDeductions || 0);

    const totalDeductions = pf + profTax + incomeTax + loan + other + lopDeduction;
    const netSalary = Math.max(0, totalEarnings - totalDeductions);

    return {
      employeeId: emp.id,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      employeeCode: emp.employeeId,
      department: emp.department,
      designation: emp.designation,
      month: m,
      year: y,
      lopDays: Number(lopDays.toFixed(1)),
      pan: emp.salaryStructure.pan || "PAN-NOTFOUND",
      uan: emp.salaryStructure.uan || "UAN-NOTFOUND",
      pfNumber: emp.salaryStructure.pfNumber || "PF-NOTFOUND",
      bankName: emp.bankName || "NOTFOUND",
      accountNumber: emp.accountNumber || "NOTFOUND",
      ifscCode: emp.ifscCode || "NOTFOUND",
      workingDays: Number(workingDays),
      presentDays: Number(presentDays.toFixed(1)),
      attendanceSummary: {
        present: Number(presentDays.toFixed(1)),
        absent: Number(absentDays.toFixed(1)),
        leave: leaveDays,
        halfDay: halfDays
      },
      earnings: {
        basic: Number(basicSalary.toFixed(2)),
        hra: Number(hra.toFixed(2)),
        da: Number(da.toFixed(2)),
        ta: 0,
        specialAllowance: Number(specialAllowance.toFixed(2)),
        bonus: Number(bonus.toFixed(2)),
        incentives: 0,
        overtime: Number(overtimePay.toFixed(2)),
        totalEarnings: Number(totalEarnings.toFixed(2))
      },
      deductions: {
        pf: Number(pf.toFixed(2)),
        esi: 0,
        profTax: Number(profTax.toFixed(2)),
        incomeTax: Number(incomeTax.toFixed(2)),
        loan: Number(loan.toFixed(2)),
        other: Number(other.toFixed(2)),
        lopDeduction: Number(lopDeduction.toFixed(2)),
        totalDeductions: Number(totalDeductions.toFixed(2))
      },
      netSalary: Number(netSalary.toFixed(2))
    };
  });

  res.json(previews);
});

// Create/Confirm Payroll Runs & Payslips
app.post("/api/payroll/generate", (req: Request, res: Response) => {
  const { runs, companyId = "co_default", operatorId, operatorName, operatorRole } = req.body;
  if (!Array.isArray(runs) || runs.length === 0) {
    res.status(400).json({ error: "No payroll calculation runs supplied." });
    return;
  }

  const generatedRuns: PayrollRun[] = [];

  runs.forEach(run => {
    // Delete duplicate previous run if they generate again
    db.payroll = db.payroll.filter(p => !(p.employeeId === run.employeeId && p.month === run.month && p.year === run.year));

    const finalRun: PayrollRun = {
      id: "pay_" + generateId(),
      companyId,
      employeeId: run.employeeId,
      employeeName: run.employeeName,
      employeeCode: run.employeeCode,
      department: run.department,
      designation: run.designation,
      month: run.month,
      year: run.year,
      lopDays: run.lopDays,
      pan: run.pan,
      uan: run.uan,
      pfNumber: run.pfNumber,
      bankName: run.bankName,
      accountNumber: run.accountNumber,
      ifscCode: run.ifscCode,
      workingDays: run.workingDays,
      presentDays: run.presentDays,
      attendanceSummary: run.attendanceSummary,
      earnings: run.earnings,
      deductions: run.deductions,
      netSalary: run.netSalary,
      status: "Draft",
      auditStatus: "NA",
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=PAYSLIP-${run.employeeCode}-${String(run.month).padStart(2, "0")}-${run.year}`,
      digitalSignature: "ACME-SIGN-KEY-" + generateId().toUpperCase() + "-SHA256",
      createdAt: new Date().toISOString()
    };

    db.payroll.push(finalRun);
    generatedRuns.push(finalRun);
  });

  saveDb();
  
  const opId = operatorId || "usr_payroll";
  const opName = operatorName || "Elena Rostova";
  const opRole = operatorRole || "Payroll Manager";
  logAction(opId, opName, opRole, "Payroll Engine", "Generate Payroll Drafts", `Generated salary draft payslips for ${runs.length} employees.`);
  res.json({ message: "Payroll drafts generated successfully.", data: generatedRuns });
});

// Update/Edit single payroll run (for Accountant correcting errors)
app.put("/api/payroll/:id", (req: Request, res: Response) => {
  const { earnings, deductions, netSalary, lopDays, attendanceSummary, operatorId, operatorName, operatorRole } = req.body;
  const run = db.payroll.find(p => p.id === req.params.id);
  if (!run) {
    res.status(404).json({ error: "Payroll run record not found" });
    return;
  }
  if (run.status === "Paid") {
    res.status(400).json({ error: "Cannot modify a finalized/paid payroll run" });
    return;
  }
  
  if (earnings) run.earnings = earnings;
  if (deductions) run.deductions = deductions;
  if (netSalary !== undefined) run.netSalary = netSalary;
  if (lopDays !== undefined) run.lopDays = lopDays;
  if (attendanceSummary) run.attendanceSummary = attendanceSummary;
  
  // Reset audit status to 'NA' on modification (Fig 7 flowchart!)
  run.auditStatus = 'NA';
  run.auditComment = '';
  run.auditorName = '';
  run.auditedAt = '';
  
  saveDb();
  
  const opId = operatorId || "usr_payroll";
  const opName = operatorName || "Elena Rostova";
  const opRole = operatorRole || "Payroll Manager";
  logAction(
    opId,
    opName,
    opRole,
    "Payroll Engine",
    "Modify Payroll Draft",
    `Corrected salary record for ${run.employeeName} (${run.employeeCode}). Status reset to pending audit.`
  );
  
  res.json({ success: true, data: run });
});

// Audit single payroll run (for Auditor auditing reports)
app.post("/api/payroll/:id/audit", (req: Request, res: Response) => {
  const { auditStatus, auditComment, auditorName } = req.body;
  const run = db.payroll.find(p => p.id === req.params.id);
  if (!run) {
    res.status(404).json({ error: "Payroll run record not found" });
    return;
  }
  
  run.auditStatus = auditStatus; // 'NA' | 'Passed' | 'Failed'
  run.auditComment = auditComment || "";
  run.auditorName = auditorName || "Marcus Vance";
  run.auditedAt = new Date().toISOString();
  saveDb();

  logAction(
    "usr_auditor", 
    auditorName || "Marcus Vance", 
    "Auditor", 
    "Auditing Module", 
    "Audit Payroll", 
    `Audited payroll of ${run.employeeName} (${run.employeeCode}) and marked as ${auditStatus}.${auditComment ? ' Note: ' + auditComment : ''}`
  );

  res.json({ success: true, data: run });
});

// Update Payroll / Process payment state
app.post("/api/payroll/pay", (req: Request, res: Response) => {
  const { ids, paymentMethod = "Bank Transfer", operatorId, operatorName, operatorRole } = req.body;
  if (!Array.isArray(ids)) {
    res.status(400).json({ error: "Missing payroll IDs." });
    return;
  }

  db.payroll.forEach(run => {
    if (ids.includes(run.id)) {
      run.status = "Paid";
      run.paymentDate = new Date().toISOString().split("T")[0];
      run.paymentMethod = paymentMethod;
    }
  });

  saveDb();
  
  const opId = operatorId || "usr_payroll";
  const opName = operatorName || "Elena Rostova";
  const opRole = operatorRole || "Payroll Manager";
  logAction(opId, opName, opRole, "Payroll Engine", "Payroll Finalization", `Approved and disbursed salary for ${ids.length} employees via ${paymentMethod}.`);
  res.json({ message: "Payments processed successfully." });
});


// ---------------- SETTINGS API ----------------

// GET Company system settings
app.get("/api/settings", (req: Request, res: Response) => {
  const { companyId = "co_default" } = req.query;
  const set = db.settings[String(companyId)];
  if (!set) {
    res.status(404).json({ error: "Settings not found for company." });
    return;
  }
  res.json(set);
});

// SAVE Settings
app.put("/api/settings", (req: Request, res: Response) => {
  const { companyId = "co_default", operatorId, operatorName, operatorRole } = req.body;
  if (!db.settings[companyId]) {
    res.status(404).json({ error: "Company settings record not found." });
    return;
  }

  const { operatorId: _, operatorName: __, operatorRole: ___, ...settingsData } = req.body;

  db.settings[companyId] = {
    ...db.settings[companyId],
    ...settingsData
  };
  saveDb();

  const opId = operatorId || "usr_super";
  const opName = operatorName || "Sarah Jenkins";
  const opRole = operatorRole || "Super Admin";
  
  logAction(
    opId, 
    opName, 
    opRole, 
    "Settings Module", 
    "System Modifications", 
    `Updated company configurations (PF Rate: ${settingsData.taxRules?.pfRate}%, ESI Rate: ${settingsData.taxRules?.esiRate}%).`
  );

  res.json(db.settings[companyId]);
});

// GET Audit Logs
app.get("/api/reports/audit", (req: Request, res: Response) => {
  res.json(db.auditLogs);
});


// ---------------- AI ASSISTANT ENTERPRISE INTELLIGENCE ----------------

let aiClient: any = null;
try {
  if (process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client initialized successfully.");
  }
} catch (e) {
  console.error("Failed to initialize Gemini API Client:", e);
}

// AI Smart Search & Assistant Route
app.post("/api/ai/ask", async (req: Request, res: Response) => {
  const { query, activeTab } = req.body;
  if (!query) {
    res.status(400).json({ error: "Query is required" });
    return;
  }

  // Gather database facts for context-aware assistance
  const totalEmployees = db.employees.length;
  const activeEmployees = db.employees.filter(e => e.status === 'Active').length;
  const departments = Array.from(new Set(db.employees.map(e => e.department)));
  const totalPayrollRuns = db.payroll.length;
  const paidRuns = db.payroll.filter(p => p.status === 'Paid');
  const unpaidRuns = db.payroll.filter(p => p.status === 'Draft');
  const totalDisbursed = paidRuns.reduce((acc, r) => acc + r.netSalary, 0);
  
  // Search matching employees
  const lowerQuery = query.toLowerCase();
  const matchedEmployees = db.employees.filter(e => 
    e.firstName.toLowerCase().includes(lowerQuery) ||
    e.lastName.toLowerCase().includes(lowerQuery) ||
    e.employeeId.toLowerCase().includes(lowerQuery) ||
    e.department.toLowerCase().includes(lowerQuery) ||
    e.designation.toLowerCase().includes(lowerQuery)
  ).slice(0, 5).map(e => ({
    id: e.id,
    name: `${e.firstName} ${e.lastName}`,
    code: e.employeeId,
    dept: e.department,
    role: e.designation,
    salary: e.salaryStructure?.basic,
    status: e.status
  }));

  // Quick action matches
  const actions = [];
  if (lowerQuery.includes("payroll") || lowerQuery.includes("run") || lowerQuery.includes("disburse") || lowerQuery.includes("pay")) {
    actions.push({ label: "Run Payroll Engine", tab: "payroll", description: "Calculate, edit and disburse company salaries." });
  }
  if (lowerQuery.includes("employee") || lowerQuery.includes("staff") || lowerQuery.includes("onboard") || lowerQuery.includes("add")) {
    actions.push({ label: "Manage Employees", tab: "employees", description: "Onboard new staff, edit records, view salaries." });
  }
  if (lowerQuery.includes("leave") || lowerQuery.includes("sick") || lowerQuery.includes("vacation")) {
    actions.push({ label: "Review Leave Requests", tab: "leaves", description: "Approve or reject pending staff leave applications." });
  }
  if (lowerQuery.includes("audit") || lowerQuery.includes("discrepancy") || lowerQuery.includes("verify") || lowerQuery.includes("compliance")) {
    actions.push({ label: "Auditing Quality", tab: "auditing", description: "Verify financial compliance and run audit checks." });
  }
  if (lowerQuery.includes("report") || lowerQuery.includes("chart") || lowerQuery.includes("analytics")) {
    actions.push({ label: "View Reports & Charts", tab: "reports", description: "Analyze payroll breakdowns and historical logs." });
  }

  // AI response generation
  let aiResponse = "";
  if (aiClient) {
    try {
      const systemPrompt = `You are the core intelligence system of SalaryFlow Enterprise.
You have access to the following real-time database summary:
- Total Onboarded Staff: ${totalEmployees} (${activeEmployees} active, ${totalEmployees - activeEmployees} on leave or inactive)
- Active Departments: ${departments.join(", ")}
- Total Payroll Runs Generated: ${totalPayrollRuns} (${paidRuns.length} finalized/paid, ${unpaidRuns.length} drafts remaining)
- Total Disbursed Salary to Date: $${totalDisbursed.toLocaleString()}
- Current workspace active tab is: "${activeTab || 'dashboard'}"

Keep your answers extremely concise (max 3 sentences). Direct, humble, professional. Do not use markdown titles. Avoid flowery speech. Point the user to appropriate actions if they ask how to do something.
If the user's query matches any employee names or questions about staff, answer directly using the details provided.`;

      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: query,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.3,
        }
      });
      aiResponse = response.text || "I was unable to generate an analysis.";
    } catch (err: any) {
      console.error("Gemini API invocation error:", err);
      aiResponse = `Gemini client error: ${err.message}. Defaulting to integrated rule-engine.`;
    }
  }

  // If Gemini is not set up or failed, provide robust rule-based answers
  if (!aiResponse || aiResponse.startsWith("Gemini client error")) {
    const isError = aiResponse.startsWith("Gemini client error");
    if (lowerQuery.includes("how many") || lowerQuery.includes("count") || lowerQuery.includes("total staff")) {
      aiResponse = `SalaryFlow is managing ${totalEmployees} registered employees across ${departments.length} departments. Currently, ${activeEmployees} are actively working and logged on the roster.`;
    } else if (lowerQuery.includes("payroll") || lowerQuery.includes("disbursed") || lowerQuery.includes("cost") || lowerQuery.includes("spent")) {
      aiResponse = `The company has processed ${paidRuns.length} payroll disbursements, totaling $${totalDisbursed.toLocaleString()} in net payouts. There are currently ${unpaidRuns.length} unpaid payroll records in the queue.`;
    } else if (lowerQuery.includes("audit") || lowerQuery.includes("compliance") || lowerQuery.includes("failed")) {
      const failedRuns = db.payroll.filter(p => p.auditStatus === "Failed");
      aiResponse = `Compliance audit check is online. Currently, ${failedRuns.length} payroll records have been flagged as "Failed" by Marcus Vance (Auditor). You must correct these under the Payroll Engine or Auditing tabs before disbursement.`;
    } else if (lowerQuery.includes("leaves") || lowerQuery.includes("vacation") || lowerQuery.includes("sick")) {
      const pendingLeaves = db.leaves.filter(l => l.status === "Pending").length;
      aiResponse = `There are currently ${pendingLeaves} pending leave applications requiring approval. You can manage these under the Leave Requests tab.`;
    } else if (matchedEmployees.length > 0) {
      const first = matchedEmployees[0];
      aiResponse = `Found staff member ${first.name} (${first.code}). They work as a ${first.role} in ${first.dept} with a status of "${first.status}".`;
    } else {
      aiResponse = `${isError ? 'Using offline-mode: ' : ''}Welcome to the SalaryFlow Enterprise AI search assistant! I can query our roster of ${totalEmployees} staff members, find payroll records, check compliance statuses, or navigate you to any module instantly. Try searching for an employee's name or asking "How much have we spent on payroll?".`;
    }
  }

  res.json({
    employees: matchedEmployees,
    actions,
    answer: aiResponse
  });
});


// ---------------- SYSTEM ENTRYPOINT FALLBACKS ----------------

// Vite configuration for Express full-stack rendering
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Salary Management Server listening on http://localhost:${PORT}`);
  });
}

startServer();
