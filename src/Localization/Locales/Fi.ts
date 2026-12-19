import type { Translation } from "./En.ts";

/** The Finnish UI texts. Must have exactly the keys of the English texts. */
const fi: Translation = {
    common: {
        cancel: "Peruuta",
        close: "Sulje",
        ok: "OK",
    },
    app: {
        darkMode: "Tumma tila",
        settings: "Asetukset",
        about: "Tietoja",
    },
    settings: {
        title: "Asetukset",
        language: "Kieli",
        languageHint: "Ohjelman käyttöliittymän kieli.",
    },
    about: {
        title: "Tietoja - {{appName}}",
        version: "{{appName}} v{{version}}, Copyright © {{years}} {{holder}}",
        license: "Lisenssi",
        sourceCode: "Lähdekoodi",
        openApp: "Avaa {{appName}}",
        iconCredit: "Sovelluksen kuvake: {{author}}, lähde:",
        ok: "OK",
    },
    pwa: {
        newContent: "Uusi versio on saatavilla. Päivitä napsauttamalla Lataa uudelleen.",
        reload: "Lataa uudelleen",
    },
    home: {
        welcome: "Tervetuloa: {{appName}}",
        getStarted: "Aloita muokkaamalla tiedostoa src/Views/HomeView.tsx.",
        clicks_one: "{{count}} napsautus",
        clicks_other: "{{count}} napsautusta",
        increment: "Lisää",
        decrement: "Vähennä",
        reset: "Nollaa",
        counterReset: "Laskuri nollattiin.",
    },
};

export { fi };
