import * as React from "react";

/** Gets the width of an element in pixels and follows its changes. */
const useElementWidth = <T extends HTMLElement>(initialWidth = 600) => {
    const ref = React.useRef<T>(null);
    const [width, setWidth] = React.useState(initialWidth);

    React.useLayoutEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const update = () => {
            const value = element.getBoundingClientRect().width;
            if (value > 0) {
                setWidth(Math.floor(value));
            }
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, width] as const;
};

export { useElementWidth };
