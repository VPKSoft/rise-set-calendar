import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { addDays, today } from "./Astronomy/Zoned.ts";
import { AntdThemeProvider } from "./Context/AntdThemeContext.tsx";
import { SettingsProvider, settingsStorageKeys } from "./Context/SettingsContext.tsx";
import { defaultPlace, type Place } from "./Geo/Geocoding.ts";
import { appConfig } from "./Utilities/AppConfig.ts";
import { formatLongDate } from "./Utilities/Format.ts";

const renderApp = () =>
    render(
        <AntdThemeProvider>
            <AntdApp>
                <SettingsProvider>
                    <App />
                </SettingsProvider>
            </AntdApp>
        </AntdThemeProvider>
    );

describe("App", () => {
    it("shows the application name, the location and the calendar of the current month", () => {
        renderApp();
        expect(screen.getByText(appConfig.name)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: `Change the location: ${defaultPlace.name}` })).toBeInTheDocument();
        const date = today(defaultPlace.timeZone);
        expect(screen.getByRole("gridcell", { name: formatLongDate(date, "en") })).toHaveAttribute(
            "aria-selected",
            "true"
        );
    });

    it("gives the calendar icons the class name the styles of the month grid use", () => {
        renderApp();
        const cell = screen.getByRole("gridcell", { name: formatLongDate(today(defaultPlace.timeZone), "en") });
        expect(cell.querySelector(".CalendarIcon.CalendarIcon-noon")).toBeInTheDocument();
    });

    it("selects a day and moves between months", async () => {
        renderApp();
        const date = today(defaultPlace.timeZone);
        await userEvent.click(screen.getByRole("button", { name: "Next month" }));
        const next = { year: date.month === 12 ? date.year + 1 : date.year, month: (date.month % 12) + 1, day: 15 };
        const cell = screen.getByRole("gridcell", { name: formatLongDate(next, "en") });
        await userEvent.click(cell);
        expect(cell).toHaveAttribute("aria-selected", "true");
        expect(screen.getAllByText(formatLongDate(next, "en")).length).toBeGreaterThan(0);
    });

    it("uses the stored location", () => {
        const place: Place = {
            name: "Utsjoki",
            latitude: 69.9078,
            longitude: 27.0264,
            timeZone: "Europe/Helsinki",
        };
        localStorage.setItem(settingsStorageKeys.place, JSON.stringify(place));
        renderApp();
        expect(screen.getByRole("button", { name: "Change the location: Utsjoki" })).toBeInTheDocument();
    });

    it("shows the moon calendar and the day details tabs", async () => {
        renderApp();
        await userEvent.click(screen.getByRole("tab", { name: /Moon calendar/ }));
        expect(screen.getByText(/The moon as it is seen in the sky at the location/)).toBeInTheDocument();
        await userEvent.click(screen.getByRole("tab", { name: "Day in detail" }));
        const card = screen.getByText("Daylight and twilights").closest(".ant-collapse") as HTMLElement;
        expect(within(card).getAllByRole("listitem").length).toBeGreaterThan(0);
    });

    it("collapses the twilights and steps the day on the day tab", async () => {
        renderApp();
        await userEvent.click(screen.getByRole("tab", { name: "Day in detail" }));
        const header = screen.getByRole("button", { name: /Daylight and twilights/ });
        expect(header).toHaveAttribute("aria-expanded", "true");
        await userEvent.click(header);
        expect(header).toHaveAttribute("aria-expanded", "false");
        expect(localStorage.getItem("twilightsOpen")).toBe("false");

        const date = today(defaultPlace.timeZone);
        await userEvent.click(screen.getByRole("button", { name: /^Next day \(hold/ }));
        expect(screen.getAllByText(formatLongDate(addDays(date, 1), "en")).length).toBeGreaterThan(0);

        await userEvent.click(screen.getByText("Week"));
        await userEvent.click(screen.getByRole("button", { name: /^A week back/ }));
        expect(screen.getAllByText(formatLongDate(addDays(date, -6), "en")).length).toBeGreaterThan(0);
    });

    it("remembers dark mode", async () => {
        renderApp();
        await userEvent.click(screen.getByRole("switch", { name: "Dark mode" }));
        expect(localStorage.getItem("darkMode")).toBe("true");
    });

    it("shows the copyright and the license in the About dialog", async () => {
        renderApp();
        await userEvent.click(screen.getByRole("button", { name: "About" }));
        expect(await screen.findByText(new RegExp(`Copyright © ${appConfig.copyrightYears}`))).toBeInTheDocument();
        expect(screen.getByText(/MIT License/)).toBeInTheDocument();
    });
});
