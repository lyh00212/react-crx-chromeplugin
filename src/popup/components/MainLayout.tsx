import { FC, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import styles from "./MainLayout.module.less";

const MainLayout: FC = () => {
    console.log("mainLayout");
    const location = useLocation();

    useEffect(() => {
        console.log("Current route:", location.pathname);
    }, [location]);

    return (
        <div className={styles["popup-home"]}>
            <Outlet />
        </div>
    );
};

export default MainLayout;
