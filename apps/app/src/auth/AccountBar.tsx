import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SignOutControl } from './SignOutControl';

const SETTINGS = '/settings';

/**
 * A slim bar above every signed-in screen with "Sign out". Hidden on Settings, whose
 * account section has the same control.
 */
export function AccountBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  if (pathname === SETTINGS) return null;
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]} testID="account-bar">
      <SignOutControl variant="bar" testID="bar-sign-out" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 12 },
});
