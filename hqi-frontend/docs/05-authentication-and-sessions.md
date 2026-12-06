# Authentication and sessions

[Documentation index](README.md) · [Modules](modules/README.md)

The signed-in path initializes Firebase compat Auth and a selected Firestore/D1 database; auth state and member record drive `ME`, `ROLE`, `MYHOTELS`, account status and subscriptions ([session](../src/core/session.ts#L130), [session types](../src/data/session.ts#L10)). Password sign-in, email/phone OTP send and verify, custom-token sign-in, reset link, reset request and first-owner creation are present ([signin](../src/core/signin.ts#L18), [messaging](../src/core/messaging.ts#L39)). Password policy requires at least eight characters, uppercase and lowercase Latin letters and a digit ([accounts](../src/core/accounts.ts#L643)); do not interpret the inline examples as credentials. Firebase or Worker availability and server-side protections were not verified.

A missing/inactive member and temporary-password state constrain available views; sign-out and account controls are in the shell/account flow. Delegation can change effective role/hotels. Guest QR and scoped token pages follow separate startup branches and do not imply an admin session ([main](../src/core/main.ts#L803)). The demo impersonates a quality identity rather than providing verified real accounts ([session](../src/core/session.ts#L109)).
