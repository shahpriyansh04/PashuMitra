import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../services/api';
import { FarmAlert, getFarmAlerts } from '../services/farmApi';

export function useFarmAlerts() {
  const [alerts, setAlerts] = useState<FarmAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setAlerts(await getFarmAlerts());
    } catch (reason) {
      setError(errorMessage(reason, 'Alerts could not be loaded.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { alerts, isLoading, error, reload };
}
