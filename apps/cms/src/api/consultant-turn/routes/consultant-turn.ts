export default {
  routes: [{
    method: "POST",
    path: "/consultant-turns/record",
    handler: "consultant-turn.record",
    config: { auth: { strategies: ["api-token"], scope: ["api::consultant-turn.consultant-turn.record"] } },
  }],
};
