import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RemotePhoto } from './RemotePhoto';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const ANIMATION_MS = 200;
const DARK = 'dark';
const CONTAIN = 'contain';

interface Props {
  uri: string | undefined;
  placeholderUri: string | undefined;
  cacheKey: string;
  failed: boolean;
  /** The photo's own size, to fit it in the box. */
  photoWidth: number;
  photoHeight: number;
  /** The page's size. */
  boxWidth: number;
  boxHeight: number;
  /** False for pages off screen: they go back to the fitted size. */
  active: boolean;
  /** Dragging moves the photo; only while it is zoomed, so the gallery gets swipes otherwise. */
  panEnabled: boolean;
  onZoomChange: (zoomed: boolean) => void;
  testID?: string;
}

function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

/**
 * A photo fitted to its page that zooms up to 4x with a pinch or a double tap, and moves by
 * dragging while zoomed without going past its edges. At the fitted size it lets the
 * gallery receive the swipe.
 */
export function ZoomablePhoto({
  uri,
  placeholderUri,
  cacheKey,
  failed,
  photoWidth,
  photoHeight,
  boxWidth,
  boxHeight,
  active,
  panEnabled,
  onZoomChange,
  testID,
}: Props) {
  const fit = Math.min(boxWidth / Math.max(photoWidth, 1), boxHeight / Math.max(photoHeight, 1));
  const fittedWidth = photoWidth * fit;
  const fittedHeight = photoHeight * fit;

  const scale = useSharedValue(MIN_SCALE);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startScale = useSharedValue(MIN_SCALE);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const zoomed = useSharedValue(false);

  useEffect(() => {
    if (active) return;
    scale.set(MIN_SCALE);
    x.set(0);
    y.set(0);
    zoomed.set(false);
  }, [active, scale, x, y, zoomed]);

  /** How far the photo can move at a scale before an edge passes the box's edge. */
  function limits(at: number): { maxX: number; maxY: number } {
    'worklet';
    return {
      maxX: Math.max(0, (fittedWidth * at - boxWidth) / 2),
      maxY: Math.max(0, (fittedHeight * at - boxHeight) / 2),
    };
  }

  function report(isZoomed: boolean) {
    'worklet';
    if (zoomed.get() === isZoomed) return;
    zoomed.set(isZoomed);
    scheduleOnRN(onZoomChange, isZoomed);
  }

  const pinch = usePinchGesture({
    onBegin: () => {
      'worklet';
      startScale.set(scale.get());
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = clamp(startScale.get() * event.scale, MIN_SCALE, MAX_SCALE);
      // Keep the point under the fingers in place.
      const focusX = event.focalX - boxWidth / 2;
      const focusY = event.focalY - boxHeight / 2;
      const ratio = next / startScale.get();
      const { maxX, maxY } = limits(next);
      scale.set(next);
      x.set(clamp(focusX - (focusX - startX.get()) * ratio, -maxX, maxX));
      y.set(clamp(focusY - (focusY - startY.get()) * ratio, -maxY, maxY));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() <= MIN_SCALE + 0.01) {
        scale.set(withTiming(MIN_SCALE, { duration: ANIMATION_MS }));
        x.set(withTiming(0, { duration: ANIMATION_MS }));
        y.set(withTiming(0, { duration: ANIMATION_MS }));
        report(false);
      } else {
        report(true);
      }
    },
  });

  const pan = usePanGesture({
    enabled: panEnabled,
    onBegin: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (event) => {
      'worklet';
      const { maxX, maxY } = limits(scale.get());
      x.set(clamp(startX.get() + event.translationX, -maxX, maxX));
      y.set(clamp(startY.get() + event.translationY, -maxY, maxY));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet';
      if (scale.get() > MIN_SCALE) {
        scale.set(withTiming(MIN_SCALE, { duration: ANIMATION_MS }));
        x.set(withTiming(0, { duration: ANIMATION_MS }));
        y.set(withTiming(0, { duration: ANIMATION_MS }));
        report(false);
        return;
      }
      // Zoom in around the tapped point.
      const focusX = event.x - boxWidth / 2;
      const focusY = event.y - boxHeight / 2;
      const { maxX, maxY } = limits(DOUBLE_TAP_SCALE);
      scale.set(withTiming(DOUBLE_TAP_SCALE, { duration: ANIMATION_MS }));
      x.set(
        withTiming(clamp(-focusX * (DOUBLE_TAP_SCALE - 1), -maxX, maxX), {
          duration: ANIMATION_MS,
        }),
      );
      y.set(
        withTiming(clamp(-focusY * (DOUBLE_TAP_SCALE - 1), -maxY, maxY), {
          duration: ANIMATION_MS,
        }),
      );
      report(true);
    },
  });

  const pinchAndPan = useSimultaneousGestures(pinch, pan);
  const gesture = useCompetingGestures(doubleTap, pinchAndPan);

  const transform = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.box, { width: boxWidth, height: boxHeight }]} testID={testID}>
        {/* The photo takes no pointer events: on web a mouse drag would start a native image drag. */}
        <Animated.View
          style={[styles.photo, { width: fittedWidth, height: fittedHeight }, transform]}
        >
          <RemotePhoto
            uri={uri}
            placeholderUri={placeholderUri}
            cacheKey={cacheKey}
            failed={failed}
            contentFit={CONTAIN}
            tone={DARK}
            style={StyleSheet.absoluteFill}
            testID={testID ? `${testID}-photo` : undefined}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { pointerEvents: 'none' },
});
