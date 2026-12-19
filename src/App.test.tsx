import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { AntdThemeProvider } from "./Context/AntdThemeContext.tsx";
import { appConfig } from "./Utilities/AppConfig.ts";

const renderApp = () =>
    render(
        <AntdThemeProvider>
            <AntdApp>
                <App />
            </AntdApp>
        </AntdThemeProvider>
    );

describe("App", () => {
    it("shows the application name and counts clicks", async () => {
        renderApp();
        expect(screen.getByText(`Welcome to ${appConfig.name}`)).toBeInTheDocument();
        expect(screen.getByText("0 clicks")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "Increment" }));
        expect(screen.getByText("1 click")).toBeInTheDocument();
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
