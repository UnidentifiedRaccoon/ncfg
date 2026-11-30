const uid = "api::consultant-turn.consultant-turn";

export default ({ strapi }) => ({
  async record(ctx) {
    const service = strapi.service(uid);
    const turn = service.parse(ctx.request.body);
    if (!turn) return ctx.badRequest("Некорректная реплика.");
    if (!(await service.record(turn))) return ctx.conflict("Идентификатор уже использован.");
    ctx.body = { data: { status: "recorded" } };
  },
});
