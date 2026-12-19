import { faMinus, faPlus, faRotateLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Card, Space, Typography } from "antd";
import classNames from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { useNotify } from "../Hooks/Notify.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { appConfig } from "../Utilities/AppConfig.ts";

/**
 * The start view of the template. It shows the libraries working together: an antd card styled with
 * styled-components, Font Awesome icons, i18next texts with plurals and an antd notification.
 * Replace it with the application's own views.
 */
let HomeView = ({ className }: BaseProps) => {
    const { t } = useTranslation();
    const [contextHolder, notify] = useNotify();
    const [count, setCount] = React.useState(0);

    const reset = React.useCallback(() => {
        setCount(0);
        notify("info", t("home.counterReset"));
    }, [notify, t]);

    return (
        <div className={classNames(HomeView.name, className)}>
            {contextHolder}
            <Card className="HomeView-card" title={t("home.welcome", { appName: appConfig.name })}>
                <Typography.Paragraph>{appConfig.description}</Typography.Paragraph>
                <Typography.Paragraph>{t("home.getStarted")}</Typography.Paragraph>
                <Space className="HomeView-counter">
                    <Button
                        icon={<FontAwesomeIcon icon={faMinus} />}
                        aria-label={t("home.decrement")}
                        onClick={() => setCount(value => value - 1)}
                    />
                    <Typography.Text
                        className={classNames("HomeView-count", { "HomeView-count-changed": count !== 0 })}
                        type={count < 0 ? "danger" : undefined}
                    >
                        {t("home.clicks", { count })}
                    </Typography.Text>
                    <Button
                        icon={<FontAwesomeIcon icon={faPlus} />}
                        aria-label={t("home.increment")}
                        onClick={() => setCount(value => value + 1)}
                    />
                    <Button icon={<FontAwesomeIcon icon={faRotateLeft} />} onClick={reset} disabled={count === 0}>
                        {t("home.reset")}
                    </Button>
                </Space>
            </Card>
        </div>
    );
};

HomeView = styled(HomeView)`
    display: flex;
    justify-content: center;
    align-items: flex-start;
    .HomeView-card {
        width: 100%;
        max-width: 640px;
    }
    .HomeView-counter {
        flex-wrap: wrap;
    }
    .HomeView-count {
        min-width: 90px;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }
    .HomeView-count-changed {
        font-weight: bold;
    }
`;

export { HomeView };
