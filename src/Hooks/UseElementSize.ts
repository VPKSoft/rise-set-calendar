import * as React from "react";

/** Gets the size of an element in pixels and follows its changes. */
const useElementSize = <T extends HTMLElement>(initialWidth = 600, initialHeight = 260) => {
    const ref = React.useRef<T>(null);
    const [size, setSize] = React.useState({ width: initialWidth, height: initialHeight });

    React.useLayoutEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const update = () => {
            const rect = element.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                const width = Math.floor(rect.width);
                const height = Math.floor(rect.height);
                setSize(previous =>
                    previous.width === width && previous.height === height ? previous : { width, height }
                );
            }
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, size.width, size.height] as const;
};

export { useElementSize };
