// The website sends the browser to designstager://auth?code=… after login.
// Normally the secure browser window catches it; if Android opens the app here instead, finish the sign-in.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { ERRORS } from '../lib/webLogin';
import { C } from '../lib/theme';

export default function AuthReturn() {
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const { finishWebLogin, signedIn } = useAuth();
  const [msg, setMsg] = useState('');

  useEffect(() => {
    (async () => {
      if (signedIn) return router.replace('/');
      if (error) return setMsg(ERRORS[error] || ERRORS.failed);
      if (!code) return setMsg(ERRORS.failed);
      try {
        await finishWebLogin(code);
        router.replace('/');
      } catch (e: any) {
        setMsg(e?.message || ERRORS.failed);
      }
    })();
  }, [code, error, finishWebLogin, signedIn]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, backgroundColor: C.navy }}>
      {msg ? (
        <>
          <T w="medium" size={15} color="#fff" style={{ textAlign: 'center', marginBottom: 18 }}>
            {msg}
          </T>
          <Button title="Back to login" onPress={() => router.replace('/login')} style={{ alignSelf: 'stretch' }} />
        </>
      ) : (
        <ActivityIndicator color="#fff" />
      )}
    </View>
  );
}
