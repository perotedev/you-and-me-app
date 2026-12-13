import { StyleSheet, Text, View } from 'react-native';

import { envResult } from '@/lib/env';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>You & Me</Text>
      {!envResult.success && (
        <Text style={styles.warning}>
          {envResult.error.issues.map((issue) => issue.message).join('\n')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '600',
  },
  warning: {
    color: '#b42318',
    textAlign: 'center',
  },
});
