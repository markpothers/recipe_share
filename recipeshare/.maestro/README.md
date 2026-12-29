# Recipe-Share Maestro flows

Android emulator, Expo Go (`host.exp.exponent`), existing Metro on port 8081, local API.

```bash
export PATH="$HOME/.maestro/bin:$HOME/Library/Android/sdk/platform-tools:$PATH"
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3000 tcp:3000
maestro test recipeshare/.maestro
```

Comment edit is intentionally absent. iOS flows are in `ios/`. Request-shape checks for `offset` and `search_term` stay in Jest (`RecipeList.te.test.js`) because Maestro cannot see HTTP. Camera and speech stay manual.

Do not point these flows at production. Destructive deletes use disposable recipes and chefs only.

Registration needs a one-time activation in the local database before the matching login flow:

- `07-register.yaml`, then activate `maestro.chef.dec26@example.com`, then `10-new-chef-session.yaml`
- `12-register-keep-chef.yaml`, then activate `maestro.keep.dec28@example.com`, then `13-delete-profile-keep.yaml`
- `14-register-deleteall-chef.yaml`, then activate `maestro.delall.dec28@example.com`, then `15-deleteall-recipe.yaml`, then `11-delete-profile-all.yaml`
- `16-register-password-chef.yaml`, then activate `maestro.password.dec28@example.com`, then `17-password-change.yaml`

These disposable accounts are consumed by the delete flows. Re-running them needs new emails. `17-password-change.yaml` expects the password set at registration. Later password flows leave `maestro.password.dec28@example.com` on a different password.

Forgot password runs on Expo Go. `18-forgot-password-request.yaml` checks the email-sent message. The reset password is only in the local Rails development log. Pass it to the login flow; do not store it in the YAML:

```bash
maestro test recipeshare/.maestro/flows/19-forgot-password-login.yaml -e RESET_PASSWORD=...
```

`20-finalize-recipe.yaml` turns emulator airplane mode on, then off, and checks that an interrupted save offers Finalize Recipe.

Drag-and-drop runs on Expo Go. A Maestro swipe starts moving before the row long-press activates, so the gesture is a short hold-and-drag:

```bash
recipeshare/.maestro/scripts/run-drag-drop.sh
```

Invalid-token logout needs the emulator custom client `com.recipe_share.recipe_share`. Expo Go is not debuggable, so its stored token cannot be replaced. The custom client uses the same Metro on 8081. The script replaces only the disposable chef session, then a like returns to login:

```bash
recipeshare/.maestro/scripts/run-invalid-token.sh
```
