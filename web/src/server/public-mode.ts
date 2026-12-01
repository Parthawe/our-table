// Public demo mode for a hosted link. Set OUR_TABLE_PUBLIC_DEMO=1 on the host.
// It locks everything that spends money or writes files: live Claude calls,
// saving plates, and operator removal. The stored sample (/table) and MoMA
// title matching stay available.
export function publicDemo() {
  return process.env.OUR_TABLE_PUBLIC_DEMO === "1";
}

export function publicPageDestination(pathname: string) {
  return publicDemo() && /^\/(live|table-mode|operator)(\/|$)/.test(pathname) ? "/table" : null;
}
