import NativeUtils from "../NativeUtils";

export const isSystemDarkMode: boolean = NativeUtils.isSystemDarkMode;

/** Returns the dominant color of an image from a local file URI as a hex string. */
export function getDominantColor(imageUri: string): Promise<string> {
  return NativeUtils.getDominantColor(imageUri);
}
