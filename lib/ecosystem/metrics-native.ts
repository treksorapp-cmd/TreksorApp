import {Platform,Linking} from "react-native";
import {requireOptionalNativeModule} from "expo-modules-core";
import type {Metric} from "./daily-health";
type Bridge={isAvailable():boolean|Promise<boolean>;requestMetricAccess?(metric:Metric):Promise<boolean>;readMetric?(metric:Metric):Promise<unknown>;openHealthSettings?():Promise<void>};
const native=Platform.OS==="ios"?requireOptionalNativeModule<Bridge>("TreksorHealth"):Platform.OS==="android"?requireOptionalNativeModule<Bridge>("TreksorHealthConnect"):null;
export const healthProvider=Platform.OS==="android"?"Health Connect":"Apple Health";
export async function metricsAvailable(){return !!native?.readMetric&&!!native?.requestMetricAccess&&await native.isAvailable();}
export async function authorizeMetric(metric:Metric){if(!native?.requestMetricAccess||!await metricsAvailable())throw Error("A compatible health-enabled build is required.");return native.requestMetricAccess(metric);}
export async function fetchMetric(metric:Metric){if(!native?.readMetric||!await metricsAvailable())return null;return native.readMetric(metric);}
export async function openHealthSettings(){if(native?.openHealthSettings)await native.openHealthSettings();else await Linking.openSettings();}
