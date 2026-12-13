import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {} from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

const FADE = 'fade';
const HIDDEN = 'no-hide-descendants';

interface Props {
  visible: boolean;
  title: string;
  /** Called by Cancel buttons, the Android back button and a tap on the backdrop. */
  onClose: () => void;
  children: React.ReactNode;
  testID?: string;
}

/** A centered modal card over a dimmed backdrop; the same on iOS, Android and web. */
export function Dialog({ visible, title, onClose, children, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal visible={visible} transparent animationType={FADE} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.backdrop}>
          {/* The backdrop is a separate layer so taps inside the card do not close it. */}
          <Pressable
            accessibilityElementsHidden
            importantForAccessibility={HIDDEN}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityViewIsModal
            role="dialog"
            aria-modal
            aria-label={title}
            style={styles.card}
            testID={testID}
          >
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    backdrop: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    card: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '90%',
      borderRadius: 16,
      backgroundColor: colors.white,
    },
    content: { gap: 12, padding: 20 },
    title: { fontSize: 20, fontWeight: '600', color: colors.text },
  });
