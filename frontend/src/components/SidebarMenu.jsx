import React, { useEffect } from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Gauge,
  Boxes,
  Activity,
  AlertTriangle,
  TrendingUp,
  GitBranch,
  SlidersHorizontal,
  Cloud,
  Database,
  Bell,
  Waves,
  ShieldCheck,
  Settings,
  BrainCircuit,
} from "lucide-react";

import "./sidebarMenu.css";


const menuItems = [
  {
    label: "Overview",
    path: "/dashboard",
    icon: Gauge,
  },
  {
    label: "Kubernetes",
    path: "/kubernetes",
    icon: Boxes,
  },
  {
    label: "Admin Operations",
    path: "/admin-operations",
    icon: ShieldCheck,
  } ,
  {
    label: "Telemetry",
    path: "/telemetry",
    icon: Activity,
  },
  {
    label: "Anomalies",
    path: "/anomalies",
    icon: AlertTriangle,
  },
  {
    label: "Forecasting",
    path: "/forecasting",
    icon: TrendingUp,
  },
  {
    label: "Digital Twin",
    path: "/digital-twin",
    icon: GitBranch,
  },
  {
    label: "Optimization",
    path: "/optimization",
    icon: SlidersHorizontal,
  },
  {
    label: "Cloud Recommendation",
    path: "/cloud-recommendation",
    icon: Cloud,
  },
  {
    label: "Cost Analysis",
    path: "/cost-analysis",
    icon: Database,
  },
  {
    label: "Alerts & Events",
    path: "/alerts-events",
    icon: Bell,
  },
  {
    label: "Action History",
    path: "/action-history",
    icon: Waves,
  },
  {
    label: "Platform Status",
    path: "/platform-status",
    icon: ShieldCheck,
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
  },
  {
    label: "About",
    path: "/about",
    icon: BrainCircuit,
  },
];


function SidebarMenu({
  isOpen,
  onClose,
}) {

  const navigate = useNavigate();

  const location = useLocation();


  useEffect(() => {

    if (!isOpen) {
      return;
    }

    const handleEscape = (
      event
    ) => {

      if (
        event.key === "Escape"
      ) {
        onClose();
      }

    };


    document.addEventListener(
      "keydown",
      handleEscape
    );


    return () => {

      document.removeEventListener(
        "keydown",
        handleEscape
      );

    };

  }, [
    isOpen,
    onClose,
  ]);


  const handleNavigation = (
    path
  ) => {

    if (
      location.pathname !== path
    ) {

      navigate(path);

    }

    onClose();

  };


  return (

    <>

      {/* BACKGROUND OVERLAY */}

      <div
        className={`sidebar-overlay ${
          isOpen
            ? "show"
            : ""
        }`}
        onClick={onClose}
      />


      {/* SIDEBAR */}

      <aside
        className={`normal-sidebar ${
          isOpen
            ? "open"
            : ""
        }`}
      >


        {/* HEADER */}

        <div
          className="sidebar-header"
        >

          <div
            className="sidebar-brand"
          >

            <div
              className="brand-icon"
            >

              <Cloud
                size={24}
              />

            </div>


            <div>

              <div
                className="brand-title"
              >
                CLOUDOPS
              </div>


              <div
                className="brand-subtitle"
              >
                STUDIO
              </div>

            </div>

          </div>


          {/* ANIMATED MENU / CLOSE BUTTON */}

          <button
            type="button"
            className="hamburger"
            onClick={onClose}
            aria-label="Close menu"
          >

            <input
              type="checkbox"
              checked={isOpen}
              readOnly
            />

            <svg
              viewBox="0 0 32 32"
              aria-hidden="true"
            >

              <path
                className="line line-top-bottom"
                d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
              />

              <path
                className="line"
                d="M7 16 27 16"
              />

            </svg>

          </button>

        </div>


        {/* MENU */}

        <nav
          className="sidebar-navigation"
        >

          <div
            className="menu-section-title"
          >
            NAVIGATION
          </div>


          <div
            className="menu-items"
          >

            {menuItems.map(
              ({
                label,
                path,
                icon: Icon,
              }) => {

                const active =
                  location.pathname ===
                  path;


                return (

                  <button
                    type="button"
                    key={label}
                    className={`sidebar-menu-item ${
                      active
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      handleNavigation(
                        path
                      )
                    }
                  >

                    <span
                      className="sidebar-menu-icon"
                    >

                      <Icon
                        size={20}
                        strokeWidth={1.8}
                      />

                    </span>


                    <span
                      className="sidebar-menu-label"
                    >
                      {label}
                    </span>


                    {active && (

                      <span
                        className="active-indicator"
                      />

                    )}

                  </button>

                );

              }
            )}

          </div>

        </nav>


        {/* FOOTER */}

        <div
          className="sidebar-footer"
        >

          <div
            className="connection-dot"
          />

          <div>

            <div
              className="connection-title"
            >
              Cluster Connection
            </div>


            <div
              className="connection-status"
            >
              cloudops-cluster
            </div>

          </div>

        </div>

      </aside>

    </>

  );

}


export default SidebarMenu;