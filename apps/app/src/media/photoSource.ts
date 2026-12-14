import * as ImagePicker from 'expo-image-picker';

/** Where a new photo comes from: the gallery (the file chooser on web) or the camera. */
export type PhotoSource = 'library' | 'camera';

/** Asks for the camera once; true when the app may use it. */
export async function ensureCameraPermission(): Promise<boolean> {
  const current = await ImagePicker.getCameraPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await ImagePicker.requestCameraPermissionsAsync()).granted;
}

/** Opens the gallery or the camera with the same options. The camera returns one photo. */
export function launchPicker(
  source: PhotoSource,
  options: ImagePicker.ImagePickerOptions,
): Promise<ImagePicker.ImagePickerResult> {
  return source === 'camera'
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options);
}
