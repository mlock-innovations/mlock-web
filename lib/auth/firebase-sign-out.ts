/**
 * Signs out of Firebase. Firebase is loaded only now, at the moment of signing out, so pages that never
 * sign anyone in or out (the public station pages, for example) do not download it. A failure is passed
 * on to the caller: the auth controller catches it, because Firebase trouble must never keep someone
 * signed in.
 */
export async function signOutOfFirebase(): Promise<void> {
  const [{ signOut }, { auth }] = await Promise.all([import('firebase/auth'), import('@/lib/firebase')]);
  await signOut(auth);
}
