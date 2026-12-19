import * as React from "react";

/** The wait before a held button starts to repeat, in milliseconds. */
const repeatDelay = 400;
/** The interval of the repeat while the button is held, in milliseconds. */
const repeatInterval = 120;

/**
 * Runs an action when a button is pressed and repeats it while the button is held down. Returns the event handlers
 * for the button; a keyboard press (Enter or Space) runs the action once.
 */
const useRepeatPress = (action: () => void) => {
    const actionRef = React.useRef(action);
    const timer = React.useRef<number | undefined>(undefined);

    React.useEffect(() => {
        actionRef.current = action;
    }, [action]);

    const stop = React.useCallback(() => {
        window.clearTimeout(timer.current);
        window.clearInterval(timer.current);
        timer.current = undefined;
    }, []);

    React.useEffect(() => stop, [stop]);

    const onPointerDown = React.useCallback(
        (event: React.PointerEvent) => {
            if (event.button !== 0) {
                return;
            }
            stop();
            actionRef.current();
            timer.current = window.setTimeout(() => {
                timer.current = window.setInterval(() => actionRef.current(), repeatInterval);
            }, repeatDelay);
        },
        [stop]
    );

    // A pointer press is handled on pointer down; a click without a pointer (detail 0) comes from the keyboard.
    const onClick = React.useCallback((event: React.MouseEvent) => {
        if (event.detail === 0) {
            actionRef.current();
        }
    }, []);

    return { onPointerDown, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onClick };
};

export { useRepeatPress };
