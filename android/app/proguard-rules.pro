# Preserve annotations, generic signatures, and line numbers for Capacitor reflection and Play Console stack traces
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# Keep Capacitor annotations intact so R8 Full Mode does not assume getAnnotation(...) returns null
# and strip PluginHandle.pluginAnnotation (which causes NPE in Bridge.getPermissionStates on Android 13+)
-keep @interface com.getcapacitor.annotation.** { *; }
-keep @interface com.getcapacitor.PluginMethod { *; }
-keep @interface com.getcapacitor.NativePlugin { *; }

# Keep Capacitor core plugin and bridge classes accessed via reflection or holding plugin annotations
-keep class com.getcapacitor.PluginHandle { *; }
-keep class com.getcapacitor.Plugin { *; }
-keep class com.getcapacitor.PluginCall { *; }
-keep class com.getcapacitor.PluginMethodHandle { *; }
-keep class com.getcapacitor.PluginResult { *; }
-keep class com.getcapacitor.JSObject { *; }
-keep class com.getcapacitor.JSArray { *; }
-keep class com.getcapacitor.MessageHandler { *; }
-keep class com.getcapacitor.Bridge {
    com.getcapacitor.MessageHandler msgHandler;
}
-keep class com.getcapacitor.CapacitorWebView { *; }

# Keep all Capacitor plugins, plugin methods, permission callbacks, and activity callbacks
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keep @com.getcapacitor.NativePlugin public class * { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }

# @capgo/capacitor-updater does not declare consumerProguardFiles in its build.gradle
-keep class ee.forgr.capacitor_updater.** { *; }
-keep class androidx.webkit.WebViewFeature { *; }
-keep class androidx.webkit.WebViewCompat { *; }

# Keep AppWidgetProvider classes loaded via Class.forName by capacitor-widget-bridge
-keep class com.iitcalendar.applet.DailyTimesWidgetProvider { *; }
-keep class com.iitcalendar.applet.StatsWidgetProvider { *; }
