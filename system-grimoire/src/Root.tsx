import { useEffect } from 'react';
import { App } from './App';
import { AuthScreen, ChooseScreen, FailedScreen, Loading, RecoveryScreen } from './AuthScreen';
import { boot, useSession } from './session';

export function Root() {
  const { phase, user, fresh } = useSession();
  useEffect(() => void boot(), []);
  if (phase === 'app') return <App key={user?.id ?? 'local'} fresh={fresh} />;
  return { loading: <Loading />, auth: <AuthScreen />, recovery: <RecoveryScreen />, choose: <ChooseScreen />, failed: <FailedScreen /> }[phase];
}
