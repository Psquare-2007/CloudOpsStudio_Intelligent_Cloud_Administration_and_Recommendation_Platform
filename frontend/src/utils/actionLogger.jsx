const ACTION_HISTORY_KEY =
  "cloudops_action_history";


export function logAction({
  action,
  description,
  type = "general",
  status = "Completed",
}) {

  const newAction = {

    id:
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`,

    action,

    description,

    type,

    status,

    timestamp:
      new Date().toISOString(),

  };


  try {

    const existingActions =
      JSON.parse(
        localStorage.getItem(
          ACTION_HISTORY_KEY
        ) || "[]"
      );


    const updatedActions =
      [
        newAction,
        ...existingActions,
      ].slice(
        0,
        200
      );


    localStorage.setItem(
      ACTION_HISTORY_KEY,
      JSON.stringify(
        updatedActions
      )
    );


    window.dispatchEvent(
      new Event(
        "cloudops-action-update"
      )
    );


  } catch (
    error
  ) {

    console.error(
      "Unable to save action:",
      error
    );

  }


  return newAction;

}