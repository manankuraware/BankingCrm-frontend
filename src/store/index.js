import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import crmReducer, { pushWsEvent } from './slices/crmSlice';
import {
  AUTH_STORAGE_KEY,
  STORAGE_KEY,
  WS_CHANNEL_NAME,
} from './constants';

const crmSyncMiddleware = (storeApi) => (next) => (action) => {
  const result = next(action);
  const state = storeApi.getState();

  // Persist auth slice changes
  if (action.type?.startsWith('auth/')) {
    try {
      const {
        isAuthenticated,
        currentUser,
        userRole,
        activeRole,
        activeCustomerId,
        activeGeneralRmId,
        activeVerticalRmId,
        registeredUsers,
      } = state.auth;
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          isAuthenticated,
          currentUser,
          userRole,
          activeRole,
          activeCustomerId,
          activeGeneralRmId,
          activeVerticalRmId,
          registeredUsers,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  // Persist CRM state & emit BroadcastChannel WebSocket event when flagged
  if (action.meta?.persistCrm) {
    const {
      verticals,
      staff,
      customers,
      tickets,
      auditLogs,
      nextTicketNumber,
    } = state.crm;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          verticals,
          staff,
          customers,
          tickets,
          auditLogs,
          nextTicketNumber,
        })
      );
    } catch {
      // ignore storage quota errors
    }

    if (action.meta.wsEvent) {
      const fullEvent = {
        id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        ...action.meta.wsEvent,
      };

      storeApi.dispatch(pushWsEvent(fullEvent));

      try {
        const channel = new BroadcastChannel(WS_CHANNEL_NAME);
        channel.postMessage({ type: 'STATE_SYNC', event: fullEvent });
        channel.close();
      } catch {
        // BroadcastChannel unsupported fallback
      }
    }
  }

  return result;
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
    crm: crmReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(crmSyncMiddleware),
});

export * from './constants';
