import ExpoModulesCore
import HealthKit

public class TreksorHealthModule: Module {
  private let health = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("TreksorHealth")
    Function("isAvailable") { HKHealthStore.isHealthDataAvailable() }
    Function("supportsExpandedSources") { true }
    AsyncFunction("requestMetricAccess") { (metric: String, promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let spec = Self.metric(metric) else {
        promise.reject("HEALTH_UNAVAILABLE", "Metric unavailable."); return
      }
      self.health.requestAuthorization(toShare: [], read: [spec.0]) { success, error in
        if let error = error { promise.reject("HEALTH_PERMISSION", error.localizedDescription) }
        else { promise.resolve(success) }
      }
    }
    AsyncFunction("readMetric") { (metric: String, promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let spec = Self.metric(metric) else {
        promise.reject("HEALTH_UNAVAILABLE", "Metric unavailable."); return
      }
      let now = Date(), start = Calendar.current.startOfDay(for: now)
      let predicate = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
      let formatter = ISO8601DateFormatter()
      if metric == "heartRate" {
        let query = HKSampleQuery(sampleType: spec.0, predicate: predicate, limit: 1, sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)]) { _, samples, error in
          if let error = error { promise.reject("HEALTH_READ", error.localizedDescription); return }
          guard let sample = samples?.first as? HKQuantitySample else { promise.resolve(nil); return }
          promise.resolve(["value": sample.quantity.doubleValue(for: spec.1), "date": formatter.string(from: sample.endDate), "source": sample.sourceRevision.source.name])
        }
        self.health.execute(query)
      } else {
        // Use HealthKit's aggregate rather than adding individual device samples.
        let query = HKStatisticsQuery(quantityType: spec.0, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, result, error in
          if let error = error { promise.reject("HEALTH_READ", error.localizedDescription); return }
          guard let sum = result?.sumQuantity() else { promise.resolve(nil); return }
          promise.resolve(["value": sum.doubleValue(for: spec.1), "date": formatter.string(from: now), "source": "Apple Health"])
        }
        self.health.execute(query)
      }
    }
    AsyncFunction("requestCardioFitnessAccess") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let vo2 = HKQuantityType.quantityType(forIdentifier: .vo2Max) else {
        promise.reject("HEALTH_UNAVAILABLE", "Cardio fitness is unavailable."); return
      }
      self.health.requestAuthorization(toShare: [], read: [vo2]) { success, error in
        if let error = error { promise.reject("HEALTH_PERMISSION", error.localizedDescription) }
        else if !success { promise.reject("HEALTH_PERMISSION", "The permission request was not completed.") }
        else { promise.resolve(true) }
      }
    }
    AsyncFunction("readCardioFitness") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let vo2 = HKQuantityType.quantityType(forIdentifier: .vo2Max) else {
        promise.reject("HEALTH_UNAVAILABLE", "Cardio fitness is unavailable."); return
      }
      let end = Date()
      let start = Calendar.current.date(byAdding: .day, value: -365, to: end)!
      let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
      let query = HKSampleQuery(sampleType: vo2, predicate: predicate, limit: 500,
        sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)]) { _, samples, error in
        if let error = error { promise.reject("HEALTH_READ", error.localizedDescription); return }
        let unit = HKUnit(from: "ml/kg/min")
        let formatter = ISO8601DateFormatter()
        let rows: [[String: Any]] = (samples as? [HKQuantitySample] ?? []).compactMap { sample in
          let source = sample.sourceRevision.source
          let bundle = source.bundleIdentifier.lowercased()
          guard bundle.hasPrefix("com.apple.") || bundle.hasPrefix("com.garmin.") || bundle.hasPrefix("com.ouraring.") || bundle.hasPrefix("com.whoop.") else { return nil }
          let value = sample.quantity.doubleValue(for: unit)
          guard value.isFinite, value > 0 else { return nil }
          return ["id": sample.uuid.uuidString.lowercased(), "sourceId": source.bundleIdentifier,
                  "sourceName": source.name, "date": formatter.string(from: sample.endDate), "value": value]
        }
        promise.resolve(rows)
      }
      self.health.execute(query)
    }
    // A successful permission sheet does NOT establish read permission. Apple intentionally hides it.
    AsyncFunction("requestReadAccess") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable() else {
        promise.reject("HEALTH_UNAVAILABLE", "Apple Health is unavailable on this device."); return
      }
      self.health.requestAuthorization(toShare: [], read: [HKObjectType.workoutType()]) { success, error in
        if let error = error { promise.reject("HEALTH_PERMISSION", error.localizedDescription) }
        else if !success { promise.reject("HEALTH_PERMISSION", "The permission request was not completed.") }
        else { promise.resolve(true) }
      }
    }
    AsyncFunction("requestSleepAccess") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
        promise.reject("HEALTH_UNAVAILABLE", "Sleep data is unavailable."); return
      }
      self.health.requestAuthorization(toShare: [], read: [sleep]) { success, error in
        if let error = error { promise.reject("HEALTH_PERMISSION", error.localizedDescription) }
        else if !success { promise.reject("HEALTH_PERMISSION", "The request was not completed.") }
        else { promise.resolve(true) }
      }
    }
    AsyncFunction("readSleep") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
        promise.reject("HEALTH_UNAVAILABLE", "Sleep data is unavailable."); return
      }
      let end = Date()
      let start = Calendar.current.date(byAdding: .day, value: -31, to: end)!
      let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: [])
      let query = HKSampleQuery(sampleType: sleep, predicate: predicate, limit: 30001,
                                sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: false)]) { _, samples, error in
        if let error = error { promise.reject("HEALTH_READ", error.localizedDescription); return }
        guard let samples = samples as? [HKCategorySample] else { promise.resolve([]); return }
        if samples.count > 30000 { promise.reject("HEALTH_LIMIT", "Too many sleep samples. Your saved import has not changed."); return }
        let formatter = ISO8601DateFormatter()
        let rows: [[String: Any]] = samples.compactMap { sample in
          let source = sample.sourceRevision.source, bundle = sample.sourceRevision.source.bundleIdentifier.lowercased()
          guard bundle.hasPrefix("com.apple.") || bundle.hasPrefix("com.garmin.") || bundle.hasPrefix("com.ouraring.") || bundle.hasPrefix("com.whoop.") else { return nil }
          return ["id": sample.uuid.uuidString.lowercased(), "sourceId": source.bundleIdentifier,
                  "sourceName": source.name, "device": sample.device?.model ?? "",
                  "start": formatter.string(from: sample.startDate), "end": formatter.string(from: sample.endDate),
                  "value": sample.value]
        }
        promise.resolve(rows)
      }
      self.health.execute(query)
    }
    AsyncFunction("readWorkouts") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable() else {
        promise.reject("HEALTH_UNAVAILABLE", "Apple Health is unavailable."); return
      }
      let end = Date()
      let start = Calendar.current.date(byAdding: .day, value: -29, to: Calendar.current.startOfDay(for: end))!
      let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
      let query = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: predicate, limit: 2001,
                                sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: false)]) { _, samples, error in
        if let error = error { promise.reject("HEALTH_READ", error.localizedDescription); return }
        guard let workouts = samples as? [HKWorkout] else { promise.resolve([]); return }
        if workouts.count > 2000 { promise.reject("HEALTH_LIMIT", "Too many workouts to import safely. Your saved history has not changed."); return }
        let formatter = ISO8601DateFormatter()
        let rows: [[String: Any]] = workouts.compactMap { workout in
          let source = workout.sourceRevision.source
          // Read only approved HealthKit sources. Strava and unknown sources remain excluded.
          let bundle = source.bundleIdentifier.lowercased()
          guard bundle.hasPrefix("com.apple.") || bundle.hasPrefix("com.garmin.") || bundle.hasPrefix("com.ouraring.") || bundle.hasPrefix("com.whoop.") else { return nil }
          var row: [String: Any] = [
            "id": workout.uuid.uuidString.lowercased(), "sourceId": source.bundleIdentifier,
            "sourceName": source.name, "device": workout.device?.model ?? "",
            "start": formatter.string(from: workout.startDate), "end": formatter.string(from: workout.endDate),
            "durationSeconds": workout.duration, "kind": Self.kind(workout.workoutActivityType)
          ]
          if let distance = workout.totalDistance { row["distanceMeters"] = distance.doubleValue(for: .meter()) }
          return row
        }
        promise.resolve(rows)
      }
      self.health.execute(query)
    }
  }
  private static func metric(_ name: String) -> (HKQuantityType, HKUnit)? {
    let identifier: HKQuantityTypeIdentifier
    let unit: HKUnit
    switch name {
      case "steps": identifier = .stepCount; unit = .count()
      case "heartRate": identifier = .heartRate; unit = HKUnit.count().unitDivided(by: .minute())
      case "activeCalories": identifier = .activeEnergyBurned; unit = .kilocalorie()
      default: return nil
    }
    guard let quantity = HKQuantityType.quantityType(forIdentifier: identifier) else { return nil }
    return (quantity, unit)
  }
  private static func kind(_ type: HKWorkoutActivityType) -> String {
    switch type {
      case .running: return "Run"
      case .walking: return "Walk"
      case .hiking: return "Hike"
      case .cycling: return "Ride"
      case .swimming: return "Swim"
      case .traditionalStrengthTraining, .functionalStrengthTraining: return "Strength"
      case .yoga: return "Yoga"
      case .highIntensityIntervalTraining: return "Intervals"
      case .rowing: return "Row"
      default: return "Workout"
    }
  }
}
