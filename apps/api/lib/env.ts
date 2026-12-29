export const env = {
  get ANTHROPIC_API_KEY() {
    return process.env.ANTHROPIC_API_KEY ?? '';
  },
  get OPS_DATABASE_URL() {
    return process.env.OPS_DATABASE_URL ?? '';
  },
  get CRON_SECRET() {
    return process.env.CRON_SECRET ?? '';
  },
};
