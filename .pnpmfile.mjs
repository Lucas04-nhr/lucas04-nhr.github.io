// vite and VuePress can resolve to different rolldown versions. unplugin, which
// vue-router depends on, declares rolldown as an optional peer, so pnpm may then
// install one copy of vue-router and @vuepress/client per rolldown version. SSR
// fails with "useClientData() is called without provider" when that happens, but
// the build still exits with 0. Dropping the peer keeps a single copy without
// pinning rolldown. A pnpm patch cannot do this, because patches are applied
// after dependencies are resolved.
export const hooks = {
  readPackage(pkg) {
    if (pkg.name === "unplugin") {
      delete pkg.peerDependencies?.rolldown;
      delete pkg.peerDependenciesMeta?.rolldown;
    }
    return pkg;
  },
};
