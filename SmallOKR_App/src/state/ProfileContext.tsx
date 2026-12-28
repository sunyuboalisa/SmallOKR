import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useIsFocused } from '@react-navigation/native';
import useUserService from '../service/UserService';
import { UserContext } from './UserContext';

type Profile = { username: string; email: string };
type ProfileState = { profile?: Profile; failed: boolean; retry: () => void };
export const ProfileContext = createContext<ProfileState>({
  failed: false,
  retry: () => {},
});
const freshness = 60000;

// Keep the request alive across the settings stack, never across sessions.
export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { userInfo } = useContext(UserContext);
  const focused = useIsFocused();
  const { getProfile } = useUserService();
  const session = useMemo(
    () => ({ loadedAt: 0, pending: false }),
    [
      userInfo.token,
      userInfo.tenantId,
      userInfo.namespaceUrl,
      userInfo.username,
    ],
  );
  const [state, setState] = useState<{
    session: typeof session;
    profile?: Profile;
    failed: boolean;
  }>({ session, failed: false });
  const current = React.useRef(session);
  current.current = session;
  const retry = useCallback(() => {
    if (session.pending) return;
    session.pending = true;
    setState(prev => ({
      session,
      profile: prev.session === session ? prev.profile : undefined,
      failed: false,
    }));
    getProfile()
      .then(profile => {
        if (current.current !== session) return;
        session.loadedAt = Date.now();
        setState({ session, profile, failed: false });
      })
      .catch(() => {
        if (current.current === session) setState({ session, failed: true });
      })
      .finally(() => {
        session.pending = false;
      });
  }, [session, getProfile]);
  useEffect(() => {
    if (
      focused &&
      (!session.loadedAt || Date.now() - session.loadedAt >= freshness)
    )
      retry();
  }, [focused, retry, session]);
  const value = useMemo(
    () => ({
      profile: state.session === session ? state.profile : undefined,
      failed: state.session === session && state.failed,
      retry,
    }),
    [state, session, retry],
  );
  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}
