import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { SvgXml } from 'react-native-svg'
import { WAITS_CLOCK_LOGO_XML } from '../../assets/waits-clock-logo'

const STEPS = [
  { title: 'Find your next workout.', description: 'See when and where people are training. Open a workout to check the gym, time, and available spots.' },
  { title: 'Tap WAIT UP! to join.', description: 'Found a workout that fits? Join it, then use the workout’s group chat to coordinate with the crew.' },
  { title: 'Or post your own.', description: 'Pick your gym, workout, and time. Choose who can see it, then post so people can join you.' },
]

export function FirstWorkoutGuide({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState(0)
  const [joinedExample, setJoinedExample] = useState(false)
  const [showChatTip, setShowChatTip] = useState(false)
  return <SafeAreaView style={styles.screen}>
    <View style={styles.frame}>
      <View style={styles.top}><Text style={styles.topLabel}>A QUICK LOOK AT WAITS</Text><Pressable accessibilityRole="button" onPress={onFinish} style={styles.skip}><Text style={styles.skipText}>Skip tour</Text></Pressable></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.logo}><SvgXml xml={WAITS_CLOCK_LOGO_XML} width={96} height={62} /></View>
        <Text style={styles.eyebrow}>HOW IT WORKS · {step + 1} OF 3</Text>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{STEPS[step].title}</Text>
        <Text style={styles.description}>{STEPS[step].description}</Text>
        <View style={styles.example}>
          <Text style={styles.exampleLabel}>EXAMPLE · NOT A REAL WORKOUT</Text>
          {step < 2 ? <>
            <View style={styles.row}><View style={styles.avatar}><Text style={styles.avatarText}>J</Text></View><View style={styles.flex}><Text style={styles.name}>Jordan’s workout</Text><Text style={styles.muted}>Strength training</Text></View><Text style={styles.time}>6:00 PM</Text></View>
            <View style={styles.divider} />
            <Text style={styles.detail}>Your local gym</Text><Text style={styles.muted}>Today · {joinedExample ? '2' : '1'} of 4 spots filled</Text>
            {step === 0 ? <View style={styles.outline}><Text style={styles.outlineText}>Open a workout to see the details</Text></View> : <>
              <Pressable accessibilityRole="button" onPress={() => setJoinedExample(value => !value)} style={styles.exampleButton}><Text style={styles.exampleButtonText}>{joinedExample ? 'You’re in! ✓' : 'Try WAIT UP!'}</Text></Pressable>
              {joinedExample ? <><Pressable accessibilityRole="button" onPress={() => setShowChatTip(true)} style={styles.outline}><Text style={styles.outlineText}>Open Chat</Text></Pressable><Text accessibilityLiveRegion="polite" style={styles.tip}>{showChatTip ? 'This is where your workout crew can agree on a meeting spot and any session details.' : 'You joined the example. Next, open the workout chat to coordinate.'}</Text></> : <Text style={styles.tip}>Try the button. This example won’t join a real workout.</Text>}
            </>}
          </> : <>
            {[['Workout', 'Strength training'], ['Where', 'Your gym'], ['When', 'Today, 6:00 PM'], ['Who can see it', 'You choose']].map(([label, value]) => <View key={label} style={styles.formRow}><Text style={styles.muted}>{label}</Text><Text style={styles.formValue}>{value}</Text></View>)}
            <View style={styles.exampleButton}><Text style={styles.exampleButtonText}>Post Workout</Text></View>
            <Text style={styles.tip}>Posting shares the workout location with the audience you select.</Text>
          </>}
        </View>
        <Text style={styles.accessNote}>{step === 2 ? 'No workouts nearby yet? Start one yourself or invite a friend to train.' : 'Train at a gym where you already have membership or guest access.'}</Text>
      </ScrollView>
      <View style={styles.footer}>
        <View accessibilityLabel={`Tour page ${step + 1} of 3`} style={styles.dots}>{STEPS.map((_, index) => <View key={index} style={[styles.dot, step === index && styles.dotActive]} />)}</View>
        <Pressable accessibilityRole="button" onPress={() => step === 2 ? onFinish() : setStep(value => value + 1)} style={styles.primary}><Text style={styles.primaryText}>{step === 2 ? 'Explore workouts' : 'Next'}</Text></Pressable>
        {step > 0 ? <Pressable accessibilityRole="button" onPress={() => setStep(value => value - 1)} style={styles.back}><Text style={styles.skipText}>Back</Text></Pressable> : <View style={styles.back} />}
      </View>
    </View>
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' }, frame: { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, minHeight: 52 }, topLabel: { color: '#AAB2BF', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, skip: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 }, skipText: { color: '#BEC4CE', fontSize: 14 },
  content: { paddingHorizontal: 24, paddingBottom: 12 }, logo: { alignItems: 'center', marginBottom: 18 }, eyebrow: { color: '#B5FF16', textAlign: 'center', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#FFF', fontSize: 29, lineHeight: 35, fontWeight: '900', textAlign: 'center', marginTop: 12 }, description: { color: '#BFC7D2', fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 12 },
  example: { marginTop: 24, borderWidth: 1, borderColor: '#333941', borderRadius: 20, backgroundColor: '#14171B', padding: 18 }, exampleLabel: { color: '#8F99A8', fontSize: 9, fontWeight: '700', letterSpacing: 1, marginBottom: 18 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, flex: { flex: 1 }, avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#183924', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#B5FF16', fontSize: 20, fontWeight: '800' }, name: { color: '#FFF', fontSize: 14, fontWeight: '800' }, muted: { color: '#9BA6B5', fontSize: 12, lineHeight: 19 }, time: { color: '#FFF', fontSize: 13, fontWeight: '800' }, divider: { height: 1, backgroundColor: '#30363E', marginVertical: 18 }, detail: { color: '#FFF', fontSize: 16, fontWeight: '700', marginBottom: 5 },
  outline: { minHeight: 44, marginTop: 16, borderRadius: 13, borderWidth: 1, borderColor: '#424D58', alignItems: 'center', justifyContent: 'center', padding: 10 }, outlineText: { color: '#DDE3EB', fontSize: 12, fontWeight: '700', textAlign: 'center' }, exampleButton: { minHeight: 44, marginTop: 16, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#B5FF16', padding: 10 }, exampleButtonText: { color: '#070A05', fontWeight: '900', fontSize: 14 }, tip: { color: '#B7C4B7', fontSize: 12, lineHeight: 18, marginTop: 12 },
  formRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#30363E' }, formValue: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  accessNote: { marginTop: 16, color: '#8F99A8', fontSize: 12, lineHeight: 18, textAlign: 'center' }, footer: { paddingHorizontal: 24, paddingBottom: 8, paddingTop: 12 }, dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 16 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3E4651' }, dotActive: { width: 24, backgroundColor: '#B5FF16' }, primary: { minHeight: 52, backgroundColor: '#B5FF16', borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, primaryText: { color: '#080808', fontSize: 16, fontWeight: '900' }, back: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
