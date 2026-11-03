# Changelog

## 2.0.0

- **Breaking:** `Error.RemoteData` no longer defines its own `RemoteData` type.
  It now uses the shared type from the new `canopy/remote-data` package, which
  includes the `Reloading a` state, and exposes only `view`. `view` renders
  `Reloading` with the `loading` branch, the same rule as `RemoteData.unwrap`.

### Migration

Add `"canopy/remote-data": "1.0.0"` to your dependencies.

| Before (`Error.RemoteData`) | After |
|---|---|
| `import Error.RemoteData as RD exposing (RemoteData(..))` | `import RemoteData exposing (RemoteData(..))` + `import Error.RemoteData` |
| `RD.view cfg rd` | `Error.RemoteData.view cfg rd` |
| `map`, `mapError`, `mapBoth`, `andMap`, `andThen`, `map2`, `map3`, `toMaybe`, `toResult`, `fromResult`, `withDefault`, `succeed`, predicates | same names in `RemoteData` |
| `fail e` | `RemoteData.failure e` |
| `unwrap d onErr onOk rd` | `RemoteData.unwrap { notAsked = d, loading = d, failure = onErr, success = onOk } rd` |
| `merge a b` (pair) | `RemoteData.map2 Tuple.pair a b` (`RemoteData.merge` now means "prefer the one with data") |
| `append a b` | `RemoteData.map2 (++) a b` |
| `toLoading rd` (always `Loading`) | `RemoteData.toLoading rd` keeps data as `Reloading`; use `RemoteData.loading` for the old behaviour |

Code that matches on the constructors needs a `Reloading` branch.
