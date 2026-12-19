import * as React from "react";
import "./App.css";
import { faMoon, faSun } from "@fortawesome/free-regular-svg-icons";
import { faGear, faInfo } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Switch, Tooltip } from "antd";
import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { useAntdTheme, useAntdToken } from "./Context/AntdThemeContext.tsx";
import { AboutPopup } from "./Popups/AboutPopup.tsx";
import { SettingsPopup } from "./Popups/SettingsPopup.tsx";
import { PwaBadge } from "./PwaBadge.tsx";
import type { BaseProps } from "./Types/BaseTypes.ts";
import { useLocalStorage } from "./Utilities/UseLocalStorage.tsx";
import { appName } from "./Utilities/Version.ts";
import { HomeView } from "./Views/HomeView.tsx";

/** The application shell: a toolbar (dark mode, settings, about), the content view and the PWA update toast. */
let App = ({ className }: BaseProps) => {
    // Local storage
    const [setItem, , getItem] = useLocalStorage();

    // Antd theme selection design token
    const { token } = useAntdToken();

    // Pure state
    const { setTheme, updateBackground } = useAntdTheme();
    const [aboutPopupVisible, setAboutPopupVisible] = React.useState(false);
    const [settingsPopupVisible, setSettingsPopupVisible] = React.useState(false);
    const { t } = useTranslation();

    // Persistent state
    const [darkMode, setDarkMode] = React.useState<boolean>(getItem<boolean>("darkMode", false));

    React.useEffect(() => {
        setTheme?.(darkMode ? "dark" : "light");
        updateBackground?.(token);
    }, [darkMode, setTheme, updateBackground, token]);

    React.useEffect(() => {
        setItem("darkMode", darkMode);
    }, [darkMode, setItem]);

    const onLightDarkSwitchChangeEventHandler = React.useCallback((checked: boolean) => {
        setDarkMode(checked);
    }, []);

    const showAboutClick = React.useCallback(() => {
        setAboutPopupVisible(true);
    }, []);

    return (
        <div id="App" className={classNames(className, App.name)}>
            <div className="App-toolbar">
                <div className="App-title">{appName}</div>
                <div className="App-toolbar-spacer" />
                <Switch
                    className="App-toolbar-switch"
                    checkedChildren={<FontAwesomeIcon icon={faMoon} />}
                    unCheckedChildren={<FontAwesomeIcon icon={faSun} />}
                    checked={darkMode}
                    onChange={onLightDarkSwitchChangeEventHandler}
                    aria-label={t("app.darkMode")}
                />
                <Tooltip title={t("app.settings")}>
                    <Button //
                        icon={<FontAwesomeIcon icon={faGear} />}
                        onClick={() => setSettingsPopupVisible(true)}
                        className="Toolbar-button"
                        aria-label={t("app.settings")}
                    />
                </Tooltip>
                <Tooltip title={t("app.about")}>
                    <Button //
                        icon={<FontAwesomeIcon icon={faInfo} />}
                        onClick={showAboutClick}
                        className="Toolbar-button"
                        aria-label={t("app.about")}
                    />
                </Tooltip>
            </div>
            <div className="App-content">
                <HomeView />
            </div>

            <AboutPopup //
                visible={aboutPopupVisible}
                onClose={() => setAboutPopupVisible(false)}
                darkMode={darkMode}
            />

            <SettingsPopup //
                visible={settingsPopupVisible}
                onClose={() => setSettingsPopupVisible(false)}
            />

            <PwaBadge />
        </div>
    );
};

App = styled(App)`
    display: flex;
    flex-direction: column;
    height: 100vh;
    .App-toolbar {
        margin-top: 10px;
        margin-left: 10px;
        margin-right: 10px;
        display: flex;
        flex-direction: row;
        gap: 10px;
        flex-wrap: wrap;
    }
    .App-title {
        align-self: center;
        font-size: 18px;
        font-weight: bold;
    }
    .App-toolbar-spacer {
        flex: 1;
    }
    .App-toolbar-switch {
        align-self: center;
    }
    .App-content {
        flex: 1;
        min-height: 0;
        overflow: auto;
        display: flex;
        flex-direction: column;
        margin: 10px;
    }
    .Toolbar-button {
        min-width: 40px;
    }
`;

export { App };
