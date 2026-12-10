import { createSlice } from '@reduxjs/toolkit';
import {
  INITIAL_CRM_STATE,
  MASTER_CREDENTIALS,
  ROLES,
  loadInitialCrmState,
} from '../constants';
import { registerUserSuccess, setAuthError } from './authSlice';

function createInitialState() {
  return {
    ...loadInitialCrmState(),
    wsEvents: [],
  };
}

const crmSlice = createSlice({
  name: 'crm',
  initialState: createInitialState,
  reducers: {
    inquirySubmitted: {
      reducer(state, action) {
        const {
          ticketId,
          customerId,
          verticalId,
          requestedAmount,
          tenureMonths,
          today,
          nowIso,
        } = action.payload;

        const customer =
          state.customers.find((c) => c.id === customerId) || state.customers[0];
        const vertical =
          state.verticals.find((v) => v.id === verticalId) || state.verticals[0];

        const amountNum = Number(requestedAmount) || vertical.minAmount;
        const violatesHomePolicy =
          vertical.id === 'home-loan' && amountNum < vertical.minAmount;

        const scoreBase = customer.creditScore >= 780 ? 92 : 79;
        const newTicket = {
          id: ticketId,
          customerId: customer.id,
          customerName: customer.name,
          verticalId: vertical.id,
          productName: vertical.name,
          requestedAmount: amountNum,
          tenureMonths: Number(tenureMonths) || 60,
          verticalStage: 'NEW',
          assignedGeneralRmId: null,
          assignedVerticalRmId: null,
          confidenceRate: scoreBase >= 90 ? 'Very High' : 'High',
          predictiveScore: scoreBase,
          aiSummary: violatesHomePolicy
            ? `Requested ₹${amountNum.toLocaleString('en-IN')} Home Loan is below the ₹10,00,000 policy floor. Recommend smart fallback pivot to Personal Loan.`
            : `${customer.segment} applicant with ${customer.dtiRatio} DTI and ₹${customer.avgMonthlyBalance.toLocaleString('en-IN')} 3-mo avg balance. Ready for General RM qualification.`,
          aiSummaryGeneratedAt: nowIso,
          fallbackRecommended: violatesHomePolicy,
          fallbackTargetVerticalId: violatesHomePolicy ? 'personal-loan' : null,
          fallbackReason: violatesHomePolicy
            ? 'Home Loan < ₹10,00,000 violates branch policy — pivot to Personal Loan.'
            : null,
          createdAt: nowIso,
          updatedAt: nowIso,
          milestones: {
            appliedAt: today,
            contactedAt: null,
            allocatedAt: null,
            inProgressAt: null,
            closedAt: null,
          },
          notes: [],
        };

        const logEntry = {
          id: `log-${Date.now()}`,
          ticketId,
          actor: customer.name,
          role: ROLES.CUSTOMER,
          action: 'INQUIRY_SUBMITTED',
          detail: `Created Request #${ticketId} for ${vertical.name} (₹${amountNum.toLocaleString('en-IN')}).`,
          timestamp: nowIso,
        };

        state.tickets.unshift(newTicket);
        state.auditLogs.unshift(logEntry);
        state.nextTicketNumber += 1;
      },
      prepare(payload) {
        return {
          payload,
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `New Request #${payload.ticketId} Captured`,
              message: 'Customer inquiry entered Master Table & synced via WebSocket.',
              tone: 'orange',
            },
          },
        };
      },
    },

    updateTicketStage: {
      reducer(state, action) {
        const { ticketId, nextStage, actorName, actorRole, today, nowIso } =
          action.payload;
        const target = state.tickets.find((t) => t.id === ticketId);
        if (!target) return;

        const prevStage = target.verticalStage;
        if (nextStage === 'CONTACTED' && !target.milestones.contactedAt) {
          target.milestones.contactedAt = today;
        }
        if (
          ['DOCUMENTS_COLLECTED', 'DOCUMENT_AUDIT', 'UNDERWRITING'].includes(
            nextStage
          )
        ) {
          if (!target.milestones.contactedAt) target.milestones.contactedAt = today;
          if (!target.milestones.inProgressAt) target.milestones.inProgressAt = today;
        }
        if (nextStage === 'SANCTIONED' || nextStage === 'REJECTED') {
          target.milestones.closedAt = today;
        } else {
          target.milestones.closedAt = null;
        }

        target.verticalStage = nextStage;
        target.updatedAt = nowIso;

        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId,
          actor: actorName,
          role: actorRole,
          action: 'STAGE_UPDATED',
          detail: `Request #${ticketId} transitioned ${prevStage} → ${nextStage}.`,
          timestamp: nowIso,
        });
      },
      prepare({ ticketId, nextStage, actorName, actorRole }) {
        return {
          payload: {
            ticketId,
            nextStage,
            actorName,
            actorRole,
            today: new Date().toISOString().slice(0, 10),
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `Ticket #${ticketId} Updated`,
              message: `${actorName} moved #${ticketId} → ${nextStage.replace('_', ' ')}`,
              tone:
                nextStage === 'SANCTIONED'
                  ? 'emerald'
                  : nextStage === 'REJECTED'
                  ? 'rose'
                  : 'orange',
            },
          },
        };
      },
    },

    routeToVerticalRm: {
      reducer(state, action) {
        const { ticketId, verticalRmId, actorName, actorRole, today, nowIso } =
          action.payload;
        const vrm = state.staff.find((s) => s.id === verticalRmId);
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!vrm || !ticket) return;

        ticket.assignedVerticalRmId = vrm.id;
        if (ticket.verticalStage === 'NEW') {
          ticket.verticalStage = 'CONTACTED';
        }
        ticket.updatedAt = nowIso;
        ticket.milestones.contactedAt = ticket.milestones.contactedAt || today;
        ticket.milestones.allocatedAt = today;

        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId,
          actor: actorName,
          role: actorRole,
          action: 'VERTICAL_RM_ALLOCATED',
          detail: `Routed Request #${ticketId} to ${vrm.name} (${vrm.department}).`,
          timestamp: nowIso,
        });
      },
      prepare({ ticketId, verticalRmId, actorName, actorRole }) {
        return {
          payload: {
            ticketId,
            verticalRmId,
            actorName,
            actorRole,
            today: new Date().toISOString().slice(0, 10),
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `Vertical RM Assigned (#${ticketId})`,
              message: `Ticket #${ticketId} routed to specialist desk in real-time.`,
              tone: 'amber',
            },
          },
        };
      },
    },

    executeFallbackPivot: {
      reducer(state, action) {
        const { ticketId, actorName, today, nowIso } = action.payload;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;

        const personalRm =
          state.staff.find(
            (s) => s.role === ROLES.VERTICAL_RM && s.verticalId === 'personal-loan'
          ) || state.staff.find((s) => s.role === ROLES.VERTICAL_RM);

        ticket.verticalId = 'personal-loan';
        ticket.productName = 'Personal Loan (Fallback Pivot)';
        ticket.fallbackRecommended = false;
        ticket.verticalStage = 'CONTACTED';
        ticket.assignedVerticalRmId = personalRm
          ? personalRm.id
          : ticket.assignedVerticalRmId;
        ticket.predictiveScore = Math.min(98, ticket.predictiveScore + 8);
        ticket.confidenceRate = 'Very High';
        ticket.aiSummary = `Smart Fallback Executed: Converted unqualified Home Loan (< ₹10L) into pre-approved Personal Loan for ₹${ticket.requestedAmount.toLocaleString('en-IN')}.`;
        ticket.aiSummaryGeneratedAt = nowIso;
        ticket.updatedAt = nowIso;
        ticket.milestones.contactedAt = ticket.milestones.contactedAt || today;
        ticket.milestones.allocatedAt = today;
        ticket.notes.push({
          id: `n-${Date.now()}`,
          author: `${actorName} (General RM)`,
          text: 'Smart Fallback Pitch accepted: pivoted to Personal Loan instead of rejecting.',
          timestamp: nowIso,
        });

        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId,
          actor: actorName,
          role: ROLES.GENERAL_RM,
          action: 'SMART_FALLBACK_PIVOT',
          detail: `Pivoted Request #${ticketId} from Home Loan (< ₹10L) to Personal Loan.`,
          timestamp: nowIso,
        });
      },
      prepare({ ticketId, actorName }) {
        return {
          payload: {
            ticketId,
            actorName,
            today: new Date().toISOString().slice(0, 10),
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `Smart Fallback Executed (#${ticketId})`,
              message: 'Lead converted to Personal Loan & routed to Vertical RM.',
              tone: 'emerald',
            },
          },
        };
      },
    },

    addTicketNote: {
      reducer(state, action) {
        const { ticketId, authorLabel, text, role, nowIso } = action.payload;
        const cleanText = text.trim();
        if (!cleanText) return;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;

        ticket.updatedAt = nowIso;
        ticket.notes.push({
          id: `n-${Date.now()}`,
          author: authorLabel,
          text: cleanText,
          timestamp: nowIso,
        });

        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId,
          actor: authorLabel,
          role,
          action: 'NOTE_ADDED',
          detail: `Added RM note on Request #${ticketId}: "${cleanText.slice(0, 60)}"`,
          timestamp: nowIso,
        });
      },
      prepare({ ticketId, authorLabel, text, role }) {
        return {
          payload: {
            ticketId,
            authorLabel,
            text,
            role,
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `RM Note Added (#${ticketId})`,
              message: `${authorLabel} posted a synchronized case note.`,
              tone: 'orange',
            },
          },
        };
      },
    },

    regenerateAiSummary: {
      reducer(state, action) {
        const { ticketId, nowIso } = action.payload;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;

        const customer = state.customers.find((c) => c.id === ticket.customerId);
        const bumpedScore = Math.min(99, Math.max(72, ticket.predictiveScore + 1));

        ticket.predictiveScore = bumpedScore;
        ticket.confidenceRate = bumpedScore >= 88 ? 'Very High' : 'High';
        ticket.aiSummary = `Refreshed AI 360° Analysis: ${customer?.name || ticket.customerName} holds ₹${(
          customer?.currentBalance || 300000
        ).toLocaleString('en-IN')} current balance (${
          customer?.dtiRatio || 'Low'
        } DTI). Cross-sell opportunity: ${
          customer?.crossSellSuggestion || 'Term Protection Rider'
        }.`;
        ticket.aiSummaryGeneratedAt = nowIso;
        ticket.updatedAt = nowIso;
      },
      prepare({ ticketId, actorName }) {
        return {
          payload: {
            ticketId,
            actorName,
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `AI Summary Refreshed (#${ticketId})`,
              message: `${actorName} regenerated predictive underwriting score.`,
              tone: 'amber',
            },
          },
        };
      },
    },

    autoAllocateUnallocated: {
      reducer(state, action) {
        const { managerName, today, nowIso } = action.payload;
        const generalRms = state.staff.filter((s) => s.role === ROLES.GENERAL_RM);
        const verticalRms = state.staff.filter((s) => s.role === ROLES.VERTICAL_RM);

        const loadMap = {};
        state.staff.forEach((s) => {
          loadMap[s.id] = 0;
        });
        state.tickets.forEach((t) => {
          if (!['SANCTIONED', 'REJECTED'].includes(t.verticalStage)) {
            if (t.assignedGeneralRmId) {
              loadMap[t.assignedGeneralRmId] =
                (loadMap[t.assignedGeneralRmId] || 0) + 1;
            }
            if (t.assignedVerticalRmId) {
              loadMap[t.assignedVerticalRmId] =
                (loadMap[t.assignedVerticalRmId] || 0) + 1;
            }
          }
        });

        let allocatedCount = 0;
        const newLogs = [];

        state.tickets.forEach((t) => {
          if (t.assignedGeneralRmId && t.assignedVerticalRmId) return;
          allocatedCount += 1;

          if (!t.assignedGeneralRmId && generalRms.length > 0) {
            const leastBusyGrm = [...generalRms].sort(
              (a, b) => (loadMap[a.id] || 0) - (loadMap[b.id] || 0)
            )[0];
            t.assignedGeneralRmId = leastBusyGrm.id;
            loadMap[leastBusyGrm.id] = (loadMap[leastBusyGrm.id] || 0) + 1;
          }

          if (!t.assignedVerticalRmId && !t.fallbackRecommended) {
            const matchingVrms = verticalRms.filter(
              (s) => s.verticalId === t.verticalId
            );
            const pool = matchingVrms.length > 0 ? matchingVrms : verticalRms;
            if (pool.length > 0) {
              const leastBusyVrm = [...pool].sort(
                (a, b) => (loadMap[a.id] || 0) - (loadMap[b.id] || 0)
              )[0];
              t.assignedVerticalRmId = leastBusyVrm.id;
              loadMap[leastBusyVrm.id] = (loadMap[leastBusyVrm.id] || 0) + 1;
            }
          }

          if (t.verticalStage === 'NEW') {
            t.verticalStage = 'CONTACTED';
          }
          t.updatedAt = nowIso;
          t.milestones.contactedAt = t.milestones.contactedAt || today;
          if (t.assignedVerticalRmId) {
            t.milestones.allocatedAt = today;
          }

          newLogs.push({
            id: `log-${Date.now()}-${t.id}`,
            ticketId: t.id,
            actor: managerName,
            role: ROLES.BRANCH_MANAGER,
            action: 'AUTO_ALLOCATED',
            detail: `Central Lead Engine balanced Request #${t.id} across RM capacity.`,
            timestamp: nowIso,
          });
        });

        if (allocatedCount > 0) {
          state.auditLogs = [...newLogs, ...state.auditLogs];
        }
      },
      prepare({ managerName }) {
        return {
          payload: {
            managerName,
            today: new Date().toISOString().slice(0, 10),
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: 'Central Lead Engine Executed',
              message:
                'Unallocated leads balanced algorithmically across active RM capacity.',
              tone: 'emerald',
            },
          },
        };
      },
    },

    createDynamicVertical: {
      reducer(state, action) {
        const { name, minAmount, policyNote, color = 'orange', managerName, nowIso } =
          action.payload;
        const id = name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-');

        if (state.verticals.some((v) => v.id === id)) return;

        const newVertical = {
          id,
          name: name.trim(),
          icon: 'sparkles',
          color,
          minAmount: Number(minAmount) || 50000,
          policyNote:
            policyNote?.trim() || 'Dynamically provisioned department via Branch Admin.',
          revenueMultiplier: 0.025,
        };

        state.verticals.push(newVertical);
        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId: 'SYSTEM',
          actor: managerName,
          role: ROLES.BRANCH_MANAGER,
          action: 'VERTICAL_CREATED',
          detail: `Dynamically spun up new department "${newVertical.name}" (zero hardcoding).`,
          timestamp: nowIso,
        });
      },
      prepare({ name, minAmount, policyNote, color = 'orange', managerName }) {
        return {
          payload: {
            name,
            minAmount,
            policyNote,
            color,
            managerName,
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `New Vertical Live: ${name}`,
              message: 'Department immediately available in Customer Portal & Kanban.',
              tone: 'orange',
            },
          },
        };
      },
    },

    provisionStaffMember: {
      reducer(state, action) {
        const { name, role, verticalId, capacity, managerName, nowIso } =
          action.payload;
        const generatedEmail = `${name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '.')}@bankcrm.in`;
        const verticalObj = state.verticals.find((v) => v.id === verticalId);

        const newMember = {
          id: `staff-${Date.now()}`,
          name: name.trim(),
          role,
          email: generatedEmail,
          department:
            role === ROLES.VERTICAL_RM
              ? verticalObj?.name || 'General'
              : role === ROLES.GENERAL_RM
              ? 'General Advisory'
              : 'Branch Head',
          verticalId: role === ROLES.VERTICAL_RM ? verticalId : undefined,
          capacity: Number(capacity) || 12,
          closedLeads: 0,
          activeStatus: 'Online',
        };

        state.staff.push(newMember);
        state.auditLogs.unshift({
          id: `log-${Date.now()}`,
          ticketId: 'SYSTEM',
          actor: managerName,
          role: ROLES.BRANCH_MANAGER,
          action: 'STAFF_PROVISIONED',
          detail: `Provisioned credentials for ${newMember.name} (${newMember.role} - ${newMember.department}).`,
          timestamp: nowIso,
        });
      },
      prepare({ name, role, verticalId, capacity, managerName }) {
        const generatedEmail = `${name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '.')}@bankcrm.in`;
        return {
          payload: {
            name,
            role,
            verticalId,
            capacity,
            managerName,
            nowIso: new Date().toISOString(),
          },
          meta: {
            persistCrm: true,
            wsEvent: {
              title: `Staff Provisioned: ${name}`,
              message: `Credentials (${generatedEmail}) active in branch directory.`,
              tone: 'emerald',
            },
          },
        };
      },
    },

    addCustomerRecord: {
      reducer(state, action) {
        state.customers.push(action.payload);
      },
      prepare(customer) {
        return {
          payload: customer,
          meta: { persistCrm: true },
        };
      },
    },

    resetDemoData: {
      reducer(state) {
        state.verticals = INITIAL_CRM_STATE.verticals;
        state.staff = INITIAL_CRM_STATE.staff;
        state.customers = INITIAL_CRM_STATE.customers;
        state.tickets = INITIAL_CRM_STATE.tickets;
        state.auditLogs = INITIAL_CRM_STATE.auditLogs;
        state.nextTicketNumber = INITIAL_CRM_STATE.nextTicketNumber;
      },
      prepare() {
        return {
          meta: {
            persistCrm: true,
            wsEvent: {
              title: 'Demo State Reset',
              message: 'Master tables restored to baseline Phase 1 dataset.',
              tone: 'orange',
            },
          },
        };
      },
    },

    syncCrmFromExternal(state, action) {
      const fresh = action.payload;
      if (!fresh) return;
      state.verticals = fresh.verticals;
      state.staff = fresh.staff;
      state.customers = fresh.customers;
      state.tickets = fresh.tickets;
      state.auditLogs = fresh.auditLogs;
      state.nextTicketNumber = fresh.nextTicketNumber;
    },

    pushWsEvent(state, action) {
      state.wsEvents = [action.payload, ...state.wsEvents].slice(0, 6);
    },

    dismissOldestWsEvent(state) {
      if (state.wsEvents.length > 0) {
        state.wsEvents = state.wsEvents.slice(0, state.wsEvents.length - 1);
      }
    },
  },
});

export const {
  inquirySubmitted,
  updateTicketStage,
  routeToVerticalRm,
  executeFallbackPivot,
  addTicketNote,
  regenerateAiSummary,
  autoAllocateUnallocated,
  createDynamicVertical,
  provisionStaffMember,
  addCustomerRecord,
  resetDemoData,
  syncCrmFromExternal,
  pushWsEvent,
  dismissOldestWsEvent,
} = crmSlice.actions;

// Thunk so callers get the generated ticketId synchronously from dispatch(submitInquiry(...))
export const submitInquiry =
  ({ customerId, verticalId, requestedAmount, tenureMonths }) =>
  (dispatch, getState) => {
    const ticketId = String(getState().crm.nextTicketNumber);
    dispatch(
      inquirySubmitted({
        ticketId,
        customerId,
        verticalId,
        requestedAmount,
        tenureMonths,
        today: new Date().toISOString().slice(0, 10),
        nowIso: new Date().toISOString(),
      })
    );
    return ticketId;
  };

// Thunk for registering a new user account via AuthPortal
export const registerAccount =
  ({ fullName, email, password, role }) =>
  (dispatch, getState) => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail || !password) {
      dispatch(setAuthError('All registration fields are required.'));
      return false;
    }

    if (cleanName.toLowerCase() === MASTER_CREDENTIALS.name) {
      dispatch(
        setAuthError(
          'Username "admin" is reserved for the master account. Use Login instead.'
        )
      );
      return false;
    }

    const existing = getState().auth.registeredUsers.some(
      (u) =>
        u.username.toLowerCase() === cleanName.toLowerCase() ||
        u.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (existing) {
      dispatch(setAuthError('An account with this name or email already exists.'));
      return false;
    }

    const userId = `user-${Date.now()}`;
    let customerId = null;

    if (role === ROLES.CUSTOMER) {
      customerId = `cust-${Date.now()}`;
      dispatch(
        addCustomerRecord({
          id: customerId,
          name: cleanName,
          email: cleanEmail,
          phone: '+91 98000 00000',
          segment: 'Retail Banking',
          currentBalance: 150000,
          avgMonthlyBalance: 115000,
          dtiRatio: 'Low (20%)',
          creditScore: 760,
          previousApprovals: [],
          crossSellSuggestion: 'Starter Credit Card + Personal Loan Pre-Check',
        })
      );
    }

    dispatch(
      registerUserSuccess({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        password,
        role,
        customerId,
      })
    );

    dispatch(
      pushWsEvent({
        id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        title: `Welcome, ${cleanName}`,
        message: 'Account registered and authenticated via Redux Auth.',
        tone: 'emerald',
      })
    );

    return true;
  };

export default crmSlice.reducer;
