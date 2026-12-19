import { Button, Modal } from "antd";
import classNames from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import licenseText from "../../LICENSE?raw";
import GithubLogo from "../Images/Octicons-mark-github.svg";
import GithubLogoWhite from "../Images/Octicons-mark-github-white.svg";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { appConfig } from "../Utilities/AppConfig.ts";
import { appName, appVersion } from "../Utilities/Version.ts";

/**
 * The props for the {@link AboutPopup} component.
 */
type AboutPopupProps = {
    /** A value indicating whether dark mode is enabled. */
    darkMode: boolean;
    /** A value indicating whether this popup is visible. */
    visible: boolean;
    /** Occurs when the popup has been closed. */
    onClose: () => void;
} & BaseProps;

const appIconUrl = `${import.meta.env.BASE_URL}pwa-192x192.png`;

/** The About dialog: the version, the copyright, the license (from the LICENSE file) and links. */
let AboutPopup = ({
    className, //
    visible,
    darkMode,
    onClose,
}: AboutPopupProps) => {
    const { t } = useTranslation();

    const openRepositoryUrl = React.useCallback(() => {
        void open(appConfig.repositoryUrl);
    }, []);

    const openAppUrl = React.useCallback(() => {
        void open(appConfig.appUrl);
    }, []);

    return (
        <Modal //
            title={t("about.title", { appName })}
            onOk={onClose}
            open={visible}
            width={700}
            onCancel={onClose}
            centered
            footer={null}
            styles={{ body: { display: "flex", flexDirection: "column" } }}
        >
            <div className={classNames(AboutPopup.name, className)}>
                <div className="Popup-versionText">
                    {t("about.version", {
                        appName,
                        version: appVersion,
                        years: appConfig.copyrightYears,
                        holder: appConfig.copyrightHolder,
                    })}
                </div>
                <div className="Popup-licenseText">{t("about.license")}</div>
                <div className="Popup-licenseContent">{licenseText}</div>
                <div className="LogoImages">
                    <img
                        src={darkMode ? GithubLogoWhite : GithubLogo}
                        className="LogoImage"
                        onClick={openRepositoryUrl}
                        alt={t("about.sourceCode")}
                        title={t("about.sourceCode")}
                    />
                    <img
                        src={appIconUrl}
                        className="LogoImage"
                        onClick={openAppUrl}
                        alt={t("about.openApp", { appName })}
                        title={t("about.openApp", { appName })}
                    />
                </div>
                {appConfig.iconCredit && (
                    <div className="Popup-iconCredit">
                        {t("about.iconCredit", { author: appConfig.iconCredit.author })}{" "}
                        <a href={appConfig.iconCredit.url} target="_blank" rel="noreferrer">
                            {appConfig.iconCredit.source}
                        </a>
                    </div>
                )}
                <div className="Popup-ButtonRow">
                    <Button //
                        onClick={onClose}
                    >
                        {t("about.ok")}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

AboutPopup = styled(AboutPopup)`
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    max-height: 500px;
    .Popup-versionText {
        font-weight: bolder;
        margin-bottom: 10px;
    }
    .Popup-licenseText {
        font-weight: bolder;
        margin-bottom: 10px;
    }
    .Popup-licenseContent {
        flex: 1 1 auto;
        min-height: 60px;
        white-space: pre-wrap;
        overflow: auto;
        font-family: monospace;
    }
    .Popup-iconCredit {
        margin-top: 10px;
        font-size: smaller;
    }
    .Popup-ButtonRow {
        display: flex;
        width: 100%;
        flex-direction: row;
        justify-content: flex-end;
        margin-top: 10px;
    }
    .LogoImages {
        flex: none;
        display: flex;
        flex-direction: row;
        height: 100px;
        margin-top: 10px;
        justify-content: space-evenly;
    }
    .LogoImage {
        cursor: pointer;
        max-width: 33%;
        max-height: 100%;
        object-fit: contain;
    }
`;

export { AboutPopup };
