/**
 * Salary Management System Types
 */

export enum UserRole {
  SUPER_ADMIN = 'Super Admin',
  HR_ADMIN = 'HR Admin',
  PAYROLL_MANAGER = 'Payroll Manager',
  EMPLOYEE = 'Employee',
  FACULTY_ADMIN = 'Faculty Admin',
  ACCOUNTANT = 'Accountant',
  AUDITOR = 'Auditor',
  AUTHORIZED_VIEWER = 'Authorized Viewer'
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId: string;
  employeeProfileId?: string; // Links to Employee if role is EMPLOYEE
  isVerified: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  registrationNumber?: string;
  email: string;
  phone?: string;
  address?: string;
  logoUrl?: string;
  createdAt: string;
}

export interface SalaryStructure {
  basic: number;
  hra: number;
  da: number;
  ta?: number; // kept for backward compatibility
  specialAllowance?: number;
  bonus: number;
  incentives?: number; // kept for backward compatibility
  pf: number; // Provident Fund deduction
  esi?: number; // kept for backward compatibility
  profTax: number; // Professional Tax
  incomeTax: number; // TDS / Income Tax deduction
  loanDeduction?: number;
  otherDeductions?: number;
  workingDays?: number;
  presentDays?: number;
  absentDays?: number;
  overtimeHours?: number;
  pan?: string;
  uan?: string;
  pfNumber?: string;
}

export interface Employee {
  id: string;
  companyId: string;
  userId?: string; // Links to user login if created
  employeeId: string; // Company-specific visual ID (e.g. EMP-001)
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  status: 'Active' | 'Inactive' | 'Terminated' | 'On Leave';
  photoUrl?: string;
  
  // Bank Details
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
  
  // Salary Structure
  salaryStructure: SalaryStructure;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'On Leave';

export interface Attendance {
  id: string;
  companyId: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  clockIn?: string; // HH:MM
  clockOut?: string; // HH:MM
  totalHours?: number;
  remarks?: string;
}

export type LeaveType = 'Annual' | 'Sick' | 'Casual' | 'Maternity/Paternity' | 'Unpaid';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveApplication {
  id: string;
  companyId: string;
  employeeId: string;
  employeeName: string;
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  appliedDate: string;
  approvedBy?: string; // Name of Admin
  comments?: string;
}

export interface LeaveBalance {
  employeeId: string;
  Annual: number;
  Sick: number;
  Casual: number;
  Maternity: number; // Standard static or accrued
}

export interface PayrollRun {
  id: string;
  companyId: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  designation: string;
  month: number; // 1 - 12
  year: number;
  lopDays: number; // Loss of Pay days
  pan?: string;
  uan?: string;
  pfNumber?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  workingDays?: number;
  presentDays?: number;
  attendanceSummary: {
    present: number;
    absent: number;
    leave: number;
    halfDay: number;
  };
  
  // Salary Breakdown
  earnings: {
    basic: number;
    hra: number;
    da: number;
    ta?: number; // kept for backward compatibility
    specialAllowance: number;
    bonus: number;
    incentives?: number; // kept for backward compatibility
    overtime: number;
    totalEarnings: number;
  };
  deductions: {
    pf: number;
    esi?: number; // kept for backward compatibility
    profTax: number;
    incomeTax: number;
    loan: number;
    other: number;
    lopDeduction?: number; // kept for backward compatibility
    totalDeductions: number;
  };
  netSalary: number;
  status: 'Draft' | 'Paid';
  auditStatus?: 'NA' | 'Passed' | 'Failed';
  auditComment?: string;
  auditorName?: string;
  auditedAt?: string;
  paymentDate?: string;
  paymentMethod?: string;
  qrCodeUrl?: string;
  digitalSignature?: string;
  createdAt: string;
}

export interface Holiday {
  id: string;
  companyId: string;
  date: string; // YYYY-MM-DD
  name: string;
  isRecurring: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  managerName?: string;
}

export interface Designation {
  id: string;
  name: string;
  departmentId: string;
  grade?: string;
}

export interface CompanySettings {
  company: Company;
  departments: Department[];
  designations: Designation[];
  holidays: Holiday[];
  taxRules: {
    pfRate: number; // standard e.g. 12% of basic
    esiRate: number; // standard e.g. 0.75% of basic
    profTaxThreshold: number;
    profTaxAmount: number;
    incomeTaxSlabs: { min: number; max: number; rate: number }[];
  };
  weekendRules: {
    saturdayOff: boolean;
    sundayOff: boolean;
  };
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  details: string;
  timestamp: string;
}
