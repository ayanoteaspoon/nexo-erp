import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Auth } from '@/components/ui/auth-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

export function AuthModalDemo({ notify }: CatalogItemContext) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Polished Sign in / Register modal with Google, GitHub & Facebook SSO, password visibility toggle, live strength meter, and built-in alphanumeric 2FA verification step.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Auth.Dialog
          defaultMode="login"
          trigger={
            <Button variant="filled">
              <Icon name="login" size={16} />
              Sign in modal
            </Button>
          }
          onSuccess={({ provider, email, twoFactorCode }) =>
            notify({
              title:
                provider === 'email'
                  ? `Signed in as ${email}${twoFactorCode ? ` (2FA: ${twoFactorCode})` : ''}`
                  : `Signed in with ${provider.charAt(0).toUpperCase() + provider.slice(1)}`,
              variant: 'success',
            })
          }
        />

        <Auth.Dialog
          defaultMode="register"
          trigger={
            <Button variant="surface">
              <Icon name="person_add" size={16} />
              Register modal
            </Button>
          }
          onSuccess={({ provider, name, email }) =>
            notify({
              title:
                provider === 'email'
                  ? `Account created for ${name ?? email}`
                  : `Registered with ${provider.charAt(0).toUpperCase() + provider.slice(1)}`,
              variant: 'success',
            })
          }
        />
      </div>
    </div>
  )
}
