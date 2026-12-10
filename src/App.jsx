import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AUTH_STORAGE_KEY,
  ROLES,
  STORAGE_KEY,
  WS_CHANNEL_NAME,
  canAccessRole,
  loadInitialCrmState,
} from './store';
import { syncAuthFromExternal } from './store/slices/authSlice';
import {
  dismissOldestWsEvent,
  pushWsEvent,
  syncCrmFromExternal,
} from './store/slices/crmSlice';
import { BackgroundAura } from './components/aceternity/Primitives';
import { TopNavBar } from './components/shared/TopNavBar';
import { WsEventToast } from './components/shared/WsEventToast';
import { AuthPortal } from './components/auth/AuthPortal';
import { CustomerPortal } from './components/portals/CustomerPortal';
import { GeneralRmPortal } from './components/portals/GeneralRmPortal';
import { VerticalRmPortal } from './components/portals/VerticalRmPortal';
import { BranchManagerPortal } from './components/portals/BranchManagerPortal';

function StoreSyncManager() {
  const dispatch = useDispatch();
  const wsEventsCount = useSelector((state) => state.crm.wsEvents.length);

  // Cross-tab BroadcastChannel & localStorage sync
  useEffect(() => {
    let channel;
    try {
      channel = new BroadcastChannel(WS_CHANNEL_NAME);
      channel.onmessage = (msg) => {
        if (msg.data?.type === 'STATE_SYNC') {
          dispatch(syncCrmFromExternal(loadInitialCrmState()));
          if (msg.data.event) {
            dispatch(pushWsEvent(msg.data.event));
          }
        }
      };
    } catch {
      // BroadcastChannel unsupported fallback
    }

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          dispatch(syncCrmFromExternal(JSON.parse(e.newValue)));
        } catch {
          // ignore
        }
      }
      if (e.key === AUTH_STORAGE_KEY && e.newValue) {
        try {
          dispatch(syncAuthFromExternal(JSON.parse(e.newValue)));
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [dispatch]);

  // Auto-dismiss WebSocket toast banners after 5.5s
  useEffect(() => {
    if (wsEventsCount === 0) return;
    const timer = setTimeout(() => {
      dispatch(dismissOldestWsEvent());
    }, 5500);
    return () => clearTimeout(timer);
  }, [wsEventsCount, dispatch]);

  return null;
}

export default function App() {
  const { userRole, activeRole, isAuthenticated } = useSelector(
    (state) => state.auth
  );
  const effectiveRole = canAccessRole(userRole, activeRole)
    ? activeRole
    : userRole;

  return (
    <>
      <StoreSyncManager />
      {!isAuthenticated ? (
        <BackgroundAura>
          <AuthPortal />
          <WsEventToast />
        </BackgroundAura>
      ) : (
        <BackgroundAura>
          <TopNavBar />
          <main className="pb-16">
            {effectiveRole === ROLES.CUSTOMER && <CustomerPortal />}
            {effectiveRole === ROLES.GENERAL_RM && <GeneralRmPortal />}
            {effectiveRole === ROLES.VERTICAL_RM && <VerticalRmPortal />}
            {effectiveRole === ROLES.BRANCH_MANAGER && <BranchManagerPortal />}
          </main>
          <WsEventToast />
        </BackgroundAura>
      )}
    </>
  );
}
