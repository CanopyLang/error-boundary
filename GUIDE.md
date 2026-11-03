# Error Boundary Integration Guide

## Overview

`canopy/error-boundary` provides structured error handling for Canopy applications. Error boundaries catch rendering errors at the JavaScript level and display fallback UI instead of crashing your application.

## Basic Setup

### 1. Add Error Boundary State to Your Model

```canopy
import Error.Boundary as Boundary

type alias Model =
    { content : String
    , boundaryState : Boundary.State
    }

init : Model
init =
    { content = ""
    , boundaryState = Boundary.init
    }
```

### 2. Handle Boundary Messages

```canopy
import Error exposing (AppError)

type Msg
    = ContentChanged String
    | GotBoundaryMsg Boundary.BoundaryMsg
    | GotError AppError

update : Msg -> Model -> Model
update msg model =
    case msg of
        GotBoundaryMsg boundaryMsg ->
            { model | boundaryState = Boundary.update boundaryMsg model.boundaryState }

        GotError error ->
            -- Log, report, or handle the error
            { model | boundaryState = Boundary.update (Boundary.CatchError error) model.boundaryState }

        ContentChanged content ->
            { model | content = content }
```

### 3. Wrap Your View

```canopy
view : Model -> Html Msg
view model =
    Boundary.boundary
        { id = "main-content"
        , view = viewContent
        , fallback = Boundary.defaultFallback
        , onError = GotError
        , maxRetries = 3
        }
        model.boundaryState
        model

viewContent : Model -> Html Msg
viewContent model =
    Html.div [] [ Html.text model.content ]
```

## Error Reporting Integration

### Connecting to Sentry

```canopy
import Error.Report as Report
import Http
import Json.Encode as Encode

type alias Model =
    { errorReport : Report.ReportState
    , ...
    }

-- Queue errors as they occur
handleError : AppError -> Model -> ( Model, Cmd Msg )
handleError error model =
    let
        enriched =
            error
                |> Error.addComponent "UserProfile"
                |> Error.addMetadata "userId" model.userId
                |> Error.addMetadata "route" model.currentRoute
    in
    ( { model | errorReport = Report.queue enriched model.errorReport }
    , Cmd.none
    )

-- Flush queued errors to your reporting service
flushErrors : Model -> ( Model, Cmd Msg )
flushErrors model =
    let
        ( pending, newState ) =
            Report.flush model.errorReport

        body =
            Encode.list Report.encode pending
    in
    ( { model | errorReport = newState }
    , Http.post
        { url = "https://your-sentry-dsn.ingest.sentry.io/api/..."
        , body = Http.jsonBody body
        , expect = Http.expectWhatever ErrorReportSent
        }
    )
```

### Connecting to DataDog

```canopy
flushToDataDog : List AppError -> Cmd Msg
flushToDataDog errors =
    let
        encodeForDD error =
            Encode.object
                [ ( "message", Encode.string (Error.getMessage error) )
                , ( "level", Encode.string "error" )
                , ( "source", Encode.string "canopy" )
                , ( "service", Encode.string "my-app" )
                , ( "error", Report.encode error )
                ]

        body =
            Encode.list encodeForDD errors
    in
    Http.post
        { url = "https://http-intake.logs.datadoghq.com/api/v2/logs"
        , body = Http.jsonBody body
        , expect = Http.expectWhatever ErrorReportSent
        }
```

## Recommended Boundary Placement

### App Root Boundary (Catch-All)

Place one boundary at the application root to prevent complete crashes:

```canopy
view : Model -> Html Msg
view model =
    Boundary.simpleBoundary
        { id = "app-root"
        , view = viewApp
        , onError = GotError
        }
        model.rootBoundary
        model
```

### Per-Page Boundaries

Wrap each page/route view so errors in one page don't affect navigation:

```canopy
viewPage : Model -> Html Msg
viewPage model =
    case model.route of
        Home ->
            Boundary.boundary
                { id = "home-page"
                , view = viewHome
                , fallback = Boundary.defaultFallback
                , onError = GotError
                , maxRetries = 2
                }
                model.homeBoundary
                model

        Profile ->
            Boundary.boundary
                { id = "profile-page"
                , view = viewProfile
                , fallback = Boundary.defaultFallback
                , onError = GotError
                , maxRetries = 2
                }
                model.profileBoundary
                model
```

### Component-Level Boundaries

For isolated widgets that may fail independently (e.g., a chart, a third-party integration):

```canopy
viewDashboard : Model -> Html Msg
viewDashboard model =
    Html.div []
        [ Html.h1 [] [ Html.text "Dashboard" ]
        , Boundary.simpleBoundary
            { id = "chart-widget"
            , view = viewChart
            , onError = GotError
            }
            model.chartBoundary
            model
        , Boundary.simpleBoundary
            { id = "activity-feed"
            , view = viewActivityFeed
            , onError = GotError
            }
            model.feedBoundary
            model
        ]
```

## Capturing Structured Context

Enrich errors with context at the point where they're caught:

```canopy
handleError : AppError -> Model -> Model
handleError error model =
    let
        enriched =
            error
                |> Error.addComponent "UserProfile"
                |> Error.addOperation "renderAvatar"
                |> Error.addMetadata "userId" (Maybe.withDefault "anonymous" model.userId)
                |> Error.addMetadata "route" (routeToString model.route)
                |> Error.addMetadata "buildVersion" model.config.version
    in
    { model
        | errorReport = Report.queue enriched model.errorReport
        , boundaryState = Boundary.update (Boundary.CatchError enriched) model.boundaryState
    }
```

## Recovery Strategies

Use `Error.Recovery` to implement automatic retry with exponential backoff:

```canopy
import Error.Recovery as Recovery

handleErrorWithRecovery : AppError -> Model -> ( Model, Cmd Msg )
handleErrorWithRecovery error model =
    let
        strategy =
            if Error.isRecoverable error then
                Recovery.Retry Recovery.defaultRetryConfig

            else
                Recovery.Escalate
    in
    case strategy of
        Recovery.Retry config ->
            if Recovery.shouldRetry config model.retryCount then
                let
                    delay =
                        Recovery.nextDelay config model.retryCount
                in
                ( { model | retryCount = model.retryCount + 1 }
                , Process.sleep (toFloat delay)
                    |> Task.perform (\_ -> RetryRequested)
                )

            else
                ( { model | retryCount = 0 }
                , reportError error
                )

        Recovery.Escalate ->
            ( model, reportError error )

        _ ->
            ( model, Cmd.none )
```

## RemoteData Pattern

Model the async data lifecycle with `RemoteData` from `canopy/remote-data`, and render it with `Error.RemoteData.view`:

```canopy
import Error.RemoteData
import RemoteData exposing (RemoteData(..))

type alias Model =
    { users : RemoteData Http.Error (List User)
    }

viewUsers : Model -> Html Msg
viewUsers model =
    Error.RemoteData.view
        { notAsked = Html.text "Click to load users"
        , loading = Html.text "Loading..."
        , failure = \err -> Html.text ("Error: " ++ httpErrorToString err)
        , success = \users -> Html.ul [] (List.map viewUser users)
        }
        model.users
```
