import { useCallback, useEffect, useState } from 'react'
import { Bell, BellOff, BellRing } from 'lucide-react'
import {
  getPushKey,
  registerPush,
  sendTestPush,
  unregisterPush,
} from './store'

type Env = { supported: boolean; ios: boolean; standalone: boolean }

function detectEnv(): Env {
  const nav = navigator as Navigator & { standalone?: boolean }
  const ios =
    /iPad|iPhone|iPod/.test(nav.userAgent) ||
    (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  const supported =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  return { supported, ios, standalone }
}

let swPromise: Promise<ServiceWorkerRegistration | null> | null = null

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null)
  swPromise ??= navigator.serviceWorker
    .register('/sw.js')
    .then(() => navigator.serviceWorker.ready)
    .catch(() => {
      swPromise = null
      return null
    })
  return swPromise
}

async function serviceWorkerReady() {
  const registration = await Promise.race([
    registerServiceWorker(),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
  ])
  if (!registration)
    throw Error('The notification service did not start. Reload the page and try again.')
  return registration
}

function urlBase64ToUint8Array(value: string) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

export function usePushNotifications() {
  const [env] = useState(detectEnv)
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    'Notification' in window ? Notification.permission : 'default',
  )
  const [subscribed, setSubscribed] = useState(false)
  const [ready, setReady] = useState(!env.supported)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!env.supported) return
    let active = true
    let syncing = false
    const refresh = async () => {
      if (syncing) return
      syncing = true
      try {
        const registration = await serviceWorkerReady()
        const existing = await registration.pushManager.getSubscription()
        if (!active) return
        setPermission(Notification.permission)
        if (existing) {
          await registerPush(existing.toJSON()).catch(() => {})
          if (!active) return
          setSubscribed(true)
        } else {
          setSubscribed(false)
        }
      } catch {
        if (active) setSubscribed(false)
      } finally {
        syncing = false
        if (active) setReady(true)
      }
    }
    void refresh()
    const onVisible = () => {
      if (!document.hidden) void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [env.supported])

  const enable = useCallback(async () => {
    if (env.ios && !env.standalone) {
      setError('Add this page to your Home Screen, open it from the app icon, then enable notifications.')
      return
    }
    if (!env.supported) {
      setError('This browser does not support phone notifications.')
      return
    }
    setBusy(true)
    setError('')
    setNote('')
    try {
      // Keep this call before any other await so the browser treats it as a tap.
      const answer = await Notification.requestPermission()
      setPermission(answer)
      if (answer !== 'granted') {
        setError(
          answer === 'denied'
            ? 'Notifications are blocked. Allow them for The Roys in your phone settings, then try again.'
            : 'Notification permission was not granted.',
        )
        return
      }
      const registration = await serviceWorkerReady()
      let subscription = await registration.pushManager.getSubscription()
      if (!subscription) {
        const key = await getPushKey()
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        })
      }
      await registerPush(subscription.toJSON())
      setSubscribed(true)
      setNote('Notifications are on for this phone.')
    } catch (cause) {
      setError((cause as Error).message || 'Could not enable notifications. Try again.')
    } finally {
      setBusy(false)
    }
  }, [env])

  const disable = useCallback(async () => {
    setBusy(true)
    setError('')
    setNote('')
    try {
      const registration = await serviceWorkerReady()
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        await unregisterPush(subscription.endpoint).catch(() => {})
        await subscription.unsubscribe()
      }
      setSubscribed(false)
      setNote('Notifications are off for this phone.')
    } catch {
      setError('Could not turn off notifications. Try again.')
    } finally {
      setBusy(false)
    }
  }, [])

  const test = useCallback(async () => {
    setBusy(true)
    setError('')
    setNote('')
    try {
      const result = await sendTestPush()
      if (!result.total) {
        setError(
          'No active notification subscription was found. Turn notifications off and on, then try again.',
        )
      } else if (!result.sent) {
        setError(
          'The test could not be delivered. Check that notifications are allowed on this phone and that the deployed site uses HTTPS, then try again.',
        )
      } else {
        setNote('Test sent. It should arrive in a moment — lock your phone to check.')
      }
    } catch {
      setError('Could not send a test notification. Try again.')
    } finally {
      setBusy(false)
    }
  }, [])

  return { ...env, permission, subscribed, ready, busy, note, error, enable, disable, test }
}

export function NotificationSettings({ compact = false }: { compact?: boolean }) {
  const push = usePushNotifications()
  const blockedByInstall = push.ios && !push.standalone
  const hint = !push.ready
    ? 'Checking notification support…'
    : blockedByInstall
      ? 'On iPhone, add this page to your Home Screen first, then open the app from its icon to turn on notifications.'
      : !push.supported
        ? 'This browser does not support phone notifications. On Android use Chrome; on iPhone use Safari (iOS 16.4+) from the Home Screen.'
        : push.subscribed
          ? 'On for this device. You’ll get a notification for every log, want and cycle change.'
          : push.permission === 'denied'
            ? 'Notifications are blocked in your phone settings. Allow them for The Roys, then try again.'
            : 'Get a notification on this phone whenever a log, want or cycle date is added or changed.'
  const showActions = push.supported && !blockedByInstall && push.ready

  return (
    <div className={'notify-card' + (compact ? ' compact' : '')}>
      <div className="notify-head">
        <span className="notify-icon" aria-hidden="true">
          {push.subscribed ? <BellRing size={18} /> : <Bell size={18} />}
        </span>
        <div>
          <strong>Phone notifications</strong>
          <small>{hint}</small>
        </div>
      </div>
      {showActions && (
        <div className="notify-actions">
          {push.subscribed ? (
            <>
              <button type="button" disabled={push.busy} onClick={push.test}>
                <BellRing size={15} />
                Send test
              </button>
              <button type="button" disabled={push.busy} onClick={push.disable}>
                <BellOff size={15} />
                Turn off
              </button>
            </>
          ) : (
            <button
              type="button"
              className="primary small"
              disabled={push.busy || push.permission === 'denied'}
              onClick={push.enable}
            >
              <Bell size={15} />
              {push.busy ? 'Enabling…' : 'Enable notifications'}
            </button>
          )}
        </div>
      )}
      {(push.error || push.note) && (
        <small
          role={push.error ? 'alert' : 'status'}
          className={push.error ? 'notify-error' : 'notify-note'}
        >
          {push.error || push.note}
        </small>
      )}
    </div>
  )
}
