package expo.modules.treksorhealthconnect
import android.content.Context
import android.content.Intent
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Coroutine
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class TreksorHealthConnectModule : Module() {
 private fun context(): Context = appContext.reactContext ?: error("Open Treksor first")
 private fun available() = HealthConnectClient.getSdkStatus(context()) == HealthConnectClient.SDK_AVAILABLE
 private fun client(): HealthConnectClient { check(available()) { "Health Connect is unavailable or needs updating" }; return HealthConnectClient.getOrCreate(context()) }
 private fun permission(metric: String): String = when(metric) {
  "steps" -> HealthPermission.getReadPermission(StepsRecord::class)
  "heartRate" -> HealthPermission.getReadPermission(HeartRateRecord::class)
  "activeCalories" -> HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)
  else -> error("Unknown metric")
 }
 override fun definition() = ModuleDefinition {
  Name("TreksorHealthConnect")
  Function("isAvailable") { available() }
  AsyncFunction("requestMetricAccess") Coroutine { metric: String ->
   val p = permission(metric)
   if (client().permissionController.getGrantedPermissions().contains(p)) true
   else {
    // Use system settings to grant access; never claim a permission was granted
    // just because the permission activity was opened.
    val activity = appContext.currentActivity ?: error("Open Treksor first")
    activity.startActivity(Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
    false
   }
  }
  AsyncFunction("openHealthSettings") {
   val activity = appContext.currentActivity ?: error("Open Treksor first")
   activity.startActivity(Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
  }
  AsyncFunction("readMetric") Coroutine { metric: String ->
   val c = client()
   if (!c.permissionController.getGrantedPermissions().contains(permission(metric))) return@Coroutine null
   val now = Instant.now()
   val start = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
   val range = TimeRangeFilter.between(start, now)
   when(metric) {
    "steps" -> c.aggregate(AggregateRequest(metrics=setOf(StepsRecord.COUNT_TOTAL),timeRangeFilter=range))[StepsRecord.COUNT_TOTAL]?.let { mapOf("value" to it.toDouble(),"date" to now.toString(),"source" to "Health Connect") }
    "activeCalories" -> c.aggregate(AggregateRequest(metrics=setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),timeRangeFilter=range))[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.let { mapOf("value" to it.inKilocalories,"date" to now.toString(),"source" to "Health Connect") }
    "heartRate" -> {
     var token: String? = null
     var latest: HeartRateRecord.Sample? = null
     var source = ""
     do {
      val result = c.readRecords(ReadRecordsRequest(HeartRateRecord::class,timeRangeFilter=range,pageSize=1000,pageToken=token))
      for (record in result.records) for (sample in record.samples) {
       if (!sample.time.isBefore(start) && !sample.time.isAfter(now) && (latest == null || sample.time.isAfter(latest!!.time))) {
        latest = sample; source = record.metadata.dataOrigin.packageName
       }
      }
      token = result.pageToken
     } while (token != null)
     latest?.let { mapOf("value" to it.beatsPerMinute.toDouble(),"date" to it.time.toString(),"source" to source) }
    }
    else -> null
   }
  }
 }
}
