import { createSlice } from '@reduxjs/toolkit';
import {
  AUTH_STORAGE_KEY,
  MASTER_CREDENTIALS,
  ROLES,
  canAccessRole,
} from '../constants';

function loadInitialAuthState() {
  const base = {
    isAuthenticated: false,
    currentUser: null,
    userRole: ROLES.CUSTOMER,
    activeRole: ROLES.CUSTOMER,
    activeCustomerId: 'cust-1',
    activeGeneralRmId: 'grm-1',
    activeVerticalRmId: 'vrm-1',
    registeredUsers: [],
    authError: null,
  };

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const storedUserRole =
          parsed.userRole || parsed.currentUser?.role || ROLES.CUSTOMER;
        const storedActiveRole = parsed.activeRole || storedUserRole;
        return {
          ...base,
          isAuthenticated: Boolean(parsed.isAuthenticated && parsed.currentUser),
          currentUser: parsed.currentUser || null,
          userRole: storedUserRole,
          activeRole: canAccessRole(storedUserRole, storedActiveRole)
            ? storedActiveRole
            : storedUserRole,
          activeCustomerId: parsed.activeCustomerId || 'cust-1',
          activeGeneralRmId: parsed.activeGeneralRmId || 'grm-1',
          activeVerticalRmId: parsed.activeVerticalRmId || 'vrm-1',
          registeredUsers: Array.isArray(parsed.registeredUsers)
            ? parsed.registeredUsers
            : [],
          authError: null,
        };
      }
    }
  } catch {
    // ignore corrupted auth storage
  }

  return base;
}

const authSlice = createSlice({
  name: 'auth',
  initialState: loadInitialAuthState,
  reducers: {
    loginWithCredentials(state, action) {
      const { identifier = '', password = '', role } = action.payload || {};
      const trimmedId = identifier.trim();

      if (!trimmedId || !password) {
        state.authError = 'Please enter both name/username and password.';
        return;
      }

      // Master account check (name: admin, password: admin)
      if (
        trimmedId.toLowerCase() === MASTER_CREDENTIALS.name &&
        password === MASTER_CREDENTIALS.password
      ) {
        const assignedRole = role || ROLES.BRANCH_MANAGER;
        state.isAuthenticated = true;
        state.userRole = assignedRole;
        state.activeRole = assignedRole;
        state.currentUser = {
          id: 'master-admin',
          username: MASTER_CREDENTIALS.name,
          name: MASTER_CREDENTIALS.name,
          email: 'admin@bankcrm.in',
          role: assignedRole,
          isMasterAdmin: true,
        };
        state.authError = null;
        return;
      }

      // Check registered user accounts
      const matchedUser = state.registeredUsers.find(
        (u) =>
          (u.username.toLowerCase() === trimmedId.toLowerCase() ||
            u.email.toLowerCase() === trimmedId.toLowerCase()) &&
          u.password === password
      );

      if (matchedUser) {
        const assignedRole = matchedUser.role || ROLES.CUSTOMER;
        const requestedRole = role || assignedRole;
        const safeActiveRole = canAccessRole(assignedRole, requestedRole)
          ? requestedRole
          : assignedRole;

        state.isAuthenticated = true;
        state.userRole = assignedRole;
        state.activeRole = safeActiveRole;
        state.currentUser = {
          id: matchedUser.id,
          username: matchedUser.username,
          name: matchedUser.name,
          email: matchedUser.email,
          role: assignedRole,
          isMasterAdmin: false,
          customerId: matchedUser.customerId,
        };
        if (matchedUser.customerId) {
          state.activeCustomerId = matchedUser.customerId;
        }
        state.authError = null;
        return;
      }

      state.isAuthenticated = false;
      state.currentUser = null;
      state.authError =
        'Invalid credentials. Use master name "admin" and password "admin".';
    },

    registerUserSuccess(state, action) {
      const { id, name, email, password, role, customerId } = action.payload;
      state.registeredUsers.push({
        id,
        username: name,
        name,
        email,
        password,
        role,
        customerId,
      });
      state.isAuthenticated = true;
      state.userRole = role;
      state.activeRole = role;
      state.currentUser = {
        id,
        username: name,
        name,
        email,
        role,
        isMasterAdmin: false,
        customerId,
      };
      if (customerId) {
        state.activeCustomerId = customerId;
      }
      state.authError = null;
    },

    setAuthError(state, action) {
      state.authError = action.payload;
    },

    clearAuthError(state) {
      state.authError = null;
    },

    logout(state) {
      state.isAuthenticated = false;
      state.currentUser = null;
      state.userRole = ROLES.CUSTOMER;
      state.activeRole = ROLES.CUSTOMER;
      state.authError = null;
    },

    setActiveRole(state, action) {
      const targetRole = action.payload;
      if (canAccessRole(state.userRole, targetRole)) {
        state.activeRole = targetRole;
      }
    },

    setActiveCustomerId(state, action) {
      state.activeCustomerId = action.payload;
    },

    setActiveGeneralRmId(state, action) {
      state.activeGeneralRmId = action.payload;
    },

    setActiveVerticalRmId(state, action) {
      state.activeVerticalRmId = action.payload;
    },

    syncAuthFromExternal(state, action) {
      if (!action.payload) return;
      state.isAuthenticated = Boolean(
        action.payload.isAuthenticated && action.payload.currentUser
      );
      state.currentUser = action.payload.currentUser || null;
      const nextUserRole =
        action.payload.userRole ||
        action.payload.currentUser?.role ||
        state.userRole;
      state.userRole = nextUserRole;
      if (action.payload.activeRole) {
        state.activeRole = canAccessRole(nextUserRole, action.payload.activeRole)
          ? action.payload.activeRole
          : nextUserRole;
      }
      if (action.payload.activeCustomerId)
        state.activeCustomerId = action.payload.activeCustomerId;
      if (action.payload.activeGeneralRmId)
        state.activeGeneralRmId = action.payload.activeGeneralRmId;
      if (action.payload.activeVerticalRmId)
        state.activeVerticalRmId = action.payload.activeVerticalRmId;
      if (Array.isArray(action.payload.registeredUsers)) {
        state.registeredUsers = action.payload.registeredUsers;
      }
    },
  },
});

export const {
  loginWithCredentials,
  registerUserSuccess,
  setAuthError,
  clearAuthError,
  logout,
  setActiveRole,
  setActiveCustomerId,
  setActiveGeneralRmId,
  setActiveVerticalRmId,
  syncAuthFromExternal,
} = authSlice.actions;

export default authSlice.reducer;
