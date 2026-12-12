package expo.modules.nativeutils.color

import android.content.Context
import android.content.res.Configuration
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.palette.graphics.Palette

// Based on:
//  - https://github.com/zoontek/react-native-bootsplash/blob/7.1.0/android/src/main/java/com/zoontek/rnbootsplash/RNBootSplashModuleImpl.kt#L226
fun isSystemDarkMode(context: Context?): Boolean {
  if (context == null) return false
  val uiMode = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
  return uiMode == Configuration.UI_MODE_NIGHT_YES
}

fun getDominantColor(imageUri: String): String {
  val uri = Uri.parse(imageUri)
  if (uri.scheme != "file") throw IllegalArgumentException("Expected a file URI: $imageUri")

  val imagePath = uri.path ?: throw IllegalArgumentException("Invalid file URI: $imageUri")
  val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
  BitmapFactory.decodeFile(imagePath, bounds)
  if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
    throw IllegalArgumentException("Unable to decode image: $imageUri")
  }

  val options = BitmapFactory.Options().apply {
    inSampleSize = calculateInSampleSize(bounds.outWidth, bounds.outHeight)
  }
  val bitmap = BitmapFactory.decodeFile(imagePath, options)
    ?: throw IllegalArgumentException("Unable to decode image: $imageUri")
  val dominantColor = try {
    // Get "dominant" color with default filters removed.
    val unfilteredPalette = Palette.from(bitmap).clearFilters().generate()
    val totalPixels = unfilteredPalette.swatches.sumOf { it.population }
    val dominant = unfilteredPalette.dominantSwatch
      ?: throw IllegalStateException("No dominant color found in image: $imageUri")
    val dominantPixelRatio = dominant.population.toFloat() / totalPixels

    // If "dominant" color account for 75% of the pixels, use it.
    if (dominantPixelRatio >= 0.75f) {
      dominant.rgb
    } else {
      // Use "dominant" color with default filters.
      Palette.from(bitmap).generate().dominantSwatch?.rgb
        ?: dominant.rgb
    }
  } finally {
    bitmap.recycle()
  }

  return String.format("#%06X", 0xFFFFFF and dominantColor)
}

private fun calculateInSampleSize(width: Int, height: Int): Int {
  var sampleSize = 1
  while (width / sampleSize > 512 || height / sampleSize > 512) {
    sampleSize *= 2
  }
  return sampleSize
}
