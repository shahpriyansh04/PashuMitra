import { useEffect } from 'react';
import { router } from 'expo-router';

export default function AssistantRedirect() {
  useEffect(() => {
    router.replace('/(tabs)/assistant');
  }, []);

  return null;
}