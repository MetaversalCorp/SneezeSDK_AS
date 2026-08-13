# SneezeSDK_AS

Sneeze AssemblyScript API - the guest-side AssemblyScript SDK for Sneeze WASM
modules, built with [AssemblyScript](https://www.assemblyscript.org). It is the
ergonomic TypeScript-syntax binding over the canonical ABI (`sneeze_abi.h`),
mirroring the Rust SDK class for class, alongside the C (`SneezeSDK_C`), C++
(`SneezeSDK_CPP`), and C# (`SneezeSDK_CS`) ports.

```
assembly/
+-- abi.ts           the ABI mirror: wType / wMethod numbers, enums, OBJECTIX
+-- ffi.ts           the one host import (Sneeze.Call) and the packet writer
+-- json.ts          a dependency-free JSON reader for the Open snapshot
+-- mapobject.ts     the 528-byte map-object wire struct and its builder
+-- objects.ts       FABRIC, CONSOLE, STORAGE, DATA, SCENE, NODE, CHRONO, ...
+-- moment.ts        the 44-byte MOMENT wall-clock struct
+-- snapshot.ts      the typed snapshot views and the snapshot parser
+-- index.ts         the INSTANCE lifecycle, Alloc / Free / Notify, registration
```
---

## Prerequisites

You need the following installed before building. Open a terminal and check each one:

| Tool | Purpose | Check command | Minimum version |
|------|---------|---------------|-----------------|
| **Git** | Clones this repo | `git --version` | any |
| **Node.js** | Runs `npm` and `npx`; installs the AssemblyScript compiler (`asc`) as a dev dependency | `node --version` | 18.x LTS or newer (20+ recommended) |

`npm` ships with Node.js. After `npm install` at the repo root, `npx asc` runs the
compiler pinned in `package.json` without a global install.

If both commands print a version number, skip ahead to [Compiling it](#compiling-it).
Otherwise, install what's missing:

---

### Git

- **Windows:** Download from [git-scm.com](https://git-scm.com/). Accept defaults. When asked about PATH, choose "Git from the command line and also from 3rd-party software."
- **Linux:** `sudo apt install git` (Debian/Ubuntu) or `sudo dnf install git` (Fedora)
- **macOS:** `xcode-select --install`

---

### Node.js

Node.js is a build-time requirement only -- no JavaScript runs inside the guest
module at runtime; `asc` compiles your TypeScript-syntax sources to WebAssembly.

- **Windows:** Download the LTS installer from [nodejs.org](https://nodejs.org/). Accept defaults (npm is included). Or: `winget install OpenJS.NodeJS.LTS`
- **Linux:** [nodejs.org](https://nodejs.org/) packages, or `sudo apt install nodejs npm` (Debian/Ubuntu) / `sudo dnf install nodejs npm` (Fedora). Prefer an LTS version if your distro's package is older than 18.
- **macOS:** Download from [nodejs.org](https://nodejs.org/) or `brew install node`

After installing, close and reopen your terminal so `node` and `npm` are on your
PATH. From the repo root, run `npm install` once to fetch `assemblyscript`.

---

## Documentation

This README covers building guest modules with this SDK. Two other bodies of
documentation exist:

- **The ABI header** -- `sneeze_abi.h` in the sibling `SneezeSDK` repository is
  the single source of truth for the wire format. This repo mirrors it in
  `assembly/abi.ts`.
- **The curated reference manual (wiki)** -- the newcomer-facing manual (overview,
  architecture, per-subsystem systems pages, per-class API, and guides) is
  maintained in a separate repository, `MetaversalCorp/SneezeDoc`.

---


## The as_stool example

`examples/as_stool` is the AssemblyScript version of the "single stool" fabric: a
spatial fabric that puts one 3D model on screen. It is the smallest complete
example - a guest module, its manifest, and the model it draws.

```
examples/as_stool/
+-- aswasm.json           the spatial fabric (the scene, as data)
+-- src/module.ts         the guest module source
+-- wasm/module_as.wasm   the compiled module (build output)
+-- assets/Stool.glb      the 3D model
```

### What the module does

`src/module.ts` subclasses `SNEEZE.INSTANCE` and overrides `Open`, which the
engine calls once when a fabric loads the module. It logs a line, builds a
physical map object named "Stool" that references the model, creates it as the
fabric's root node, and doubles its scale:

```ts
import * as SNEEZE from "../../../assembly/index";

class as_stool extends SNEEZE.INSTANCE
{
   Open (pFabric: SNEEZE.FABRIC) : void
   {
      let pRoot = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();
      let pNode : SNEEZE.NODE;

      pFabric.Console ().Log ("hello from wasm");

      pRoot.Name ("Stool").Reference ("assets/Stool.glb");

      pNode = pFabric.Scene ().Node_Root (pRoot);

      if (pNode.IsValid ())
      {
         pNode.Scale (2.0);
      }
   }
}

SNEEZE.Instance_Register (new as_stool ());
```

### Declaring the exports

Rust emits the seven ABI exports from the `instance!` macro; C and C++ link the
SDK and implement `Instance_Open` (or `INSTANCE::Open`) without writing exports.
AssemblyScript has no macro, and only the entry file's own exports become
WebAssembly exports, so the guest forwards each ABI name by hand - one line of
body each, routed into the SDK. The block is fixed: copy it as-is from
`examples/as_stool/src/module.ts`:

```ts
export function Init     ()                                          : void { SNEEZE.Init (); }
export function Open     (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
export function Close    (twFabricIx: u64)                           : void { SNEEZE.Close (twFabricIx); }
export function Shutdown ()                                          : void { SNEEZE.Shutdown (); }
export function Alloc    (nSize: i32)                                : i32  { return SNEEZE.Alloc (nSize); }
export function Free     (nOffset: i32, nSize: i32)                  : void { SNEEZE.Free (nOffset, nSize); }
export function Notify   (nOffset: i32, nSize: i32)                  : i64  { return SNEEZE.Notify (nOffset, nSize); }
```

`Instance_Register` runs at the entry file's top level (the WebAssembly start
function runs before the host can call any export), so the instance is in place
by `Init`.

### The fabric

`aswasm.json` is the scene as data. It names the container, lists the one module
to run, and carries an (empty here) `Data` block:

```json
{
   "Container": "example-aswasm",
   "Services": [],
   "Modules": [
      { "sUrl": "wasm/module_as.wasm" }
   ],
   "Data": {}
}
```

The engine loads `wasm/module_as.wasm`, which runs the code above to build the
scene. The model address in the module (`assets/Stool.glb`) is relative to the
fabric, so `Stool.glb` sits under `assets/` beside `aswasm.json`.

## Compiling it

Prerequisites must be in place (see [Prerequisites](#prerequisites)). Run
`npm install` at the repo root once to pull in the `assemblyscript` compiler.
The example is built together with the SDK sources into one standalone WASM
module: the entry is `examples/as_stool/src/module.ts`, which imports
`assembly/index.ts` and everything it pulls in.

From the repo root (`SneezeSDK_AS`), the same npm script works on every platform:

```sh
npm install
npm run build:as_stool
```

That writes `examples/as_stool/wasm/module_as.wasm` using the `as_stool` target in
`asconfig.json` (release `-O3`, `--use abort=`).

To run the compiler yourself from `examples/as_stool`, `asc` is the same on every
platform; only the shell's line-continuation character differs (`^` on Windows
`cmd`, `\` on macOS/Linux). In PowerShell, use one line (or `` ` `` at the end
of each line); `^` does not continue lines.

Windows (PowerShell, from `examples/as_stool`):

```powershell
if (-not (Test-Path wasm)) { New-Item -ItemType Directory wasm | Out-Null }
npx asc src/module.ts --config ../../asconfig.json --target as_stool
```

Windows (`cmd`, from `examples\as_stool`):

```bat
if not exist wasm mkdir wasm
npx asc src\module.ts --config ..\..\asconfig.json --target as_stool
```

macOS / Linux (`bash`, from `examples/as_stool`):

```bash
mkdir -p wasm
npx asc src/module.ts --config ../../asconfig.json --target as_stool
```

All three invoke the same `as_stool` target and write `wasm/module_as.wasm`. Key
settings (in `asconfig.json` or on the command line):

- `--use abort=` is required. Without it, AssemblyScript emits an `env.abort`
  import, and the engine supplies only `Sneeze.Call` - instantiation fails.
- `--bindings raw` keeps the seven lifecycle names as plain wasm exports (not
  JavaScript bindings).
- `--optimizeLevel 3` matches the release example build; use `--target debug` in
  `asconfig.json` when you need source maps while iterating.

The result imports only `Sneeze.Call` and exports `Alloc`, `Free`, `Notify`,
`Init`, `Open`, `Close`, and `Shutdown`, plus `memory`. Inspect it with a WASM
disassembler (for example `wasm-objdump -x examples/as_stool/wasm/module_as.wasm`)
to confirm.

## Running it

The finished metaverse browser loads a fabric from the network, not from local
disk. Upload `aswasm.json`, `wasm/module_as.wasm`, and `assets/Stool.glb` to a
web server (keeping the same relative layout), then open the fabric's URL in the
Artemis browser. See the SneezeDoc `examples/CWasm` walkthrough for the full
deploy-and-load steps.

## Test

From the repo root:

```sh
npm test
```

Builds `test/assembly/index.ts` (a guest that exercises every subsystem once)
and runs it against `test/host.mjs`, a mock engine that decodes each packet by
`(wType, wMethod)` and asserts the wire format. It also asserts the module
imports exactly `Sneeze.Call`.

## License

Apache-2.0. See `LICENSE`.
