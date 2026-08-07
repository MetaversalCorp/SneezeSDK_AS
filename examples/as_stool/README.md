# astool

The AssemblyScript "single stool" spatial fabric. Full documentation, build
commands for Windows / macOS / Linux, and deploy steps are in the repo root
[`README.md`](../../README.md).

```
examples/astool/
+-- aswasm.json           the spatial fabric (the scene, as data)
+-- src/module.ts         the guest module source
+-- wasm/module_as.wasm   the compiled module (build output)
+-- assets/Stool.glb      the 3D model (not in this repo)
```

## Build

From the repo root:

```
npm run build:astool
```

From this directory (any platform):

```
mkdir -p wasm
npx asc src/module.ts --config ../../asconfig.json --target astool
```

On Windows `cmd`, use `mkdir wasm` and backslashes in paths; see the root
README for PowerShell and `cmd` one-liners.
