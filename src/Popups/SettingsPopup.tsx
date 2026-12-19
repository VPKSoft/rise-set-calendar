import { Form, Modal, Select } from "antd";
import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { type FirstDayOfWeek, type MoonView, useSettings } from "../Context/SettingsContext.tsx";
import { getLanguage, type Language, languages, setLanguage } from "../Localization/I18n.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import type { HourCycle } from "../Utilities/Format.ts";

/**
 * The props for the {@link SettingsPopup} component.
 */
type SettingsPopupProps = {
    /** A value indicating whether this popup is visible. */
    visible: boolean;
    /** Occurs when the popup has been closed. */
    onClose: () => void;
} & BaseProps;

/** The program settings. Changes apply immediately and are remembered in this browser. */
let SettingsPopup = ({ className, visible, onClose }: SettingsPopupProps) => {
    const { t } = useTranslation();
    const { firstDayOfWeek, setFirstDayOfWeek, hourCycle, setHourCycle, moonView, setMoonView } = useSettings();

    return (
        <Modal //
            title={t("settings.title")}
            open={visible}
            onCancel={onClose}
            onOk={onClose}
            okText={t("common.close")}
            cancelButtonProps={{ style: { display: "none" } }}
            centered
        >
            <Form layout="vertical" className={classNames(SettingsPopup.name, className)}>
                <Form.Item label={t("settings.language")} extra={t("settings.languageHint")}>
                    <Select<Language>
                        aria-label={t("settings.language")}
                        value={getLanguage()}
                        onChange={language => void setLanguage(language)}
                        options={languages.map(l => ({ value: l.code, label: l.name }))}
                    />
                </Form.Item>
                <Form.Item label={t("settings.firstDayOfWeek")}>
                    <Select<FirstDayOfWeek>
                        aria-label={t("settings.firstDayOfWeek")}
                        value={firstDayOfWeek}
                        onChange={setFirstDayOfWeek}
                        options={[
                            { value: 1, label: t("settings.monday") },
                            { value: 0, label: t("settings.sunday") },
                            { value: 6, label: t("settings.saturday") },
                        ]}
                    />
                </Form.Item>
                <Form.Item label={t("settings.timeFormat")}>
                    <Select<HourCycle>
                        aria-label={t("settings.timeFormat")}
                        value={hourCycle}
                        onChange={setHourCycle}
                        options={[
                            { value: "h23", label: t("settings.hour24") },
                            { value: "h12", label: t("settings.hour12") },
                        ]}
                    />
                </Form.Item>
                <Form.Item label={t("settings.moonView")} extra={t("settings.moonViewHint")}>
                    <Select<MoonView>
                        aria-label={t("settings.moonView")}
                        value={moonView}
                        onChange={setMoonView}
                        options={[
                            { value: "sky", label: t("settings.moonViewSky") },
                            { value: "upright", label: t("settings.moonViewUpright") },
                        ]}
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
};

SettingsPopup = styled(SettingsPopup)`
    margin-top: 16px;
`;

export { SettingsPopup };
