import DateTimePicker from '@expo/ui/community/datetime-picker';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toDate = (time: string) => { const [h, m] = time.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d; };

async function schedule(time: string, title: string, body: string) {
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alarm', {
      name: 'Alarm', importance: Notifications.AndroidImportance.MAX, sound: 'default',
      vibrationPattern: [0, 400, 200, 400], bypassDnd: true, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }
  const [hour, minute] = time.split(':').map(Number);
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default', data: { kind: 'alarm' }, priority: Notifications.AndroidNotificationPriority.MAX },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'alarm' },
  });
}

export default function Alarm() {
  const { s, lang, t, set } = useStore();
  const a = s.alarm;
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState(() => toDate(a.time)); // iPhone wheel position, saved with Done
  const [err, setErr] = useState('');

  const apply = async (on: boolean, tm = a.time) => {
    setErr('');
    if (a.notifId) await Notifications.cancelScheduledNotificationAsync(a.notifId).catch(() => {});
    let notifId: string | undefined;
    if (on) {
      const id = await schedule(tm, `${t.ringT} 闹钟 ${tm}`, t.ringS(a.need));
      if (!id) { setErr(t.alPerm); on = false; } else notifId = id;
    }
    set((x) => ({ ...x, alarm: { ...x.alarm, time: tm, on, notifId } }));
  };
  const commitTime = (d: Date) => {
    setPicking(false);
    apply(a.on, `${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.pad}>
      <Text style={S.h2}>{t.alT}</Text>
      <Text style={S.sub}>{t.alS}</Text>
      <View style={S.panel}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.alTime} ${a.time}. ${t.alTap}`} onPress={() => { setDraft(toDate(a.time)); setPicking(!picking); }}
          style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={{ fontSize: 72, fontWeight: '800', color: a.on ? C.ink : C.mute }}>{a.time}</Text>
          <Text style={{ color: C.red, fontWeight: '700', fontSize: 15 }}>{t.alTap}</Text>
        </Pressable>
        {picking && Platform.OS === 'android' && (
          <DateTimePicker mode="time" is24Hour value={toDate(a.time)} accentColor={C.red} themeVariant="light"
            positiveButton={{ label: t.alDone }} negativeButton={{ label: t.alCancel }}
            onValueChange={(_, d) => commitTime(d)} onDismiss={() => setPicking(false)} />
        )}
        {picking && Platform.OS === 'ios' && (<>
          <DateTimePicker mode="time" display="spinner" value={draft} themeVariant="light" locale={lang === 'es' ? 'es_ES' : lang === 'zh' ? 'zh_CN' : 'en_GB'}
            onValueChange={(_, d) => setDraft(d)} />
          <Pressable style={S.btn} onPress={() => commitTime(draft)}><Text style={S.btnT}>{t.alDone}</Text></Pressable>
        </>)}
        <View style={{ height: 2, backgroundColor: C.line, marginVertical: 12 }} />
        <Row label={a.on ? t.alSet(a.time) : t.alOff}><Switch value={a.on} onValueChange={(v) => apply(v)} trackColor={{ true: C.jade }} /></Row>
        <Row label={t.alNeed}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[3, 5, 7].map((n) => (
              <Pressable key={n} onPress={() => set((x) => ({ ...x, alarm: { ...x.alarm, need: n } }))}
                style={{ minWidth: 44, minHeight: 44, borderRadius: 12, borderWidth: 2, borderColor: a.need === n ? C.red : C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: a.need === n ? C.soft : C.card }}>
                <Text style={{ fontWeight: '800', color: a.need === n ? C.red : C.ink }}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </Row>
      </View>
      {!!err && <View style={S.note}><Text style={[S.noteT, { color: C.bad }]}>{err}</Text></View>}
      <Pressable style={[S.btn, S.ghost]} onPress={() => router.push('/ring?test=1')}><Text style={S.ghostT}>{t.alTest}</Text></Pressable>
      <View style={S.note}><Text style={S.noteT}>{t.alNote}</Text></View>
    </ScrollView>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, gap: 12 }}>
      <Text style={{ fontSize: 16, color: C.ink, flexShrink: 1 }}>{label}</Text>{children}
    </View>
  );
}
