import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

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
  const { s, t, set } = useStore();
  const a = s.alarm;
  const [time, setTime] = useState(a.time);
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
  const commitTime = () => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
    if (!m || +m[1] > 23 || +m[2] > 59) { setTime(a.time); return; }
    const tm = `${m[1].padStart(2, '0')}:${m[2]}`;
    setTime(tm);
    apply(a.on, tm);
  };

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.pad}>
      <Text style={S.h2}>{t.alT}</Text>
      <Text style={S.sub}>{t.alS}</Text>
      <View style={S.panel}>
        <Text style={{ fontSize: 64, fontWeight: '800', textAlign: 'center', color: C.ink }}>{a.time}</Text>
        <Text style={[S.sub, { textAlign: 'center', marginBottom: 0 }]}>{a.on ? t.alSet(a.time) : t.alOff}</Text>
      </View>
      <View style={S.panel}>
        <Row label={t.alTime}>
          <TextInput value={time} onChangeText={setTime} onEndEditing={commitTime} keyboardType="numbers-and-punctuation" maxLength={5}
            style={{ fontSize: 18, borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, minHeight: 44, minWidth: 90, textAlign: 'center' }} />
        </Row>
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
        <Row label={t.alOn}><Switch value={a.on} onValueChange={(v) => apply(v)} trackColor={{ true: C.jade }} /></Row>
      </View>
      {!!err && <View style={S.note}><Text style={[S.noteT, { color: C.bad }]}>{err}</Text></View>}
      <Pressable style={[S.btn, S.ghost]} onPress={() => router.push('/ring')}><Text style={S.ghostT}>{t.alTest}</Text></Pressable>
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
