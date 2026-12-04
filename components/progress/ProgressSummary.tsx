import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@/components/ui/BrandIcon';
import Svg, { Circle, Line, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { dayDate, displayDay } from '@/lib/progress-metrics';
import { buildProgressSummary, type RecentProgress } from '@/lib/progress-summary';
import { colors, type } from '@/theme/architect';

type Props = {
  children?: React.ReactNode; unavailable?: boolean; awaitingRecords?: boolean; weekDates?:string[]; today?:string;
  summary: ReturnType<typeof buildProgressSummary>; period: 7 | 30 | 180 | 365; periodOffset: number; onNavigate: (direction: number) => void;
  loading: boolean; error: boolean; onRetry: () => void;
  health: { loading: boolean; error: boolean; hasSnapshot: boolean; savedAt: string | null };
  onConnections: () => void; onEvent: (event: RecentProgress) => void; onDetails: () => void;
  onPeriod: (period: 7 | 30 | 180 | 365) => void; onDay: (date: string) => void;
};

type PlotPoint = { x:number; y:number };
type MonthBucket = { key:string; label:string; active:number; total:number };
const plotNumber=(value:number)=>Number(value.toFixed(3));
const plotPoint=(x:number,y:number):PlotPoint=>({x:plotNumber(x),y:plotNumber(y)});

// Both paths and markers consume the very same rounded coordinates.
// Horizontal endpoint tangents keep every turning point centered on its marker,
// and prevent overshooting the recorded values.
function smoothPlot(points:PlotPoint[]) {
  return points.reduce((d,point,i)=>{
    if(i===0)return `M ${point.x} ${point.y}`;
    const prev=points[i-1],dx=(point.x-prev.x)*0.42;
    return d+` C ${plotNumber(prev.x+dx)} ${prev.y} ${plotNumber(point.x-dx)} ${point.y} ${point.x} ${point.y}`;
  },"");
}
function areaPlot(points:PlotPoint[],bottom:number) {
  if(points.length<2)return "";
  return smoothPlot(points)+` L ${points[points.length-1].x} ${bottom} L ${points[0].x} ${bottom} Z`;
}

// Daily activity (1 recorded, 0 not recorded). Each point is centered in its date slot;
// the curve stops at the last elapsed date, not a future day.
function ActivityTrend({ days, period, awaitingRecords=false, weekDates }: { days: { date: string; active: boolean }[]; period: 7 | 30 | 180 | 365; awaitingRecords?:boolean; weekDates?:string[] }) {
  const left = 12, right = 308, top = 14, bottom = 99;
  const total = days.filter(day => day.active).length;
  // Use calendar slots even when the current week or month is incomplete.
  const firstDay=days[0]?dayDate(days[0].date):null;
  const slots=Math.max(1,period===7?7:period===30&&firstDay?new Date(firstDay.getFullYear(),firstDay.getMonth()+1,0).getDate():days.length);
  // For long windows plot the proportion of active days in successive seven-day
  // groups. A group with no recorded activity is zero; partial groups use elapsed days.
  const grouped=period>=180;
  const samples=grouped?Array.from({length:Math.ceil(days.length/7)},(_,i)=>{
    const group=days.slice(i*7,i*7+7);
    return {date:group[group.length-1].date,value:group.filter(day=>day.active).length/group.length,x:i*7+group.length/2};
  }):days.map((day,i)=>({date:day.date,value:day.active?1:0,x:i+.5}));
  const points=samples.map(sample=>plotPoint(left+sample.x*(right-left)/slots,bottom-sample.value*(bottom-top)));
  const path = smoothPlot(points);
  const filled = areaPlot(points,bottom);
  const first = days[0] ? dayDate(days[0].date) : null;
  const last = period===7&&weekDates?.[6]?dayDate(weekDates[6]):period===30&&firstDay?new Date(firstDay.getFullYear(),firstDay.getMonth()+1,0):days[days.length - 1] ? dayDate(days[days.length - 1].date) : null;
  const dateLabel = (date: Date | null) => date?.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) ?? '';
  return <View style={s.trend}>
    <View style={s.trendHeader}><Text style={s.trendTitle}>{grouped?'WEEKLY ACTIVITY':'DAILY ACTIVITY'}</Text><Text style={s.trendSubtitle}>{awaitingRecords?'—':total} total</Text></View>
    <Svg width="100%" height={110} viewBox="0 0 320 110" accessibilityLabel={awaitingRecords?'Activity records not yet loaded':total + ' recorded active days from ' + dateLabel(first) + ' to ' + dateLabel(last)}>
      <Defs><LinearGradient id="activityArea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.gold} stopOpacity={0.24}/><Stop offset="1" stopColor={colors.gold} stopOpacity={0.02}/></LinearGradient></Defs>
      <Line x1={left} y1={(top+bottom)/2} x2={right} y2={(top+bottom)/2} stroke={colors.border} strokeWidth={0.6} strokeDasharray="3 5"/>
      <Line x1={left} y1={bottom} x2={right} y2={bottom} stroke={colors.border} strokeWidth={1}/>
      <Line x1={left} y1={top} x2={right} y2={top} stroke={colors.border} strokeWidth={0.6} strokeDasharray="3 5"/>
      {!awaitingRecords&&points.length>0&&<>
      {points.length>1&&<><Path d={filled} fill="url(#activityArea)"/>
      <Path d={path} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/></>}
      {points.map((point,index)=>samples[index].value>0&&(period===7||points.length===1||samples[index].value>=(samples[index-1]?.value??0)&&samples[index].value>=(samples[index+1]?.value??0)&&(samples[index].value!==(samples[index+1]?.value??-1)||index===0))?<Circle key={samples[index].date} cx={point.x} cy={point.y} r={period===7?3.3:2.5} fill={colors.gold} stroke={colors.surfaceRaised} strokeWidth={1}/>:null)}
      </>}
    </Svg>
    <View style={s.trendAxis}><Text style={s.trendAxisText}>{dateLabel(first)}</Text><Text style={s.trendAxisText}>{dateLabel(last)}</Text></View>
    <Text style={s.trendFootnote}>{grouped?'Share of elapsed days with activity per 7-day group':'Active day = high · no activity = low'}</Text>
  </View>;
}

// Monthly activity rate, not cumulative totals. Keep a common 0–100% scale across
// both halves of a year, and preserve six readable labels per row.
function MonthlyTrend({months,awaitingRecords=false}:{months:MonthBucket[];awaitingRecords?:boolean}){
  const left=0,right=320,top=13,bottom=92;
  const points=months.map((month,i)=>plotPoint(left+(i+0.5)*(right-left)/months.length,bottom-(month.total?month.active/month.total:0)*(bottom-top)));
  const visiblePoints=points.filter((_,i)=>months[i].total>0);
  return <View style={s.monthChart}>
    <Svg width="100%" height={105} viewBox="0 0 320 105" preserveAspectRatio="none" accessibilityLabel={awaitingRecords?'Monthly records not yet loaded':months.map(m=>m.label+': '+(m.total?m.active+' active days':'no elapsed days')).join(', ')}>
      <Defs><LinearGradient id="monthlyArea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.gold} stopOpacity={0.24}/><Stop offset="1" stopColor={colors.gold} stopOpacity={0.02}/></LinearGradient></Defs>
      {[top,(top+bottom)/2,bottom].map(y=><Line key={y} x1={left} x2={right} y1={y} y2={y} stroke={colors.border} strokeWidth={0.7} strokeDasharray={y===bottom?undefined:"3 5"}/>)}
      {!awaitingRecords&&visiblePoints.length>0&&<>
        {visiblePoints.length>1&&<><Path d={areaPlot(visiblePoints,bottom)} fill="url(#monthlyArea)"/><Path d={smoothPlot(visiblePoints)} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/></>}
        {points.map((point,i)=>months[i].total>0?<Circle key={months[i].key} cx={point.x} cy={point.y} r={3.3} fill={colors.gold} stroke={colors.surfaceRaised} strokeWidth={1}/>:null)}
      </>}
    </Svg>
    <View style={s.monthlyGrid}>{months.map(month=><View key={month.key} style={s.monthBucket}><Text numberOfLines={1} style={s.monthCount}>{awaitingRecords||!month.total?'—':month.active}</Text><Text numberOfLines={1} style={s.monthLabel}>{month.label}</Text></View>)}</View>
  </View>;
}

function CalendarDay({ day, period, isToday, onDay, future=false }: {
  future?:boolean; day: { date: string; active: boolean }; period: 7 | 30 | 180 | 365; isToday: boolean; onDay: (date: string) => void;
}) {
  const date = dayDate(day.date);
  return <TouchableOpacity disabled={future} onPress={() => onDay(day.date)} accessibilityRole="button" style={[s.day,future&&{opacity:.35}]}
    accessibilityLabel={displayDay(day.date) + ': ' + (future?'future date':day.active ? 'activity recorded' : 'no record')}>
    {period === 7 && <Text style={s.dayLabel}>{date?.toLocaleDateString(undefined, {weekday: 'short'})?.slice(0, 2)}</Text>}
    <View style={[s.dayCircle, day.active && s.dayActive, isToday && s.dayToday]}><Text style={[s.dayNumber, day.active && s.dayNumberActive]}>{date?.getDate()}</Text></View>
    {period === 7 && <View style={[s.dayMarker, day.active && s.dayMarkerActive]}/>}
  </TouchableOpacity>;
}

export default function ProgressSummary({ children, unavailable=false, awaitingRecords=false, weekDates, today, summary, period, periodOffset, onNavigate, loading, error, onRetry, health, onConnections, onEvent, onDetails, onPeriod, onDay }: Props) {
  const [insightsOpen, setInsightsOpen] = useState(false);
  const active = summary.activeDays;
  const recorded = summary.recent.length;
  const watchSessions = summary.watch.sessions;
  const watchMinutes = summary.watch.minutes;
  const elapsedDays = summary.days.length;
  const share = elapsedDays ? active / elapsedDays : 0;
  const wins = awaitingRecords ? 'Your activity overview' : active === 0
    ? 'Start with one action today.'
    : share >= 0.8 ? `${active} active days. Great consistency.`
    : share >= 0.45 ? `${active} active days. Keep the momentum.`
    : `${active} active ${active === 1 ? 'day' : 'days'}. Keep going.`;
  const nextStep = awaitingRecords ? 'You can explore any date or record an activity whenever you like.' : active === 0
    ? 'Record one action today.'
    : active === elapsedDays
      ? 'Protect your momentum with time to recover.'
      : 'Try adding one more active day this ' + (period === 7 ? 'week.' : period === 30 ? 'month.' : 'period.');
  const periodName = period === 7 ? 'WEEK' : period === 30 ? 'MONTH' : period === 180 ? 'SIX MONTHS' : 'YEAR';
  const firstDate = dayDate(summary.days[0]?.date ?? '') ?? new Date();
  const lastDate = dayDate((period===7?weekDates?.[6]:undefined)??summary.days[summary.days.length-1]?.date ?? '') ?? new Date();
  const calendarDays=period===7&&weekDates?weekDates.map(date=>summary.days.find(day=>day.date===date)||{date,active:false,count:0}):summary.days;
  const monthBuckets = Array.from({length: period === 180 ? 6 : 12}, (_, i) => {
    const start = new Date(firstDate.getFullYear(), firstDate.getMonth() + i, 1, 12);
    const key = start.getFullYear() + '-' + String(start.getMonth()+1).padStart(2,'0');
    const days = summary.days.filter(day => day.date.startsWith(key));
    return { key, label: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][start.getMonth()], active: days.filter(day=>day.active).length, total: days.length };
  });
  const dataCaution = loading || unavailable || error || health.error || health.loading;
  const at = health.savedAt ? new Date(health.savedAt) : null;
  const imported = at && Number.isFinite(+at) ? at.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : null;
  const healthLabel = health.hasSnapshot ? 'Apple Health · ' + (imported || 'Connected') : 'Connect Apple Health';
  return <>
    <View style={s.summary}>
      <View style={s.periodHeader}><Text style={s.eyebrow}>ACTIVITY</Text></View>
      <View style={s.periodOptions}>{([7,30,180,365] as const).map(value => <TouchableOpacity key={value} accessibilityRole="button" accessibilityLabel={value===7?'Calendar week, Monday to Sunday':value===30?'Calendar month':value===180?'Six months':'Year'} accessibilityState={{selected:period===value}} onPress={()=>onPeriod(value)} style={[s.periodOption,period===value&&s.periodSelected]}><Text style={[s.periodText,period===value&&s.periodTextSelected]}>{value===7?'7D':value===30?'MONTH':value===180?'6 MONTH':'YEAR'}</Text></TouchableOpacity>)}</View>
      <View style={s.rangeNav}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous period" onPress={()=>onNavigate(1)} style={s.navButton}><Icon name="chevron-back" size={19} color={colors.gold}/></TouchableOpacity>
        <Text style={s.rangeText}>{period===7?firstDate.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' – '+lastDate.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):period===30?firstDate.toLocaleDateString(undefined,{month:'long',year:'numeric'}):firstDate.toLocaleDateString(undefined,{month:'short',year:'numeric'})+' – '+lastDate.toLocaleDateString(undefined,{month:'short',year:'numeric'})}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next period" disabled={periodOffset===0} onPress={()=>onNavigate(-1)} style={[s.navButton,periodOffset===0&&s.navDisabled]}><Icon name="chevron-forward" size={19} color={periodOffset===0?colors.muted:colors.gold}/></TouchableOpacity>
      </View>
      <View style={s.statusSlot}><Text numberOfLines={1} style={s.caption}>{unavailable?'Some records unavailable':awaitingRecords?'Checking saved records…':active===0?'No activity recorded yet':'Recorded activity'}</Text></View>
      <>
        <View accessible accessibilityLabel={awaitingRecords?'Checking activity records':summary.activeDays + ' of ' + summary.days.length + ' elapsed days with recorded activity'} style={s.scoreRow}><Text style={s.score}>{awaitingRecords?'—':summary.activeDays}<Text style={s.denominator}> / {summary.days.length}</Text></Text><Text style={s.scoreLabel}>active days</Text></View>
        {period >= 180 ? (
          <View style={s.monthlyPanel}>
            <Text style={s.trendTitle}>ACTIVE DAYS BY MONTH</Text>
            {Array.from({length:Math.ceil(monthBuckets.length/6)},(_,row)=><MonthlyTrend key={row} months={monthBuckets.slice(row*6,row*6+6)} awaitingRecords={awaitingRecords}/>)}
            <Text style={s.trendFootnote}>Curve: share of active days · numbers: active days</Text>
          </View>
        ) : (
          <View style={s.calendar}>
            <View style={s.calendarTop}>
              <Text style={s.calendarTitle}>{period === 7 ? 'Monday – Sunday' : firstDate.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</Text>
              <View style={s.legendCompact}><View style={s.legendDot}/><Text style={s.legendText}>Recorded</Text></View>
            </View>
            {period === 30 ? (() => {
              const first = firstDate;
              const daysInMonth = new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
              const offset = (new Date(first.getFullYear(),first.getMonth(),1).getDay()+6)%7;
              const byDate = new Map(summary.days.map(day=>[day.date,day]));
              return <>
                <View style={s.weekdays}>{['M','T','W','T','F','S','S'].map((name,index)=><Text key={index} style={s.weekday}>{name}</Text>)}</View>
                <View style={s.days}>
                  {Array.from({length:offset},(_,index)=><View key={'blank-'+index} style={s.day}/>)}
                  {Array.from({length:daysInMonth},(_,index)=>{
                    const date = new Date(first.getFullYear(),first.getMonth(),index+1,12);
                    const key = date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
                    const day = byDate.get(key);
                    return day ? <CalendarDay key={key} day={day} period={30} isToday={key===summary.days[summary.days.length-1]?.date && periodOffset===0} onDay={onDay}/> : <View key={key} style={s.day}><View style={s.dayFuture}><Text style={s.futureNumber}>{index+1}</Text></View></View>;
                  })}
                </View>
              </>;
            })() : <View style={s.days}>{calendarDays.map(day=><CalendarDay key={day.date} day={day} period={period} future={!!today&&day.date>today} isToday={today?day.date===today:day.date===summary.days[summary.days.length-1]?.date && periodOffset===0} onDay={onDay}/>)}</View>}
          </View>
        )}
        <ActivityTrend days={summary.days} period={period} awaitingRecords={awaitingRecords} weekDates={weekDates}/>
      </>
      {<TouchableOpacity accessibilityRole="button" accessibilityLabel="View progress insights" onPress={() => setInsightsOpen(true)} activeOpacity={0.84} style={s.insightCard}>
        <View style={s.flex}><Text style={s.insightWin} numberOfLines={2}>{wins}</Text><Text style={s.insightHint}>View insights</Text></View>
        <Icon name="chevron-forward" color={colors.gold} size={19}/>
      </TouchableOpacity>}
      <View style={s.importStatus}>
        <View style={s.importInfo}><Icon name="watch-outline" size={17} color={colors.gold}/><Text style={s.watchTitle} numberOfLines={2}>{awaitingRecords?'Apple Health records':health.hasSnapshot?`${summary.watch.sessions} imported workouts · ${summary.watch.minutes} min`:'Apple Health'}</Text></View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Refresh progress records" onPress={onRetry} style={s.retry}><Icon name="refresh-outline" size={15} color={colors.gold}/><Text style={s.retryText}>{error||health.error?'Retry':'Refresh'}</Text></TouchableOpacity>
      </View>
    </View>
    <View style={s.actions}>{children}</View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Explore activity calendar and daily details" onPress={onDetails} style={s.detailsLink}><View style={s.flex}><Text style={s.detailsTitle}>Explore activity</Text></View><Icon name="chevron-forward" color={colors.gold} size={19}/></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Review saved workouts and Apple Health import settings" onPress={onConnections} style={s.connection}><Icon name="watch-outline" color={colors.muted} size={20}/><Text accessibilityLiveRegion="polite" style={s.healthStatus}>{healthLabel}</Text><Icon name="chevron-forward" color={colors.muted} size={17}/></TouchableOpacity>
    <Modal visible={insightsOpen} transparent animationType="none" onRequestClose={() => setInsightsOpen(false)}>
      <View style={s.insightBackdrop}><View style={s.insightSheet}>
        <View style={s.insightSheetTop}><Text style={s.insightEyebrow}>{periodName} · IN REVIEW</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close progress details" onPress={() => setInsightsOpen(false)} style={s.closeButton}><Icon name="close" color={colors.text} size={23}/></TouchableOpacity></View>
        <ScrollView contentContainerStyle={s.insightSheetContent}>
          <Text style={s.insightTitle}>Your progress</Text>
          <Text style={s.insightWin}>{wins}</Text>
          {dataCaution && <Text style={s.insightFootnote}>Some data is still syncing.</Text>}
          <View style={s.insightMetrics}>
            <View style={s.insightMetric}><Text style={s.insightValue}>{awaitingRecords?'—':active} / {elapsedDays}</Text><Text style={s.caption}>Active days</Text></View>
            <View style={s.insightMetric}><Text style={s.insightValue}>{awaitingRecords?'—':recorded}</Text><Text style={s.caption}>Recorded activity entries</Text></View>
            {health.hasSnapshot && <><View style={s.insightMetric}><Text style={s.insightValue}>{awaitingRecords?'—':watchSessions}</Text><Text style={s.caption}>Apple Health workouts</Text></View><View style={s.insightMetric}><Text style={s.insightValue}>{awaitingRecords?'—':watchMinutes}</Text><Text style={s.caption}>Apple Health minutes</Text></View></>}
          </View>
          <Text style={s.insightSubheading}>YOUR NEXT STEP</Text><Text style={s.insightBody}>{nextStep}</Text>
          <Text style={s.insightFootnote}>Based on Treksor and Apple Health records. Active days are counted once per day; workouts from different sources may overlap.</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => setInsightsOpen(false)} style={s.insightDone}><Text style={s.insightDoneText}>Keep going</Text></TouchableOpacity>
        </ScrollView>
      </View></View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  trend: { borderRadius: 14, backgroundColor: colors.surfaceRaised, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 8, gap: 2 },
  trendHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  trendTitle: { flexShrink:1, color: colors.gold, fontSize: 14, lineHeight: 18, fontWeight: '700', letterSpacing: 0.8 },
  trendSubtitle: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  trendAxis: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 1 },
  trendAxisText: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  trendFootnote: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  monthSection: { gap: 7 },
  monthTitle: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '600', marginTop: 3 },

  statusSlot:{minHeight:20,justifyContent:'center'},
  insightCard: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 7, paddingBottom: 3, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 65 },
  insightHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  insightEyebrow: { ...type.eyebrow, color: colors.gold, fontSize: 13, lineHeight: 17, letterSpacing: 0.9 },
  insightWin: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  insightHint: { color: colors.gold, fontSize: 14, lineHeight: 18, marginTop: 2 },
  insightNext: { color: colors.secondary, fontSize: 14, lineHeight: 18 },
  insightLink: { color: colors.gold, fontSize: 14, fontWeight: '600', marginTop: 4 },
  insightBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  insightSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderColor: colors.border, borderWidth: 1, maxHeight: '85%' },
  insightSheetTop: { paddingHorizontal: 22, paddingTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  insightSheetContent: { paddingHorizontal: 22, paddingBottom: 42, paddingTop: 12, gap: 16 },
  insightTitle: { ...type.section, color: colors.text },
  insightMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  insightMetric: { width: '47%', flexGrow: 1, padding: 15, borderRadius: 13, backgroundColor: colors.surfaceRaised, gap: 4 },
  insightValue: { color: colors.gold, fontSize: 26, fontWeight: '600' },
  insightSubheading: { color: colors.gold, fontSize: 14, fontWeight: '600' },
  insightBody: { ...type.body, color: colors.text },
  insightFootnote: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  insightDone: { backgroundColor: colors.gold, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  insightDoneText: { color: colors.background, fontSize: 14, fontWeight: '700' },
  summary: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, paddingHorizontal: 15, paddingTop: 9, paddingBottom: 11, gap: 6 },
  eyebrow: { ...type.eyebrow, fontSize: 14 },
  importStatus: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, flexDirection: 'row', alignItems: 'center', columnGap: 8, minHeight:48, justifyContent: 'space-between' },
  importInfo: { flex:1,minWidth:0,flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, flexShrink: 1 },
  retryText: { color: colors.gold, fontSize: 14, lineHeight: 18, fontWeight: '700' },
  watchSummary: { flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  watchTitle: { color: colors.secondary, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  periodHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 30 },
  periodOptions: { flexDirection: 'row', gap: 7, width: '100%' },
  periodOption: { flex: 1, minWidth: 0, minHeight: 43, paddingHorizontal: 3, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  periodSelected: { borderColor: colors.gold, backgroundColor: colors.surfaceRaised },
  periodText: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 0.2 },
  periodTextSelected: { color: colors.gold },
  rangeNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rangeText: { color: colors.secondary, fontSize: 14, fontWeight: '600', textAlign: 'center', flex: 1 },
  navButton: { width: 40, height: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  navDisabled: { opacity: 0.35 },
  monthlyPanel: { backgroundColor: colors.surfaceRaised, borderRadius: 15, padding: 12, gap: 12 },
  monthChart: { gap: 0 },
  monthlyGrid: { flexDirection: 'row', alignItems: 'center', gap: 0 },
  monthBucket: { flex: 1, minWidth: 0, alignItems: 'center', gap: 1 },
  monthCount: { color: colors.gold, fontSize: 14, lineHeight:18, fontWeight: '600', fontVariant:['tabular-nums'] },
  monthLabel: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: '600', textAlign:'center', width:'100%' },
  scoreRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 7, marginTop: -4, marginBottom: -3 },
  score: { color: colors.gold, fontSize: 34, lineHeight: 38, fontWeight: '600', fontVariant: ['tabular-nums'] },
  denominator: { fontSize: 18, color: colors.muted, fontWeight: '400' }, scoreLabel: { color: colors.secondary, fontSize: 14, lineHeight: 18 },
  calendar: { backgroundColor: colors.surfaceRaised, borderRadius: 15, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 8, gap: 5 },
  calendarTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 3 },
  calendarTitle: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '600' },
  rangeLabel: { color: colors.secondary, fontSize: 13, lineHeight: 17, paddingHorizontal: 3 },
  rangeHint: { color: colors.muted, fontSize: 12, lineHeight: 16, paddingHorizontal: 3 },
  dayFuture: { width:34,height:34,justifyContent:'center',alignItems:'center',opacity:0.3 },
  futureNumber: { color:colors.muted,fontSize:14 },
  monthMap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 5 },
  mapCell: { width: '16.6667%', minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  legendCompact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold },
  legendText: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  weekdays: { flexDirection: 'row', marginBottom: -4 },
  weekday: { width: '14.2857%', textAlign: 'center', color: colors.muted, fontSize: 13, lineHeight: 17 },
  days: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  day: { width: '14.2857%', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 38 },
  dayCircle: { width: 34, height: 34, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center' },
  dayActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  dayToday: { borderColor: colors.gold, borderWidth: 2 },
  dayNumber: { color: colors.secondary, fontSize: 14, lineHeight: 18, fontWeight: '600' },
  dayNumberActive: { color: colors.background },
  dayLabel: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  dayMarker: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dayMarkerActive: { backgroundColor: colors.gold },
  caption: { color: colors.muted, fontSize: 14, lineHeight: 18, flexShrink: 1 },
  actions: { marginTop: 12, marginBottom: 2 },
  healthStatus: { color: colors.muted, fontSize: 14, lineHeight: 18, flexShrink: 1 },
  connection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 9, minHeight: 44, marginTop: 3, paddingHorizontal: 7 },
  link: { color: colors.gold, fontSize: 14, fontWeight: '600', lineHeight: 21 }, flex: { flex: 1, minWidth: 0 },
  loading: { minHeight: 130, justifyContent: 'center', alignItems: 'center', gap: 10 }, retry: { alignSelf: 'flex-start', minHeight: 38, width:96, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised }, error: { color: colors.danger, fontSize: 14, lineHeight: 21 },
  detailsLink: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 7, minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface }, detailsTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 20 }, title: { ...type.card, flexShrink: 1 }, textButton: { minHeight: 44, justifyContent: 'center' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border }, eventTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '600' },
  empty: { paddingVertical: 20, color: colors.muted, fontSize: 14, lineHeight: 22 },
});
