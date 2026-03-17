// Canopy Error.Boundary FFI — Try/catch wrapper for view rendering
//
// Imported in Error/Boundary.can via:
//   foreign import javascript "external/boundary.js" as BoundaryFFI


// ============================================================================
// TRY VIEW
// ============================================================================

/**
 * Attempt to call a view function on a model, catching any JavaScript
 * exceptions that occur during rendering. Returns a Result-style value:
 *
 *   Ok (Html msg)        — view rendered successfully
 *   Err { message, stack, component } — view threw an exception
 *
 * This enables Error.Boundary to catch rendering errors at the FFI layer
 * and display fallback UI instead of crashing the application.
 *
 * @canopy-type (model -> Html msg) -> String -> model -> Result { message : String, stack : String, component : String } (Html msg)
 * @name tryView
 */
var tryView = F3(function(viewFn, boundaryId, model) {
    try {
        var result = viewFn(model);
        return { $: 'Ok', a: result };
    } catch (e) {
        var message = (e && e.message) ? e.message : String(e);
        var stack = (e && e.stack) ? e.stack : '';
        return {
            $: 'Err',
            a: {
                message: message,
                stack: stack,
                component: boundaryId
            }
        };
    }
});
