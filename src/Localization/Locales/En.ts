/**
 * The English UI texts. This is the reference language: every other language must have the same keys
 * (enforced by the {@link Translation} type). Plurals use the i18next `_one` / `_other` suffixes.
 */
const en = {
    common: {
        cancel: "Cancel",
        close: "Close",
        ok: "OK",
    },
    app: {
        darkMode: "Dark mode",
        settings: "Settings",
        about: "About",
    },
    settings: {
        title: "Settings",
        language: "Language",
        languageHint: "The language of the program.",
    },
    about: {
        title: "About - {{appName}}",
        version: "{{appName}} v{{version}}, Copyright © {{years}} {{holder}}",
        license: "License",
        sourceCode: "Source code",
        openApp: "Open {{appName}}",
        iconCredit: "App icon by {{author}} from",
        ok: "OK",
    },
    pwa: {
        newContent: "New content available, click on reload button to update.",
        reload: "Reload",
    },
    home: {
        welcome: "Welcome to {{appName}}",
        getStarted: "Edit src/Views/HomeView.tsx to get started.",
        clicks_one: "{{count}} click",
        clicks_other: "{{count}} clicks",
        increment: "Increment",
        decrement: "Decrement",
        reset: "Reset",
        counterReset: "The counter was reset.",
    },
};

/** Makes every leaf of a translation tree a plain string, so other languages can have any text. */
type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

/** The shape every language must have. */
type Translation = DeepString<typeof en>;

export type { Translation };
export { en };
