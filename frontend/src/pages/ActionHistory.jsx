import { useEffect, useMemo, useState } from "react";

import BackButton from "../components/BackButton";

import {
  Waves,
  CheckCircle2,
  XCircle,
  Clock3,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Cloud,
  Filter,
  Activity,
} from "lucide-react";

import "../styles/actionHistory.css";


/* ==========================================
   ACTION HISTORY STORAGE KEY
========================================== */

const ACTION_HISTORY_KEY =
  "cloudops_action_history";


/* ==========================================
   TIME FORMATTER
========================================== */

function formatActionTime(
  timestamp
) {

  if (!timestamp) {
    return "Unknown time";
  }

  const actionTime =
    new Date(timestamp);

  const now =
    new Date();

  const difference =
    now.getTime() -
    actionTime.getTime();

  const minutes =
    Math.floor(
      difference / 60000
    );

  const hours =
    Math.floor(
      difference / 3600000
    );

  const days =
    Math.floor(
      difference / 86400000
    );


  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  if (hours < 24) {
    return `${hours}h ago`;
  }

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 7) {
    return `${days} days ago`;
  }

  return actionTime.toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

}


/* ==========================================
   LATEST ACTION TIME
========================================== */

function getLatestActionTime(
  actions
) {

  if (
    !actions ||
    actions.length === 0
  ) {
    return "—";
  }


  const latestAction =
    [...actions]
      .sort(
        (a, b) =>
          new Date(
            b.timestamp
          ).getTime() -
          new Date(
            a.timestamp
          ).getTime()
      )[0];


  return formatActionTime(
    latestAction.timestamp
  );

}


/* ==========================================
   GET ICON BASED ON ACTION TYPE
========================================== */

function getActionIcon(
  type
) {

  switch (
    String(type).toLowerCase()
  ) {

    case "optimization":
      return SlidersHorizontal;

    case "recommendation":
      return Cloud;

    case "simulation":
      return Play;

    case "rollback":
      return RotateCcw;

    case "failed":
      return XCircle;

    default:
      return Activity;

  }

}


/* ==========================================
   ACTION HISTORY PAGE
========================================== */

export default function ActionHistory() {

  const [
    filter,
    setFilter,
  ] = useState(
    "All"
  );


  const [
    actions,
    setActions,
  ] = useState(
    []
  );


  const [
    loading,
    setLoading,
  ] = useState(
    true
  );


  /* ==========================================
     LOAD REAL STORED ACTION HISTORY
  ========================================== */

  useEffect(() => {

    function loadActions() {

      try {

        const storedActions =
          localStorage.getItem(
            ACTION_HISTORY_KEY
          );


        if (
          !storedActions
        ) {

          setActions(
            []
          );

          return;

        }


        const parsedActions =
          JSON.parse(
            storedActions
          );


        if (
          Array.isArray(
            parsedActions
          )
        ) {

          setActions(
            parsedActions
              .sort(
                (a, b) =>
                  new Date(
                    b.timestamp
                  ).getTime() -
                  new Date(
                    a.timestamp
                  ).getTime()
              )
          );

        }

      } catch (
        error
      ) {

        console.error(
          "Unable to load action history:",
          error
        );

        setActions(
          []
        );

      } finally {

        setLoading(
          false
        );

      }

    }


    loadActions();


    /*
      Detect updates from
      other CloudOps pages
    */

    function handleStorageChange(
      event
    ) {

      if (
        event.key ===
        ACTION_HISTORY_KEY
      ) {

        loadActions();

      }

    }


    window.addEventListener(
      "storage",
      handleStorageChange
    );


    /*
      Detect updates in
      the same application tab
    */

    function handleActionUpdate() {

      loadActions();

    }


    window.addEventListener(
      "cloudops-action-update",
      handleActionUpdate
    );


    return () => {

      window.removeEventListener(
        "storage",
        handleStorageChange
      );

      window.removeEventListener(
        "cloudops-action-update",
        handleActionUpdate
      );

    };

  }, []);


  /* ==========================================
     FILTER ACTIONS
  ========================================== */

  const filteredActions =
    useMemo(
      () => {

        if (
          filter === "All"
        ) {
          return actions;
        }


        return actions.filter(
          (action) =>
            String(
              action.status
            ).toLowerCase() ===
            filter.toLowerCase()
        );

      },
      [
        actions,
        filter,
      ]
    );


  /* ==========================================
     REAL SUMMARY VALUES
  ========================================== */

  const completed =
    actions.filter(
      (action) =>
        String(
          action.status
        ).toLowerCase() ===
        "completed"
    ).length;


  const failed =
    actions.filter(
      (action) =>
        String(
          action.status
        ).toLowerCase() ===
        "failed"
    ).length;


  const latestActionTime =
    getLatestActionTime(
      actions
    );


  /* ==========================================
     RENDER
  ========================================== */

  return (

    <div
      className="page-container"
    >

      <BackButton />


      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div
        className="page-header"
      >

        <div>

          <p
            className="page-eyebrow"
          >
            OPERATIONAL AUDIT
          </p>


          <h1>
            Action History
          </h1>


          <p
            className="page-description"
          >
            Track real optimization actions,
            simulations, recommendations,
            and infrastructure operations
            performed by CloudOps Studio.
          </p>

        </div>


        <div
          className="page-select-wrapper"
        >

          <Filter
            size={17}
          />


          <select
            className="page-select"
            value={filter}
            onChange={
              (event) =>
                setFilter(
                  event.target.value
                )
            }
          >

            <option>
              All
            </option>

            <option>
              Completed
            </option>

            <option>
              Failed
            </option>

          </select>

        </div>

      </div>


      {/* ======================================
          SUMMARY
      ====================================== */}

      <div
        className="stats-grid"
      >

        <div
          className="stat-card"
        >

          <div
            className="stat-icon cyan"
          >
            <Waves
              size={22}
            />
          </div>


          <div>

            <span>
              Total Actions
            </span>


            <h2>
              {actions.length}
            </h2>


            <small>
              Recorded operations
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon green"
          >
            <CheckCircle2
              size={22}
            />
          </div>


          <div>

            <span>
              Completed
            </span>


            <h2>
              {completed}
            </h2>


            <small>
              Successfully executed
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon red"
          >
            <XCircle
              size={22}
            />
          </div>


          <div>

            <span>
              Failed
            </span>


            <h2>
              {failed}
            </h2>


            <small>
              Require review
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon purple"
          >
            <Clock3
              size={22}
            />
          </div>


          <div>

            <span>
              Latest Action
            </span>


            <h2>
              {latestActionTime}
            </h2>


            <small>
              Since last operation
            </small>

          </div>

        </div>

      </div>


      {/* ======================================
          HISTORY
      ====================================== */}

      <section
        className="panel"
      >

        <div
          className="panel-title"
        >

          <div>

            <h2>

              <Waves
                size={20}
              />

              Recent Activity

            </h2>


            <p>
              Chronological record of
              actual platform actions
              and outcomes.
            </p>

          </div>


          <span
            className="pod-count"
          >

            {filteredActions.length} Actions

          </span>

        </div>


        <div
          className="recommendation-list"
        >

          {loading && (

            <div
              className="action-empty-state"
            >
              Loading action history...
            </div>

          )}


          {!loading &&
            filteredActions.length === 0 && (

              <div
                className="action-empty-state"
              >

                <Clock3
                  size={32}
                />


                <h3>
                  No Actions Recorded
                </h3>


                <p>

                  Actions performed through
                  CloudOps Studio will appear
                  here.

                </p>

              </div>

            )}


          {!loading &&
            filteredActions.map(
              (
                action,
                index
              ) => {

                const Icon =
                  getActionIcon(
                    action.type
                  );


                const isFailed =
                  String(
                    action.status
                  ).toLowerCase() ===
                  "failed";


                return (

                  <div
                    className="recommendation-item"
                    key={
                      action.id ||
                      `${action.timestamp}-${index}`
                    }
                  >

                    <div
                      className={`recommendation-icon ${
                        isFailed
                          ? "critical"
                          : "cyan"
                      }`}
                    >

                      <Icon
                        size={20}
                      />

                    </div>


                    <div
                      className="recommendation-content"
                    >

                      <h3>

                        {action.action ||
                          "Platform Action"}

                      </h3>


                      <p>

                        {action.description ||
                          "CloudOps operation recorded."}

                      </p>


                      <div
                        className="alert-meta"
                      >

                        <span>

                          {formatActionTime(
                            action.timestamp
                          )}

                        </span>

                      </div>

                    </div>


                    <span
                      className={`status-badge ${
                        isFailed
                          ? "failed"
                          : "healthy"
                      }`}
                    >

                      <span />

                      {action.status ||
                        "Completed"}

                    </span>

                  </div>

                );

              }
            )}

        </div>

      </section>

    </div>

  );

}