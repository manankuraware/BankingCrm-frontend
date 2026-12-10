export const STORAGE_KEY = 'banking_crm_state_v1';
export const AUTH_STORAGE_KEY = 'banking_crm_auth_v1';
export const WS_CHANNEL_NAME = 'banking_crm_ws_v1';

export const MASTER_CREDENTIALS = {
  name: 'admin',
  password: 'admin',
};

export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  GENERAL_RM: 'GENERAL_RM',
  VERTICAL_RM: 'VERTICAL_RM',
  BRANCH_MANAGER: 'BRANCH_MANAGER',
};

export const ROLE_RANK = {
  [ROLES.CUSTOMER]: 1,
  [ROLES.GENERAL_RM]: 2,
  [ROLES.VERTICAL_RM]: 3,
  [ROLES.BRANCH_MANAGER]: 4,
};

export function canAccessRole(userRole, targetRole) {
  if (userRole === ROLES.CUSTOMER) {
    return targetRole === ROLES.CUSTOMER;
  }
  if (targetRole === ROLES.CUSTOMER) {
    return false;
  }
  return (ROLE_RANK[userRole] || 0) >= (ROLE_RANK[targetRole] || 999);
}

export function getAccessibleRoles(userRole) {
  return Object.keys(ROLE_RANK).filter((role) => canAccessRole(userRole, role));
}

export const VERTICAL_STAGES = [
  { id: 'NEW', label: 'New Inquiry', stepNum: 1 },
  { id: 'CONTACTED', label: 'Contacted', stepNum: 1 },
  { id: 'DOCUMENTS_COLLECTED', label: 'Documents Collected', stepNum: 2 },
  { id: 'DOCUMENT_AUDIT', label: 'Document Audit', stepNum: 3 },
  { id: 'UNDERWRITING', label: 'Underwriting', stepNum: 4 },
  { id: 'SANCTIONED', label: 'Sanctioned', stepNum: 5 },
  { id: 'REJECTED', label: 'Rejected', stepNum: 5 },
];

// Derive View-Based State Abstraction from single source of truth
export function deriveTicketViews(ticket) {
  const s = ticket.verticalStage;

  // 1. Customer Portal View: Applied -> Documents -> Verification -> Sanctioned
  let customerStageIndex = 0;
  let customerStatusLabel = 'Application Submitted';
  let customerCategory = 'APPLIED'; // APPLIED | ACTIVE | CLOSED

  if (s === 'NEW' || s === 'CONTACTED') {
    customerStageIndex = 0;
    customerStatusLabel = s === 'NEW' ? 'Application Submitted' : 'Advisor Reviewing';
    customerCategory = 'APPLIED';
  } else if (s === 'DOCUMENTS_COLLECTED') {
    customerStageIndex = 1;
    customerStatusLabel = 'Documents Received';
    customerCategory = 'ACTIVE';
  } else if (s === 'DOCUMENT_AUDIT' || s === 'UNDERWRITING') {
    customerStageIndex = 2;
    customerStatusLabel = 'Under Verification';
    customerCategory = 'ACTIVE';
  } else if (s === 'SANCTIONED') {
    customerStageIndex = 3;
    customerStatusLabel = 'Sanctioned / Approved';
    customerCategory = 'CLOSED';
  } else if (s === 'REJECTED') {
    customerStageIndex = 3;
    customerStatusLabel = 'Closed (Declined)';
    customerCategory = 'CLOSED';
  }

  // 2. General RM Coordination View:
  // Live Progress Start -> Contacted -> Vertical RM Allocated -> In-Progress -> Approved / Closed
  let generalStageIndex = 0;
  if (s === 'NEW' && !ticket.assignedVerticalRmId) {
    generalStageIndex = 0;
  } else if (s === 'CONTACTED' && !ticket.assignedVerticalRmId) {
    generalStageIndex = 1;
  } else if (ticket.assignedVerticalRmId && (s === 'NEW' || s === 'CONTACTED')) {
    generalStageIndex = 2;
  } else if (
    s === 'DOCUMENTS_COLLECTED' ||
    s === 'DOCUMENT_AUDIT' ||
    s === 'UNDERWRITING'
  ) {
    generalStageIndex = 3;
  } else if (s === 'SANCTIONED' || s === 'REJECTED') {
    generalStageIndex = 4;
  }

  // 3. Vertical RM 5-step tracker & 4-column Kanban
  let verticalStepIndex = 0;
  let kanbanColumn = 'CONTACTED';
  if (s === 'NEW' || s === 'CONTACTED') {
    verticalStepIndex = 0;
    kanbanColumn = 'CONTACTED';
  } else if (s === 'DOCUMENTS_COLLECTED') {
    verticalStepIndex = 1;
    kanbanColumn = 'DOCUMENTS_COLLECTED';
  } else if (s === 'DOCUMENT_AUDIT') {
    verticalStepIndex = 2;
    kanbanColumn = 'DOCUMENT_AUDIT';
  } else if (s === 'UNDERWRITING') {
    verticalStepIndex = 3;
    kanbanColumn = 'DOCUMENT_AUDIT';
  } else if (s === 'SANCTIONED' || s === 'REJECTED') {
    verticalStepIndex = 4;
    kanbanColumn = 'DECISION';
  }

  return {
    customerStageIndex,
    customerStatusLabel,
    customerCategory,
    generalStageIndex,
    verticalStepIndex,
    kanbanColumn,
  };
}

export const INITIAL_VERTICALS = [
  {
    id: 'home-loan',
    name: 'Home Loan',
    icon: 'home',
    color: 'orange',
    minAmount: 1000000,
    policyNote: 'Minimum ₹10,00,000 required per branch underwriting policy.',
    revenueMultiplier: 0.018,
  },
  {
    id: 'auto-loan',
    name: 'Auto Loan',
    icon: 'car',
    color: 'amber',
    minAmount: 150000,
    policyNote: 'Supports new & pre-owned vehicles up to 85% LTV.',
    revenueMultiplier: 0.022,
  },
  {
    id: 'credit-card',
    name: 'Credit Card',
    icon: 'credit-card',
    color: 'emerald',
    minAmount: 50000,
    policyNote: 'Instant credit limit scoring based on 3-month statement.',
    revenueMultiplier: 0.035,
  },
  {
    id: 'insurance',
    name: 'Insurance',
    icon: 'shield',
    color: 'amber',
    minAmount: 25000,
    policyNote: 'Term life, health & collateral protection riders.',
    revenueMultiplier: 0.04,
  },
  {
    id: 'personal-loan',
    name: 'Personal Loan',
    icon: 'wallet',
    color: 'orange',
    minAmount: 50000,
    policyNote: 'Fast-track unsecured credit; ideal fallback for < ₹10L housing needs.',
    revenueMultiplier: 0.028,
  },
];

export const INITIAL_STAFF = [
  {
    id: 'grm-1',
    name: 'Aarav Sharma',
    role: ROLES.GENERAL_RM,
    email: 'aarav.sharma@bankcrm.in',
    department: 'General Advisory',
    capacity: 15,
    closedLeads: 24,
    activeStatus: 'Online',
  },
  {
    id: 'grm-2',
    name: 'Priya Nair',
    role: ROLES.GENERAL_RM,
    email: 'priya.nair@bankcrm.in',
    department: 'General Advisory',
    capacity: 15,
    closedLeads: 19,
    activeStatus: 'Online',
  },
  {
    id: 'vrm-1',
    name: 'Naman Verma',
    role: ROLES.VERTICAL_RM,
    email: 'naman.verma@bankcrm.in',
    department: 'Home Loan',
    verticalId: 'home-loan',
    capacity: 12,
    closedLeads: 31,
    activeStatus: 'Online',
  },
  {
    id: 'vrm-2',
    name: 'Rohan Kapoor',
    role: ROLES.VERTICAL_RM,
    email: 'rohan.kapoor@bankcrm.in',
    department: 'Auto Loan',
    verticalId: 'auto-loan',
    capacity: 12,
    closedLeads: 18,
    activeStatus: 'Online',
  },
  {
    id: 'vrm-3',
    name: 'Meera Iyer',
    role: ROLES.VERTICAL_RM,
    email: 'meera.iyer@bankcrm.in',
    department: 'Credit Card',
    verticalId: 'credit-card',
    capacity: 14,
    closedLeads: 42,
    activeStatus: 'Online',
  },
  {
    id: 'vrm-4',
    name: 'Kabir Mehta',
    role: ROLES.VERTICAL_RM,
    email: 'kabir.mehta@bankcrm.in',
    department: 'Personal Loan',
    verticalId: 'personal-loan',
    capacity: 14,
    closedLeads: 27,
    activeStatus: 'Online',
  },
  {
    id: 'vrm-5',
    name: 'Ananya Deshmukh',
    role: ROLES.VERTICAL_RM,
    email: 'ananya.d@bankcrm.in',
    department: 'Insurance',
    verticalId: 'insurance',
    capacity: 12,
    closedLeads: 22,
    activeStatus: 'Online',
  },
  {
    id: 'bm-1',
    name: 'Vikramaditya Rao',
    role: ROLES.BRANCH_MANAGER,
    email: 'vikram.rao@bankcrm.in',
    department: 'Branch Head',
    capacity: 99,
    closedLeads: 108,
    activeStatus: 'Online',
  },
];

export const INITIAL_CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'Siddharth Malhotra',
    email: 'siddharth.m@gmail.com',
    phone: '+91 98201 44120',
    segment: 'Priority Banking',
    currentBalance: 450000,
    avgMonthlyBalance: 310000,
    dtiRatio: 'Low (18%)',
    creditScore: 792,
    previousApprovals: [
      { year: 2024, product: 'Auto Loan', status: 'CLOSED' },
      { year: 2025, product: 'Credit Card', status: 'ACTIVE' },
    ],
    crossSellSuggestion: 'Home Top-Up + Term Insurance Bundle',
  },
  {
    id: 'cust-2',
    name: 'Neha Kulkarni',
    email: 'neha.kulkarni@outlook.com',
    phone: '+91 97654 22190',
    segment: 'Salaried Prime',
    currentBalance: 185000,
    avgMonthlyBalance: 142000,
    dtiRatio: 'Moderate (31%)',
    creditScore: 748,
    previousApprovals: [{ year: 2025, product: 'Credit Card', status: 'ACTIVE' }],
    crossSellSuggestion: 'Personal Loan Express (Pre-approved ₹8L)',
  },
  {
    id: 'cust-3',
    name: 'Arjun Sengupta',
    email: 'arjun.sengupta@yahoo.in',
    phone: '+91 98112 77341',
    segment: 'Wealth Select',
    currentBalance: 920000,
    avgMonthlyBalance: 740000,
    dtiRatio: 'Very Low (11%)',
    creditScore: 818,
    previousApprovals: [
      { year: 2023, product: 'Home Loan', status: 'ACTIVE' },
      { year: 2024, product: 'Insurance', status: 'ACTIVE' },
    ],
    crossSellSuggestion: 'Signature Metal Credit Card',
  },
];

export const INITIAL_TICKETS = [
  {
    id: '123',
    customerId: 'cust-1',
    customerName: 'Siddharth Malhotra',
    verticalId: 'home-loan',
    productName: 'Home Loan',
    requestedAmount: 4500000,
    tenureMonths: 240,
    verticalStage: 'DOCUMENTS_COLLECTED',
    assignedGeneralRmId: 'grm-1',
    assignedVerticalRmId: 'vrm-1',
    confidenceRate: 'Very High',
    predictiveScore: 94,
    aiSummary:
      'Customer is a repeat client with strong liquidity. 3-month avg balance ₹3,10,000, low debt-to-income ratio (18%), and clean repayment history on 2024 Auto Loan.',
    aiSummaryGeneratedAt: '2026-10-04T10:15:00.000Z',
    fallbackRecommended: false,
    createdAt: '2026-10-01T09:30:00.000Z',
    updatedAt: '2026-10-04T14:20:00.000Z',
    milestones: {
      appliedAt: '2026-10-01',
      contactedAt: '2026-10-02',
      allocatedAt: '2026-10-03',
      inProgressAt: '2026-10-04',
      closedAt: null,
    },
    notes: [
      {
        id: 'n-1',
        author: 'Aarav Sharma (General RM)',
        text: 'Customer verified salary slips; routed to Home Loan desk for property valuation.',
        timestamp: '2026-10-03T11:05:00.000Z',
      },
      {
        id: 'n-2',
        author: 'Naman Verma (Vertical RM)',
        text: 'Sale deed and Form-16 collected. Moving to legal audit.',
        timestamp: '2026-10-04T14:20:00.000Z',
      },
    ],
  },
  {
    id: '124',
    customerId: 'cust-2',
    customerName: 'Neha Kulkarni',
    verticalId: 'home-loan',
    productName: 'Home Loan',
    requestedAmount: 750000,
    tenureMonths: 60,
    verticalStage: 'CONTACTED',
    assignedGeneralRmId: 'grm-1',
    assignedVerticalRmId: null,
    confidenceRate: 'High',
    predictiveScore: 83,
    aiSummary:
      'Requested ₹7,50,000 Home Loan violates minimum ₹10,00,000 Home Loan policy. High eligibility for Personal Loan pivot (₹7.5L–₹8.5L pre-approved).',
    aiSummaryGeneratedAt: '2026-10-05T09:10:00.000Z',
    fallbackRecommended: true,
    fallbackTargetVerticalId: 'personal-loan',
    fallbackReason: 'Home Loan < ₹10,00,000 violates branch policy — pivot to Personal Loan.',
    createdAt: '2026-10-05T09:00:00.000Z',
    updatedAt: '2026-10-05T09:40:00.000Z',
    milestones: {
      appliedAt: '2026-10-05',
      contactedAt: '2026-10-05',
      allocatedAt: null,
      inProgressAt: null,
      closedAt: null,
    },
    notes: [
      {
        id: 'n-3',
        author: 'Aarav Sharma (General RM)',
        text: 'Initial call completed; preparing smart fallback pitch for Personal Loan.',
        timestamp: '2026-10-05T09:40:00.000Z',
      },
    ],
  },
  {
    id: '122',
    customerId: 'cust-3',
    customerName: 'Arjun Sengupta',
    verticalId: 'credit-card',
    productName: 'Credit Card',
    requestedAmount: 350000,
    tenureMonths: 12,
    verticalStage: 'DOCUMENT_AUDIT',
    assignedGeneralRmId: 'grm-2',
    assignedVerticalRmId: 'vrm-3',
    confidenceRate: 'Very High',
    predictiveScore: 97,
    aiSummary:
      'Wealth Select client maintaining ₹9,20,000 current balance. Instant eligibility for Signature Metal card with ₹3.5L limit.',
    aiSummaryGeneratedAt: '2026-10-02T12:00:00.000Z',
    fallbackRecommended: false,
    createdAt: '2026-10-01T15:20:00.000Z',
    updatedAt: '2026-10-05T11:15:00.000Z',
    milestones: {
      appliedAt: '2026-10-01',
      contactedAt: '2026-10-02',
      allocatedAt: '2026-10-02',
      inProgressAt: '2026-10-04',
      closedAt: null,
    },
    notes: [
      {
        id: 'n-4',
        author: 'Meera Iyer (Vertical RM)',
        text: 'KYC & CIBIL check passed (818). Final credit committee sign-off pending.',
        timestamp: '2026-10-05T11:15:00.000Z',
      },
    ],
  },
  {
    id: '121',
    customerId: 'cust-1',
    customerName: 'Siddharth Malhotra',
    verticalId: 'auto-loan',
    productName: 'Auto Loan',
    requestedAmount: 1250000,
    tenureMonths: 60,
    verticalStage: 'SANCTIONED',
    assignedGeneralRmId: 'grm-1',
    assignedVerticalRmId: 'vrm-2',
    confidenceRate: 'Very High',
    predictiveScore: 95,
    aiSummary:
      'Repeat borrower with prior 2024 Auto Loan closed cleanly. Sanctioned at preferential 8.65% APR.',
    aiSummaryGeneratedAt: '2026-09-20T10:00:00.000Z',
    fallbackRecommended: false,
    createdAt: '2026-09-18T11:00:00.000Z',
    updatedAt: '2026-09-25T16:45:00.000Z',
    milestones: {
      appliedAt: '2026-09-18',
      contactedAt: '2026-09-19',
      allocatedAt: '2026-09-20',
      inProgressAt: '2026-09-22',
      closedAt: '2026-09-25',
    },
    notes: [
      {
        id: 'n-5',
        author: 'Rohan Kapoor (Vertical RM)',
        text: 'Disbursement order issued to dealership. Ticket sanctioned.',
        timestamp: '2026-09-25T16:45:00.000Z',
      },
    ],
  },
  {
    id: '125',
    customerId: 'cust-2',
    customerName: 'Neha Kulkarni',
    verticalId: 'insurance',
    productName: 'Insurance',
    requestedAmount: 120000,
    tenureMonths: 120,
    verticalStage: 'NEW',
    assignedGeneralRmId: null,
    assignedVerticalRmId: null,
    confidenceRate: 'High',
    predictiveScore: 86,
    aiSummary:
      'Unallocated inbound inquiry from Customer Portal. Ready for Central Lead Engine workload balancing.',
    aiSummaryGeneratedAt: '2026-10-06T08:05:00.000Z',
    fallbackRecommended: false,
    createdAt: '2026-10-06T08:05:00.000Z',
    updatedAt: '2026-10-06T08:05:00.000Z',
    milestones: {
      appliedAt: '2026-10-06',
      contactedAt: null,
      allocatedAt: null,
      inProgressAt: null,
      closedAt: null,
    },
    notes: [],
  },
];

export const INITIAL_AUDIT_LOGS = [
  {
    id: 'log-1',
    ticketId: '125',
    actor: 'Neha Kulkarni',
    role: 'CUSTOMER',
    action: 'INQUIRY_SUBMITTED',
    detail: 'Submitted new Insurance inquiry (#125) for ₹1,20,000 via Customer Portal.',
    timestamp: '2026-10-06T08:05:00.000Z',
  },
  {
    id: 'log-2',
    ticketId: '122',
    actor: 'Meera Iyer',
    role: 'VERTICAL_RM',
    action: 'STAGE_UPDATED',
    detail: 'Moved Credit Card (#122) from Documents Collected → Document Audit.',
    timestamp: '2026-10-05T11:15:00.000Z',
  },
  {
    id: 'log-3',
    ticketId: '124',
    actor: 'AI Risk Engine',
    role: 'SYSTEM',
    action: 'FALLBACK_FLAGGED',
    detail: 'Home Loan (#124) ₹7,50,000 < ₹10L policy threshold. Smart Personal Loan pivot suggested.',
    timestamp: '2026-10-05T09:10:00.000Z',
  },
  {
    id: 'log-4',
    ticketId: '123',
    actor: 'Naman Verma',
    role: 'VERTICAL_RM',
    action: 'STAGE_UPDATED',
    detail: 'Moved Home Loan (#123) to Documents Collected; synchronized across all 4 tiers.',
    timestamp: '2026-10-04T14:20:00.000Z',
  },
];

export const INITIAL_CRM_STATE = {
  verticals: INITIAL_VERTICALS,
  staff: INITIAL_STAFF,
  customers: INITIAL_CUSTOMERS,
  tickets: INITIAL_TICKETS,
  auditLogs: INITIAL_AUDIT_LOGS,
  nextTicketNumber: 126,
};

export function loadInitialCrmState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tickets) && Array.isArray(parsed.verticals)) {
        return {
          ...INITIAL_CRM_STATE,
          ...parsed,
        };
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return INITIAL_CRM_STATE;
}
