# Recipe-Share iOS Maestro flows

iPhone 16 Pro simulator, Expo Go (`host.exp.Exponent`), existing Metro on port 8081, local API. Turn off password AutoFill on the simulator first.

```bash
export PATH="$HOME/.maestro/bin:$PATH"
export SIM=0D6313F3-910F-4A8F-9598-1F45E4D83DA7
maestro test --device $SIM recipeshare/.maestro/ios/flows/01-auth.yaml
```

Run one flow at a time. Do not point these flows at production. Destructive deletes use disposable recipes and chefs only.

Registration needs a one-time activation in the local database before the matching login flow:

- `07-register.yaml`, then activate `maestro.ios.chef.dec29b@example.com`, then `10-new-chef-session.yaml`
- `12-register-keep-chef.yaml`, then activate `maestro.ios.keep.dec29b@example.com`, then `13-delete-profile-keep.yaml`
- `14-register-deleteall-chef.yaml`, then activate `maestro.ios.delall.dec29b@example.com`, then `15-deleteall-recipe.yaml`, then `11-delete-profile-all.yaml`
- `16-register-password-chef.yaml`, then activate `maestro.ios.password.dec29b@example.com`, then `17-password-change.yaml`

These disposable accounts are consumed by the delete flows. Re-running them needs new emails. `17-password-change.yaml` expects the password set at registration.

The reset password from `18-forgot-password-request.yaml` is only in the local Rails development log. Pass it to the login flow; do not store it in the YAML:

```bash
maestro test --device $SIM recipeshare/.maestro/ios/flows/19-forgot-password-login.yaml -e RESET_PASSWORD=...
```

The simulator ignores Maestro's airplane mode, so the offline cases override connectivity inside the running app through the Metro inspector:

```bash
recipeshare/.maestro/ios/scripts/run-offline.sh 08
recipeshare/.maestro/ios/scripts/run-offline.sh 20
```

Drag-and-drop and invalid-token logout also run on Expo Go:

```bash
recipeshare/.maestro/ios/scripts/run-drag-drop.sh
recipeshare/.maestro/ios/scripts/run-invalid-token.sh
```

The invalid-token script only accepts the disposable password chef, after `19-forgot-password-login.yaml`.
