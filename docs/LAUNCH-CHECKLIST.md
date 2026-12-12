# Launch checklist (portal)

## Remove the testing sign-in bypass — REQUIRED before go-live
The portal currently supports a temporary "press Sign in with no credentials" mode for testing.

1. In Vercel → Project → Settings → Environment Variables, **delete `PORTAL_TEST_BYPASS`** (Production and Preview) and redeploy. With the variable gone, normal password sign-in is enforced again.
2. The bypass is also hard-disabled whenever `LAUNCH_APPROVED=yes`, so setting the launch gate switches it off even if step 1 is missed.
3. If the bypass created a "Test owner" (`test-owner@360captures.invalid`), delete that team member and its credential, then create the real owner at `/admin/setup` with `SETUP_CODE`.
4. Optional clean-up: delete `src/lib/test-bypass.ts` and its two uses (`login` in `src/app/admin/actions.ts`, banner in `src/app/admin/(app)/layout.tsx`, notice in `src/app/admin/login/page.tsx`); `grep -rn test-bypass src` finds them.
5. Remove the `SETUP_CODE` variable once the real owner exists.
