import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '@/lib/supabase'

export type OnboardingDraft = { displayName: string; username: string; hometown: string }
export const emptyOnboardingDraft: OnboardingDraft = { displayName: '', username: '', hometown: '' }
const draftKey = (userId: string) => `waits:onboarding:profile:v2:${userId}`

export function validateOnboarding(draft: OnboardingDraft) {
  if (!draft.displayName.trim()) return 'Enter the name you want people to see.'
  if (!/^[a-z0-9_]{3,30}$/.test(draft.username.trim().toLowerCase())) {
    return 'Choose a username with 3–30 letters, numbers, or underscores.'
  }
  if (!draft.hometown.trim()) return 'Select your city and state from the list.'
  return null
}

export async function loadOnboardingDraft(userId: string): Promise<OnboardingDraft> {
  const raw = await AsyncStorage.getItem(draftKey(userId))
  if (!raw) return { ...emptyOnboardingDraft }
  try {
    const saved = JSON.parse(raw)
    return Object.fromEntries(Object.keys(emptyOnboardingDraft).map(key => [key,
      typeof saved?.[key] === 'string' ? saved[key] : '',
    ])) as OnboardingDraft
  } catch { return { ...emptyOnboardingDraft } }
}

export const saveOnboardingDraft = (userId: string, draft: OnboardingDraft) =>
  AsyncStorage.setItem(draftKey(userId), JSON.stringify(draft))

export async function completeOnboarding(userId: string, draft: OnboardingDraft) {
  const validationError = validateOnboarding(draft)
  if (validationError) throw new Error(validationError)
  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('onboarding_completed').eq('id', userId).maybeSingle()
  if (profileError) throw profileError
  // Returning members keep their existing profile, bio, schedule, and preferences.
  if (profile?.onboarding_completed) return
  const fields = {
    display_name: draft.displayName.trim(), username: draft.username.trim().toLowerCase(),
    city: draft.hometown.trim(), onboarding_completed: true, updated_at: new Date().toISOString(),
  }
  // Omit optional fields, including the server's empty schedule default.
  const request = profile
    ? supabase.from('profiles').update(fields).eq('id', userId).eq('onboarding_completed', false)
    : supabase.from('profiles').insert({ id: userId, ...fields })
  const { data, error } = await request.select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Your profile could not be saved. Please try again.')
  await AsyncStorage.removeItem(draftKey(userId)).catch(() => undefined)
}
