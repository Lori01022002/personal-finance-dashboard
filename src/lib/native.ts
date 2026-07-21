import { Capacitor } from '@capacitor/core'
import { Keyboard, KeyboardResize } from '@capacitor/keyboard'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

export const isNativeApp = Capacitor.isNativePlatform()

export async function configureNativeApp() {
  if (!isNativeApp) return

  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
    await StatusBar.setStyle({ style: Style.Light })
    await Keyboard.setResizeMode({ mode: KeyboardResize.Body })
    await SplashScreen.hide()
  } catch (error) {
    console.warn('Configurazione nativa non completata:', error)
  }
}
