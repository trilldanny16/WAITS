import { useEffect, useMemo, useRef, useState } from 'react'
import { Redirect, router } from 'expo-router'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { SvgXml } from 'react-native-svg'
import { WAITS_CLOCK_LOGO_XML } from '../../assets/waits-clock-logo'
import { useAuth } from '@/providers/AuthProvider'
import { FirstWorkoutGuide } from '@/components/FirstWorkoutGuide'
import usCities from '@/data/us-cities.json'
import { completeOnboarding, emptyOnboardingDraft, loadOnboardingDraft, saveOnboardingDraft, validateOnboarding, type OnboardingDraft } from '@/features/onboarding/draft'

export default function Onboarding() {
  const { user, profile, loading, profileLoading, profileError, refreshProfile, signOut } = useAuth()
  const [draft, setDraft] = useState<OnboardingDraft>(emptyOnboardingDraft)
  const [readyFor, setReadyFor] = useState<string | null>(null)
  const [cityQuery, setCityQuery] = useState('')
  const [choosingCity, setChoosingCity] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const savingRef = useRef(false)
  const [message, setMessage] = useState<string | null>(null)
  const usernameInput = useRef<TextInput>(null)
  const cityInput = useRef<TextInput>(null)
  const cityMatches = useMemo(() => cityQuery.trim().length < 2 ? [] : usCities
    .filter(city => city.toLowerCase().includes(cityQuery.trim().toLowerCase())).slice(0, 20), [cityQuery])

  useEffect(() => {
    let active = true
    if (!user || profileLoading || profileError || readyFor === user.id) return
    const initial = { displayName: profile?.display_name || '', username: profile?.username || '', hometown: profile?.city || '' }
    void loadOnboardingDraft(user.id).then(saved => {
      if (!active) return
      setChoosingCity(false)
      setMessage(null)
      setDraft({ displayName: saved.displayName || initial.displayName,
        username: saved.username || initial.username, hometown: saved.hometown || initial.hometown })
      setReadyFor(user.id)
    }).catch(() => { if (active) { setDraft(initial); setReadyFor(user.id) } })
    return () => { active = false }
  }, [user?.id, profile?.id, profileLoading, profileError, readyFor])

  const update = (key: keyof OnboardingDraft, value: string) => {
    setDraft(current => ({ ...current, [key]: value }))
    setMessage(null)
  }
  const finish = async () => {
    if (!user || savingRef.current) return
    const error = validateOnboarding(draft)
    if (error) { setMessage(error); return }
    savingRef.current = true
    setSaving(true)
    setMessage(null)
    try {
      await saveOnboardingDraft(user.id, draft).catch(() => undefined)
      await completeOnboarding(user.id, draft)
      setShowGuide(true)
      await refreshProfile().catch(() => undefined)
    } catch (error) {
      setMessage(error && typeof error === 'object' && 'code' in error && error.code === '23505'
        ? 'That username is taken. Try another one.'
        : 'We couldn’t save your profile. Check your connection and try again.')
    } finally { savingRef.current = false; setSaving(false) }
  }

  if (!loading && !user) return <Redirect href="/(auth)/sign-in" />
  if (showGuide && user) return <FirstWorkoutGuide onFinish={() => router.replace('/')} />
  if (!loading && !profileLoading && profile?.onboarding_completed) return <Redirect href="/" />
  if (profileError) return <SafeAreaView style={styles.screen}><View style={styles.center}>
    <Text style={styles.title}>Let’s try that again</Text><Text style={styles.subtitle}>Your profile couldn’t load. Check your connection.</Text>
    <Pressable accessibilityRole="button" onPress={() => void refreshProfile().catch(() => undefined)} style={styles.primary}><Text style={styles.primaryText}>Try again</Text></Pressable>
  </View></SafeAreaView>
  if (loading || profileLoading || readyFor !== user?.id) return <SafeAreaView style={styles.screen}><View style={styles.center}><ActivityIndicator color="#B5FF16" /></View></SafeAreaView>

  return <SafeAreaView style={styles.screen}>
    <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}><SvgXml xml={WAITS_CLOCK_LOGO_XML} width={112} height={72} /></View>
        <Text style={styles.step}>STEP 2 OF 2</Text>
        <Text accessibilityRole="header" style={styles.title}>Make it yours</Text>
        <Text style={styles.subtitle}>Just three details, then you’re in.</Text>
        <View style={styles.form}>
          <Text style={styles.label}>Name</Text>
          <TextInput accessibilityLabel="Name" value={draft.displayName} onChangeText={v => update('displayName', v)} editable={!saving} placeholder="What should people call you?" placeholderTextColor="#9CA3AF" autoCapitalize="words" autoComplete="nickname" maxLength={80} returnKeyType="next" onSubmitEditing={() => usernameInput.current?.focus()} style={styles.input} />
          <Text style={styles.label}>Username</Text>
          <TextInput ref={usernameInput} accessibilityLabel="Username" value={draft.username} onChangeText={v => update('username', v.toLowerCase().replace(/[^a-z0-9_]/g, ''))} editable={!saving} placeholder="e.g. jordantrains" placeholderTextColor="#9CA3AF" autoCapitalize="none" autoCorrect={false} maxLength={30} returnKeyType="next" onSubmitEditing={() => cityInput.current?.focus()} style={styles.input} />
          <Text style={styles.hint}>3–30 letters, numbers, or underscores.</Text>
          <Text style={styles.label}>City and state</Text>
          <TextInput ref={cityInput} accessibilityLabel="City and state" value={choosingCity ? cityQuery : draft.hometown} editable={!saving} onFocus={() => { setCityQuery(draft.hometown); setChoosingCity(true) }} onChangeText={v => { setCityQuery(v); update('hometown', '') }} placeholder="Start typing your city" placeholderTextColor="#9CA3AF" autoCapitalize="words" maxLength={100} style={styles.input} />
          {choosingCity ? <ScrollView style={styles.cityList} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {cityQuery.trim().length < 2 ? <Text style={styles.hint}>Type at least two letters to find your city.</Text> : cityMatches.length ? cityMatches.map(city => <Pressable key={city} disabled={saving} accessibilityRole="button" onPress={() => { update('hometown', city); setChoosingCity(false) }} style={styles.cityOption}><Text style={styles.cityText}>{city}</Text></Pressable>) : <Text style={styles.hint}>No matching city. Try another spelling.</Text>}
          </ScrollView> : null}
          <Text style={styles.hint}>Used to help you find nearby workouts. City data: Countries States Cities Database · ODbL 1.0.</Text>
        </View>
        <View style={styles.optionalNote}><Text style={styles.noteTitle}>You’re ready to get started.</Text><Text style={styles.noteBody}>You can add a bio and update your schedule anytime from your profile.</Text></View>
        {message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving, busy: saving }} disabled={saving} onPress={() => void finish()} style={[styles.primary, saving && styles.disabled]}>{saving ? <ActivityIndicator color="#080808" /> : <Text style={styles.primaryText}>Start using WAITS</Text>}</Pressable>
        <Pressable disabled={saving} accessibilityRole="button" onPress={() => void signOut().catch(() => setMessage('Couldn’t sign out. Try again.'))} style={styles.switchAccount}><Text style={styles.switchText}>Use a different account</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' }, frame: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  content: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center', padding: 24, paddingBottom: 32 },
  brand: { alignItems: 'center', marginBottom: 16 },
  step: { color: '#B5FF16', fontSize: 12, fontWeight: '800', letterSpacing: 1, textAlign: 'center' },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', textAlign: 'center', marginTop: 10 },
  subtitle: { color: '#BEC4CE', fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 8 },
  form: { marginTop: 24 }, label: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginBottom: 8, marginTop: 16 },
  input: { minHeight: 54, borderRadius: 16, borderWidth: 1, borderColor: '#3C414A', backgroundColor: '#1C1E22', padding: 15, color: '#FFFFFF', fontSize: 16 },
  hint: { color: '#AAB2BF', fontSize: 12, lineHeight: 18, marginTop: 8 },
  cityList: { maxHeight: 200, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#1C1E22', marginTop: 8 },
  cityOption: { minHeight: 44, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#3C414A' }, cityText: { color: '#FFFFFF', fontSize: 15, paddingVertical: 12 },
  optionalNote: { backgroundColor: '#111B12', padding: 16, borderRadius: 14, marginTop: 24 },
  noteTitle: { color: '#B5FF16', fontSize: 15, fontWeight: '800' }, noteBody: { color: '#CAD1CC', fontSize: 14, lineHeight: 21, marginTop: 5 },
  primary: { minHeight: 54, borderRadius: 16, backgroundColor: '#B5FF16', alignItems: 'center', justifyContent: 'center', marginTop: 24, padding: 14 }, primaryText: { color: '#080808', fontSize: 17, fontWeight: '800' },
  disabled: { opacity: 0.6 }, message: { marginTop: 16, padding: 12, backgroundColor: '#321A1A', borderRadius: 12, color: '#FFCCCC', fontSize: 14, lineHeight: 21 },
  switchAccount: { minHeight: 48, justifyContent: 'center', alignItems: 'center', marginTop: 8 }, switchText: { color: '#B9C0CC', fontSize: 14 },
})
