# canopy/error-boundary

Error boundaries, RemoteData, and structured error handling for Canopy applications.

## Overview

Canopy's type system prevents many classes of errors at compile time, but runtime errors still occur: FFI exceptions, JSON decode failures, network timeouts, and more. This package provides tools to handle those errors gracefully instead of crashing the entire application.

## Modules

### Error

Core structured error types. Every error carries a classification (`ErrorKind`), a human-readable message, and contextual debugging information (component, operation, stack trace, metadata).

```canopy
import Error exposing (AppError, ErrorKind(..))

-- Create a simple error
err = Error.simple NetworkError "Connection timed out"

-- Create an error with full context
err = Error.withContext
    { kind = FfiError
    , message = "TypeError in FFI call"
    , component = "UserProfile"
    , operation = "renderAvatar"
    }

-- Add metadata for debugging
err
    |> Error.addMetadata "userId" "abc123"
    |> Error.addStackTrace stackTraceString
    |> Error.markRecoverable False

-- Display
Error.toUserMessage err      -- "Network Error: Connection timed out"
Error.toDetailedString err   -- "[Network Error] Connection timed out | component=..."
```

### Error.RemoteData

`RemoteData` encodes the four states of an async operation directly in the type system, preventing impossible states like "loading with an error" or "success without data".

```canopy
import Error.RemoteData as RD exposing (RemoteData(..))

type alias Model =
    { users : RemoteData String (List User) }

-- In your view
RD.view
    { notAsked = button [ onClick LoadUsers ] [ text "Load" ]
    , loading = div [] [ text "Loading..." ]
    , failure = \err -> div [] [ text err ]
    , success = \users -> viewUserList users
    }
    model.users

-- Combining multiple async values
RD.map2 Tuple.pair model.users model.posts

-- Chaining
model.users
    |> RD.andThen (\users -> fetchDetails users)
```

### Error.Boundary

Error boundary state management for wrapping view functions. When an error is caught, a fallback UI is rendered instead of crashing.

```canopy
import Error.Boundary as Boundary

type alias Model =
    { boundary : Boundary.State
    , ...
    }

init =
    { boundary = Boundary.init, ... }

-- Wrap a view in an error boundary
view model =
    Boundary.simpleBoundary
        { id = "main-content"
        , view = viewContent
        , onError = GotError
        }
        model.boundary
        model
```

### Error.Recovery

Composable recovery strategies with exponential backoff for retry logic.

```canopy
import Error.Recovery as Recovery

-- Default: 3 attempts, 1s initial delay, 2x backoff, 10s max
config = Recovery.defaultRetryConfig

-- Check if retry is warranted
Recovery.shouldRetry config currentAttempt

-- Calculate next delay with exponential backoff
delay = Recovery.nextDelay config attemptNumber
```

### Error.Report

Encode errors as JSON for transmission to external error reporting services (Sentry, Honeybadger, etc.) with a simple queueing mechanism for batching.

```canopy
import Error.Report as Report

-- Queue errors for batch sending
reportState
    |> Report.queue error1
    |> Report.queue error2

-- Flush and send
( errors, newState ) = Report.flush reportState

-- Encode for JSON transmission
jsonValue = Report.encode appError
```

## Installation

```
canopy install canopy/error-boundary
```

## Dependencies

- `canopy/core` - Basics, Dict, Maybe, Result
- `canopy/html` - View rendering for fallback UI
- `canopy/json` - JSON encoding for error reports
- `canopy/virtual-dom` - Virtual DOM integration
