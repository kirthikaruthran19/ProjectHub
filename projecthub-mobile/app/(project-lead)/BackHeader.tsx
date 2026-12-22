import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PL } from '../../components/project-lead/ProjectLeadUI';

type Props = { title: string; subtitle?: string; eyebrow?: string; right?: React.ReactNode };

export default function BackHeader({ title, subtitle, eyebrow, right }: Props) {
  const router = useRouter();
  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
        <Ionicons name="arrow-back" size={21} color={PL.navy} />
      </Pressable>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 17, minHeight: 54 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border, alignItems: 'center', justifyContent: 'center', shadowColor: '#173A76', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  copy: { flex: 1 },
  eyebrow: { color: PL.blue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginBottom: 2 },
  title: { color: PL.navy, fontSize: 17, fontWeight: '900' },
  subtitle: { color: PL.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  right: { alignItems: 'center', justifyContent: 'center' },
});
