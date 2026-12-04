package expo.modules.treksorhealthconnect
import android.os.Bundle
import android.app.Activity
import android.content.Intent
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.health.connect.client.PermissionController

class HealthPermissionActivity : ComponentActivity() {
 private val launcher = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { granted ->
  setResult(Activity.RESULT_OK, Intent().putStringArrayListExtra("granted", ArrayList(granted)))
  finish()
 }
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  if (savedInstanceState == null) {
   val requested = intent.getStringExtra("permission")
   if (requested !in setOf("android.permission.health.READ_STEPS","android.permission.health.READ_HEART_RATE","android.permission.health.READ_ACTIVE_CALORIES_BURNED")) { finish(); return }
   launcher.launch(setOf(requested!!))
  }
 }
}
class HealthPrivacyActivity : Activity() {
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  setContentView(TextView(this).apply {
   text = "Treksor health permissions\n\nSteps, heart rate and active calories are optional, read-only and displayed on this device in Progress. They are not uploaded or shared with advertising, Community or Guide. You can disable each metric in Connected devices and revoke access in Health Connect settings."
   textSize = 17f
   setPadding(32,48,32,32)
  })
 }
}
