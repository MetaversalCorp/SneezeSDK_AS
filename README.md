# SneezeSDK_AS — AssemblyScript SDK for Sneeze WASM Modules

SneezeSDK_AS is the guest-side AssemblyScript binding for writing WebAssembly
modules that run inside the Open Metaverse Browser, developed by the Open
Metaverse Browser Initiative (OMBI), a project under the Metaverse Standards
Forum. It layers an ergonomic, typed object model over the canonical ABI
(`sneeze_abi.h`), mirroring the Rust, C, C++, and C# SDKs class for class.

A guest module talks to the engine through exactly **one host import**
(`Sneeze.Call`) and **seven exports** (`Alloc`, `Free`, `Notify`, `Init`, `Open`,
`Close`, `Shutdown`). AssemblyScript has no macro for those exports: your module
entry file forwards each name by hand into the SDK, which routes each lifecycle
event to your `INSTANCE` hook.

The object model is rooted at a **`HOST`**. The engine hands your `Open` a `HOST`
handle for that fabric's lifetime. From it you reach the singleton subsystems
(`Console`, `Storage`, `Data`, `Services`), the node-tree API (`Fabric`), the
clock (`Chrono`, `Performance`, `Timer`), the network (`Network`, which opens
`REQUEST` and `SOCKET` objects), and the immutable Open snapshot (`Location`,
`Resource`, `Container`, `Signature`, `Agent`, `Modules`). Nodes are many per
fabric, so a `NODE` carries its own composed index and is mutated by it.
Builders are `SNEEZE_ABI_MAPOBJECT` instances filled with fluent setters and then
handed to `Fabric.Node_Root` / `Fabric.Node_Open`.

Building a module conceptually has one phase: **compile the SDK sources plus your
module source into a single standalone `.wasm`** with the AssemblyScript compiler
(`asc`). There is no CMake, no dependency tree beyond `npm install`, and no static
library. The ABI constants in `assembly/abi.ts` mirror the sibling **SneezeSDK**
header and must stay in lockstep with it.

The build output is **platform independent**. One `.wasm` file runs on Windows,
macOS, and Linux hosts, so you do not produce per-platform artifacts.

---

## Documentation

This README covers building and the full AssemblyScript API surface. Two other
bodies of documentation exist:

- **The SDK reference docs** - the cross-language API manual lives in the sibling
  **SneezeSDK** repository under `docs/`. Start at `docs/README.md`, then
  `docs/incorporating-the-abi.md` (how a guest SDK consumes the ABI header), and
  `docs/api/*.md` - one page per class (`HOST`, `CONSOLE`, `STORAGE`, `DATA`,
  `SERVICES`, `MAPOBJECT`, `FABRIC`, `NODE`, `MOMENT`, `CHRONO`, `PERFORMANCE`,
  `TIMER`, `NETWORK`, `REQUEST`, `SOCKET`, `INSTANCE`, `SNAPSHOT`, `LOCATION`,
  `RESOURCE`, `CONTAINER`, `SIGNATURE`, `AGENT`, `MODULE`). That manual carries
  the semantics; this README lists the AssemblyScript spelling of every call.
- **The canonical ABI** - `sneeze_abi.h` in the **SneezeSDK** repository is the
  contract between guest and host. Every constant, enum, and wire struct this SDK
  exposes comes from there via `assembly/abi.ts`. The ABI wins if this README ever
  drifts.

---

## Prerequisites

You need the following installed before building. Open a terminal and check each one:

| Tool | Purpose | Check command | Minimum version |
|------|---------|---------------|-----------------|
| **Git** | Clones this repo and the sibling ABI repo | `git --version` | any |
| **Node.js** | Runs `npm` and `npx`; installs `asc` as a dev dependency | `node --version` | 18.x LTS or newer (20+ recommended) |
| **SneezeSDK** (sibling clone) ^1 | Keeps `assembly/abi.ts` in sync with `sneeze_abi.h` | `test -f ../SneezeSDK/include/sneeze_abi.h` (Linux/macOS) or `dir ..\SneezeSDK\include\sneeze_abi.h` (Windows) | same `main` revision as this repo |

^1 This repository **vendors the ABI mirror** in `assembly/abi.ts` and does not
`#include` the header at compile time. You can build with only this clone, but you
still want the sibling **SneezeSDK** checkout when updating constants or
verifying drift - see [Keeping the ABI in sync](#keeping-the-abi-in-sync).

`npm` ships with Node.js. **`npm install` must run once at the repo root** before
`npx asc` can find the compiler (`node_modules/.bin/asc`). Running `npx asc`
from `examples/as_stool` without that step fails with `could not determine
executable to run`.

If all checks print a version number, skip ahead to [Quick Start](#quick-start).
Otherwise, install what is missing:

---

### Git

- **Windows:** Download from [git-scm.com](https://git-scm.com/). Accept defaults. When asked about PATH, choose "Git from the command line and also from 3rd-party software."
- **Linux:** `sudo apt install git` (Debian/Ubuntu) or `sudo dnf install git` (Fedora)
- **macOS:** `xcode-select --install`

---

### Node.js

Node.js is a **build-time** requirement only - no JavaScript runs inside the
guest module at runtime; `asc` compiles your TypeScript-syntax sources to
WebAssembly.

- **Windows:** Download the LTS installer from [nodejs.org](https://nodejs.org/). Accept defaults (npm is included). Or: `winget install OpenJS.NodeJS.LTS`
- **Linux:** [nodejs.org](https://nodejs.org/) packages, or `sudo apt install nodejs npm` (Debian/Ubuntu) / `sudo dnf install nodejs npm` (Fedora). Prefer an LTS release if your distro's package is older than 18.
- **macOS:** Download from [nodejs.org](https://nodejs.org/) or `brew install node`

After installing, close and reopen your terminal so `node` and `npm` are on your
PATH. From the **repo root**, run `npm install` once to fetch `assemblyscript`.

---

### SneezeSDK (ABI header)

The wire contract lives in a **separate repository**. Clone **SneezeSDK** beside
this tree (same parent directory), never inside it:

```
<parent>/                     wherever you keep your clones (any path, any name)
+-- SneezeSDK/                canonical ABI
|   +-- include/
|       +-- sneeze_abi.h      <-- the source of truth
+-- SneezeSDK_AS/             this repo
    +-- assembly/
    |   +-- abi.ts            <-- mirrors sneeze_abi.h in lockstep
    +-- examples/as_stool/    <-- run asc from here (after npm install at root)
```

Clone it once (from any directory that will become `<parent>`):

```bash
cd <parent>
git clone https://github.com/MetaversalCorp/SneezeSDK.git SneezeSDK
```

Keep **SneezeSDK** and **SneezeSDK_AS** on the **same branch** (normally `main`).
The ABI and this SDK move together - see [Keeping the ABI in sync](#keeping-the-abi-in-sync).

---

## Quick Start

Run **`npm install` at the repo root first** - that installs `asc` into
`node_modules/.bin/`. Then build the example. The direct `asc` commands below
must run **from `examples/as_stool`** - paths in `asconfig.json` are relative to
the repo root, but `npx` resolves the compiler from the root's `node_modules`.

`asc` is identical on every platform; only the shell's line-continuation
character differs (`^` in Windows `cmd`, `` ` `` in PowerShell, `\` in bash).
The single-line forms below sidestep that entirely.

### Windows (PowerShell)

```powershell
cd <path-to-SneezeSDK_AS>
npm install
cd examples\as_stool
New-Item -ItemType Directory -Force wasm | Out-Null
npx asc src/module.ts --config ../../asconfig.json --target as_stool
```

### Windows (`cmd`)

```bat
cd <path-to-SneezeSDK_AS>
npm install
cd examples\as_stool
if not exist wasm mkdir wasm
npx asc src\module.ts --config ..\..\asconfig.json --target as_stool
```

### macOS / Linux (`bash`)

```bash
cd <path-to-SneezeSDK_AS>
npm install
cd examples/as_stool
mkdir -p wasm
npx asc src/module.ts --config ../../asconfig.json --target as_stool
```

All three write the same artifact: **`examples/as_stool/wasm/module_as.wasm`**.
macOS and Linux do not need separate builds - WebAssembly is platform neutral.

On macOS and Linux use **forward slashes** in paths (`src/module.ts`, not
`src\module.ts`). Backslashes are Windows-only.

### The npm script (optional)

From the repo root, after `npm install`:

```bash
npm run build:as_stool
```

This invokes the same `as_stool` target in `asconfig.json` and writes the same
`examples/as_stool/wasm/module_as.wasm`. It is a convenience wrapper around the
`asc` command above, with one addition: it reads the `VERSION` file and injects
the SDK release version, which a bare `asc` build takes from the defaults
committed in `assembly/version.ts` instead. See [Versioning](#versioning).

### Build flags

The `as_stool` target in `asconfig.json` sets these options (you can pass them on
the command line instead when not using `--config`):

| Flag / setting | Why it is there |
|----------------|-----------------|
| `--config ../../asconfig.json --target as_stool` | Output path, `-O3`, and shared options in one place |
| `--use abort=` | Required. Without it, `asc` emits an `env.abort` import; the engine supplies only `Sneeze.Call` and instantiation fails |
| `--bindings raw` | Keeps the seven lifecycle names as plain wasm exports (not JavaScript bindings) |
| `--optimizeLevel 3` | Optimize for size/speed - guest modules are fetched over the network |
| `--exportRuntime false` | Keeps the module lean; the SDK manages its own allocations |
| `--use SNEEZE_SDK_VERSION_MAJOR=` / `_MINOR=` / `_PATCH=` | Optional. The SDK release version `getSDKVersion` reports; `npm run build:*` injects it from `VERSION`. See [Versioning](#versioning) |

---

## Verifying the Build

A correct module imports **exactly one** non-runtime symbol and exports **seven**.
Inspect it with any WebAssembly disassembler - `wasm-objdump` (WABT) or `wasm-dis`
(Binaryen):

```bash
wasm-objdump -x examples/as_stool/wasm/module_as.wasm
```

What you should see:

| Kind | Name | Purpose |
|------|------|---------|
| import | `Sneeze.Call` | The single guest -> host crossover; the host supplies it |
| export | `Alloc` | Host allocates guest memory (to place the Open snapshot and event packets) |
| export | `Free` | Host releases guest memory it allocated |
| export | `Notify` | Host -> guest event entry point; decodes the packet and dispatches to `INSTANCE.Timer`, `INSTANCE.Request`, or one of the four `INSTANCE.Socket_*` hooks |
| export | `Init` | Module loaded, before any fabric; calls `INSTANCE.Init` |
| export | `Open` | A fabric opened; loads the snapshot, calls `INSTANCE.Open` |
| export | `Close` | A fabric closed; calls `INSTANCE.Close` |
| export | `Shutdown` | Module unloading; calls `INSTANCE.Shutdown` |

AssemblyScript also exports `memory`. That is harmless - the engine looks up
only the seven names above. You should **not** see an `env.abort` import when
`--use abort=` is set correctly.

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

`src/module.ts` subclasses `INSTANCE` and overrides `Open`, which the engine
calls once when a fabric loads the module. It logs a line, builds a physical map
object named "Stool" that references the model, creates it as the fabric's root
node, and doubles its scale:

```ts
import * as SNEEZE from "../../../assembly/index";

class AS_STOOL extends SNEEZE.INSTANCE
{
   Open (pHost: SNEEZE.HOST) : void
   {
      let pRoot = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();
      let pNode : SNEEZE.NODE;

      pHost.Console ().Log ("hello from wasm");

      pRoot.Name ("Stool").Reference ("assets/Stool.glb");

      pNode = pHost.Fabric ().Node_Root (pRoot);

      if (pNode.IsValid ())
      {
         pNode.Scale (2.0);
      }
   }
}

SNEEZE.Instance_Register (new AS_STOOL ());
```

You never implement the raw ABI logic in those exports - the SDK provides `Init`,
`Open`, `Close`, and the rest. You **do** write the seven export wrappers and
call `Instance_Register` at the top level (see below).

### Declaring the exports

Rust emits the seven ABI exports from the `instance!` macro; C and C++ link the
SDK without writing exports. AssemblyScript has no macro, and only the entry
file's own exports become WebAssembly exports, so the guest forwards each ABI
name by hand - one line of body each:

```ts
export function Init     ()                                          : void { SNEEZE.Init (); }
export function Open     (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
export function Close    (twFabricIx: u64)                           : void { SNEEZE.Close (twFabricIx); }
export function Shutdown ()                                          : void { SNEEZE.Shutdown (); }
export function Alloc    (nSize: i32)                                : i32  { return SNEEZE.Alloc (nSize); }
export function Free     (nOffset: i32, nSize: i32)                  : void { SNEEZE.Free (nOffset, nSize); }
export function Notify   (nOffset: i32, nSize: i32)                  : i64  { return SNEEZE.Notify (nOffset, nSize); }
```

`Instance_Register` runs at the entry file's top level. The WebAssembly start
function executes before the host can call any export, so the instance is in
place by `Init`.

Because one WASM instance can serve several fabrics at once, key any per-fabric
state you retain by `pHost.Index ()`. The SDK keeps a per-fabric `HOST` registry
internally, so the handle passed to `Open`, to `Close`, and to every asynchronous
callback in between is the same object.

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

**`Modules` is an array of objects, one per module** - exactly as shown above.
Do not repeat `sUrl` inside a single object to load two modules: JSON keeps only
the last duplicate key.

### Running it

The browser loads a fabric from the network, not from local disk. Upload
`aswasm.json`, `wasm/module_as.wasm`, and `assets/Stool.glb` to a web server
**keeping the same relative layout** (the manifest's `sUrl` values and the
module's `assets/Stool.glb` reference are both fabric-relative), then open the
fabric's URL in the browser.

On load the engine logs the instantiation and the export lookup, so a successful
run looks roughly like:

```
INFO: WASM_INSTANCE Instantiated [https://<host>/wasm/module_as.wasm]
      (exports: Init=1 Shutdown=1 Open=1 Close=1)
```

followed by your `Console.Log` line. Anything logged as `Open trapped` or
`Failed to load WASM` after that points at [Troubleshooting](#troubleshooting).

---

## Memory and strings

- **The `Alloc` / `Free` handshake is handled for you.** Forward those two exports
  to `SNEEZE.Alloc` and `SNEEZE.Free`; the host uses them for the Open snapshot
  and event packets.
- **`STORAGE.Get` and `DATA.Get` return `string | null`.** Where Rust returns
  `Option<String>`, these return `null` for a missing or null value. Both do the
  ABI's size-probe-then-exact-reread internally.
- **Snapshot getters never return null.** A missing field yields `""`. The parsed
  store is replaced on each `Open`.
- **Builders need no freeing.** `SNEEZE_ABI_MAPOBJECT` holds its 528 wire bytes in
  a managed buffer; there is no `MapObject_Free` twin. `Fabric` passes
  `(offset, length)` into guest memory for the synchronous `Call`. `MAP_SERVICE`
  works the same way for its 592 bytes.
- **Text arguments are copied into the packet.** The ABI passes strings as an
  `(offset, length)` pair into guest memory, so `PACKET` holds encoded buffers
  until `Send` returns.
- **`REQUEST` and `SOCKET` text getters never return null.** They return `""`
  when the value is absent, matching the other SDKs. `REQUEST.Body` and
  `SOCKET.Recv` return a `Uint8Array` (empty on failure), sized by a query call
  and then read in one pass.
- **Handles are closed explicitly.** A `REQUEST` lives until `Close`; a `SOCKET`
  stays readable after it closes and is released by `Free`. Both are also
  reclaimed when the fabric closes, so a leak is bounded by the fabric.

---

## API reference

Semantics live in the sibling **SneezeSDK** repository under `docs/api/` (one page
per class). Only the AssemblyScript spellings are given here, grouped in the order
they appear across `assembly/`.

These handle types recur throughout:

| Type | Width | Meaning |
|------|-------|---------|
| `HOST` | 64-bit index, per-fabric object | The SDK root handle for one fabric. Reach subsystems through it. |
| `NODE` | 64-bit composed index | A live scene node's composed object index (16-bit class + 48-bit index). |
| `REQUEST` | 64-bit handle | One HTTP exchange, opened by `Network.Request_Open`, released by `Close`. |
| `SOCKET` | 64-bit handle | One WebSocket connection, opened by `Network.Socket_Open`, released by `Free`. |
| `SNEEZE_ABI_MAPOBJECT` | 528-byte builder | A guest-local map-object builder, filled with fluent setters, passed to `Fabric.Node_Root` / `Fabric.Node_Open`. |
| `MAP_SERVICE` | 592-byte builder | A guest-local map-service builder, passed to `Fabric.Node_Map_Service`. |

Import the SDK as `import * as SNEEZE from "../../../assembly/index"` (adjust the
relative path from your module entry file).

### SDK version

This SDK's own release version, from `assembly/version.ts`. Distinct from
`SNEEZE_ABI_VERSION` (in `assembly/abi.ts`, mirroring `sneeze_abi.h`), which
versions the wire framing and moves only on a breaking packet-format change. See
[Versioning](#versioning).

```ts
function getSDKVersion () : string     // "0.2.0" - the SDK owns it

const SDK_VERSION_MAJOR : i32          // 0
const SDK_VERSION_MINOR : i32          // 1
const SDK_VERSION_PATCH : i32          // 0
```

The three numbers are compile-time constants, so a branch on one costs nothing at
runtime:

```ts
if (SNEEZE.SDK_VERSION_MAJOR >= 1)
{
   // folded away entirely when the condition is false
}
```

### Instance

See SneezeSDK `docs/api/INSTANCE.md`. Subclass `INSTANCE` and override any subset;
each has a default no-op in the base class. Register with `Instance_Register`.

```ts
abstract class INSTANCE
{
   Init     () : void
   Open     (pHost: HOST) : void
   Close    (pHost: HOST) : void
   Shutdown () : void

   Timer    (pHost: HOST, twTimerIx: u64, qwParam: u64) : void
   Request  (pHost: HOST, pRequest: REQUEST, bSuccess: bool) : void

   Socket_Opened   (pHost: HOST, pSocket: SOCKET) : void
   Socket_Received (pHost: HOST, pSocket: SOCKET, bBinary: bool, nSize: i32) : void
   Socket_Failed   (pHost: HOST, pSocket: SOCKET) : void
   Socket_Closed   (pHost: HOST, pSocket: SOCKET, wCode: i32, bClean: bool) : void
}

function Instance_Register (pInstance: INSTANCE) : void
```

The five asynchronous hooks arrive on the engine thread that drives the module,
one at a time per fabric. `Request` fires once per sent request; the four
`Socket_*` hooks mirror the browser's `open` / `message` / `error` / `close`
events.

### Console

See SneezeSDK `docs/api/CONSOLE.md`. Reached via `pHost.Console ()`.

```ts
Log             (sText: string) : void
Debug           (sText: string) : void
Info            (sText: string) : void
Warn            (sText: string) : void
Error           (sText: string) : void
Group           (sText: string) : void
Group_Collapsed (sText: string) : void
Count           (sText: string) : void
Count_Reset     (sText: string) : void
Time            (sText: string) : void
Time_End        (sText: string) : void
Time_Log        (sText: string) : void
Assert          (bCondition: bool, sText: string) : void
Group_End       () : void
```

### Storage

See SneezeSDK `docs/api/STORAGE.md`. Reached via `pHost.Storage ()`. `eScope`
is `eSNEEZE_ABI_SILO_SCOPE`. An empty path (`""`) addresses the scope's whole root
document.

```ts
Has    (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
Get    (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : string | null
Set    (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string, sJson: string) : bool
Remove (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
```

### Data

See SneezeSDK `docs/api/DATA.md`. Reached via `pHost.Data ()`. The immutable
analog of storage: `Has` and `Get` only, no scope.

```ts
Has (sPath: string) : bool
Get (sPath: string) : string | null
```

### Services

See SneezeSDK `docs/api/SERVICES.md`. Reached via `pHost.Services ()`. Keyed by
service name; `Get` returns the named service's whole JSON object as text (or
`null` when the fabric declares no such service), which the guest parses itself.

```ts
Has (sName: string) : bool
Get (sName: string) : string | null
```

### Map-object builder

See SneezeSDK `docs/api/MAPOBJECT.md`. A class factory allocates a builder; fill
it with the setters, hand it to `Fabric.Node_Root` / `Fabric.Node_Open`.
`dwColor` is `0xRRGGBB`, packed into `fColor`'s bits.

```ts
static New         (wClass: u16) : SNEEZE_ABI_MAPOBJECT
static Root        () : SNEEZE_ABI_MAPOBJECT
static Celestial   () : SNEEZE_ABI_MAPOBJECT
static Terrestrial () : SNEEZE_ABI_MAPOBJECT
static Physical    () : SNEEZE_ABI_MAPOBJECT
static Panel       () : SNEEZE_ABI_MAPOBJECT
static Light       () : SNEEZE_ABI_MAPOBJECT

Parent     (wClass: u16, twObjectIx: u64) : SNEEZE_ABI_MAPOBJECT
ObjectIx   (twObjectIx: u64) : SNEEZE_ABI_MAPOBJECT
Name       (sName: string) : SNEEZE_ABI_MAPOBJECT
Reference  (sReference: string) : SNEEZE_ABI_MAPOBJECT
Type       (bType: u8) : SNEEZE_ABI_MAPOBJECT
Subtype    (bSubtype: u8) : SNEEZE_ABI_MAPOBJECT
Position   (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
Rotation   (dX: f64, dY: f64, dZ: f64, dW: f64) : SNEEZE_ABI_MAPOBJECT
Scale      (dScale: f64) : SNEEZE_ABI_MAPOBJECT
Scale_Axes (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
Bound      (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
Orbit      (dA: f64, dB: f64, tmPeriod: i64, tmOrigin: i64) : SNEEZE_ABI_MAPOBJECT
Properties_Celestial (fMass: f32, fGravity: f32, dwColor: u32, fBrightness: f32, fReflectivity: f32) : SNEEZE_ABI_MAPOBJECT
Properties_Light     (fOpeningAngle: f32, fFalloffAngle: f32, dwColor: u32, fBrightness: f32) : SNEEZE_ABI_MAPOBJECT
```

### Map-service builder

See SneezeSDK `docs/api/FABRIC.md`. A 592-byte builder describing the map service
a fabric's nodes come from, handed to `Fabric.Node_Map_Service`.

```ts
static New () : MAP_SERVICE

Namespace (sNamespace: string) : MAP_SERVICE
Service   (sService: string) : MAP_SERVICE
Connect   (sConnect: string) : MAP_SERVICE
RootUrl   (sRootUrl: string) : MAP_SERVICE
Auth      (bAuth: bool) : MAP_SERVICE
Class     (wClass: u16) : MAP_SERVICE
ObjectIx  (twObjectIx: u64) : MAP_SERVICE
```

### Fabric

See SneezeSDK `docs/api/FABRIC.md`. Reached via `pHost.Fabric ()`. The node-tree
API. Connecting the fabric to a map service (either `Node_Map_Service` call) and
building nodes by hand are **mutually exclusive**: once the browser owns the
mapping, the guest no longer mutates that fabric's nodes.

```ts
Node_Map_Service    (pService: MAP_SERVICE) : bool
Node_Map_Service_Ex (sName: string) : bool
Node_Map_Data       (sPath: string) : NODE
Node_Root           (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
Node_Open           (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
Node_Close          (pNode: NODE) : bool
```

`pHost.Scene ()` still exists as an empty scaffold for the scene-wide ambient,
directional, and background calls; it carries no node methods.

### Node

See SneezeSDK `docs/api/NODE.md`. `Class` / `ObjectIx` / `IsValid` are pure
guest-side reads of the handle (`IsValid` is `false` only when the creating call
failed).

```ts
Position   (dX: f64, dY: f64, dZ: f64) : void
Rotation   (dX: f64, dY: f64, dZ: f64, dW: f64) : void
Scale      (dScale: f64) : void
Scale_Axes (dX: f64, dY: f64, dZ: f64) : void
Bound      (dX: f64, dY: f64, dZ: f64) : void
Name       (sName: string) : void
Resource   (sUrl: string) : void
Panel      (sRml: string) : void

Composed () : u64
Class    () : u16
ObjectIx () : u64
IsValid  () : bool
```

### Moment

See SneezeSDK `docs/api/MOMENT.md`. A 44-byte guest-resident struct held by value.
A zeroed MOMENT (`IsValid == false`) is the invalid sentinel.

```ts
static Null       () : MOMENT
static From_Time  (tm: i64) : MOMENT
static From_Date  (dt: i64) : MOMENT
static From_Parts (nYear: i32, nMonth: i32, nDay: i32, nHour: i32, nMinute: i32, nSecond: i32, eZone: eSNEEZE_ABI_CHRONO_ZONE) : MOMENT
static Parse      (sText: string, eZone: eSNEEZE_ABI_CHRONO_ZONE) : MOMENT

IsValid     () : bool
Time        () : i64
Date        () : i64
Zone_Offset () : i32
// ... Year/Month/Day/Hour/Minute/Second/Milli/Tick and UTC/local mutators ...
String_Iso  () : string
Json        () : string
Format      (eZone: eSNEEZE_ABI_CHRONO_ZONE, sSpec: string) : string
String      () : string
String_Utc  () : string
```

### Chrono

See SneezeSDK `docs/api/CHRONO.md`. Reached via `pHost.Chrono ()`. Bare scalars
skip the struct; `Now` fills a fresh MOMENT.

```ts
Time () : i64
Date () : i64
Now  () : MOMENT
```

### Performance

See SneezeSDK `docs/api/PERFORMANCE.md`. Reached via `pHost.Performance ()`.

```ts
Now    () : i64
Origin () : MOMENT
```

### Timer

See SneezeSDK `docs/api/TIMER.md`. Reached via `pHost.Timer ()`. Both arming
calls return a `twTimerIx` (0 = failure) and echo `qwParam` on the fire delivered
to `INSTANCE.Timer`.

```ts
Set      (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
Interval (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
Clear    (twTimerIx: u64) : bool
```

### Network

See SneezeSDK `docs/api/NETWORK.md`. Reached via `pHost.Network ()`. Opens the two
kinds of network object. A request URL may be relative to the fabric; a socket URL
must be absolute (`ws://` or `wss://`). The `_Ex` opens add an integrity hash and
an offered subprotocol respectively. A failed open returns an invalid handle
(`IsValid () == false`), never null.

```ts
Request_Open    (eVerb: eSNEEZE_ABI_REQUEST_VERB, sUrl: string) : REQUEST
Request_Open_Ex (eVerb: eSNEEZE_ABI_REQUEST_VERB, sUrl: string, sIntegrity: string) : REQUEST
Socket_Open     (sUrl: string) : SOCKET
Socket_Open_Ex  (sUrl: string, sProtocol: string) : SOCKET
```

### Request

See SneezeSDK `docs/api/REQUEST.md`. One HTTP exchange: open it, configure it,
send it, read the response from `INSTANCE.Request`, close it. A `GET` is served
from the browser cache when it can be; every other verb bypasses the cache. The
response getters are meaningful only after the callback.

```ts
Header_Set  (sName: string, sValue: string) : bool
Timeout_Set (nMilli: i32) : bool
Send        () : bool
Send_Text   (sText: string) : bool
Send_Bytes  (aByte: Uint8Array) : bool
Abort       () : bool
Close       () : bool

State        () : eSNEEZE_ABI_REQUEST_STATE
Status       () : i32
Size         () : i64
IsCached     () : bool
Status_Text  () : string
Url          () : string
Header       (sName: string) : string
Header_All   () : string
Content_Type () : string
Error        () : string
Text         () : string
Body         () : Uint8Array

Index   () : u64
IsValid () : bool
```

### Socket

See SneezeSDK `docs/api/SOCKET.md`. One WebSocket connection. Sends before
`INSTANCE.Socket_Opened` are refused. `Socket_Received` reports that a message is
waiting; take it off the receive queue with `Recv_Text` or `Recv`. `Close` starts
the closing handshake and the handle stays readable afterwards - `Free` releases
it.

```ts
Send_Text  (sText: string) : bool
Send_Bytes (aByte: Uint8Array) : bool
Close      () : bool
Close_Ex   (wCode: i32, sReason: string) : bool
Free       () : bool

State    () : eSNEEZE_ABI_SOCKET_STATE
Buffered () : i64
Url      () : string
Protocol () : string
Error    () : string
Recv_Text () : string
Recv      () : Uint8Array

Index   () : u64
IsValid () : bool
```

### Snapshot views

See SneezeSDK `docs/api/SNAPSHOT.md`. Parsed once, privately, before `Open`
runs. Reached via `pHost.Location ()`, `pHost.Resource ()`, and the other
`pHost.*` snapshot getters. A missing field yields an empty string.

```ts
// LOCATION - see docs/api/LOCATION.md
Href     () : string
Protocol () : string
Host     () : string
Pathname () : string
Origin   () : string

// RESOURCE - see docs/api/RESOURCE.md
Id   () : u64
Name () : string

// CONTAINER - see docs/api/CONTAINER.md
Name                () : string
Organization        () : string
Trust               () : i32
DisplayName         () : string
DisplayOrganization () : string
// ... Persona, PersonaHash, Fingerprint ...

// SIGNATURE, AGENT, MODULE - see docs/api/*.md
```

---

## Rebuilding After Code Changes

There is no incremental build and no build cache beyond `node_modules`. Every build
is a single `asc` invocation that compiles the SDK sources pulled in by your
module's imports plus your module entry. A full rebuild takes seconds, so re-run
the [Quick Start](#quick-start) command whenever any of these change:

- your module source (`examples/as_stool/src/module.ts` or your own)
- any SDK source under `assembly/`
- `asconfig.json`
- the mirrored constants in `assembly/abi.ts` (after updating from `sneeze_abi.h`)
- `VERSION`, for an `npm run build:*` build - the number is baked into the
  `.wasm`, so `getSDKVersion` keeps reporting the old one until you rebuild

**Always redeploy after rebuilding.** A stale `.wasm` on the CDN is
indistinguishable from a code bug at load time.

---

## Versioning

Two versions travel with a module, on separate axes:

| Version | Declared in | Meaning | Moves when |
|---------|-------------|---------|------------|
| `SDK_VERSION_*` | `VERSION` (this repo), mirrored by `assembly/version.ts` | The release version of this AssemblyScript binding | This SDK cuts a release |
| `SNEEZE_ABI_VERSION` | `assembly/abi.ts` (mirrors `sneeze_abi.h`) | The wire-framing version | The packet format breaks - never for adding a method |

### Reading it

```ts
import * as SNEEZE from "../../../assembly/index";

class MY_MODULE extends SNEEZE.INSTANCE
{
   Open (pHost: SNEEZE.HOST) : void
   {
      pHost.Console ().Log (SNEEZE.getSDKVersion ());   // "0.2.0"

      if (SNEEZE.SDK_VERSION_MAJOR >= 1)
      {
         // a compile-time branch on the SDK release
      }
   }
}
```

`getSDKVersion` composes the string from the three numbers, and the SDK owns it -
there is nothing to free.

### Setting it

The `VERSION` file at the repo root is the human-facing source of truth
(currently `0.2.0`), and the defaults in `assembly/version.ts` mirror it. **Bump
both together when you cut a release.** Two files rather than one is a deliberate
trade, the same one `sneeze_version.h` makes in the C and C++ ports: the numbers
are committed in source, so the bare `asc` commands in
[Quick Start](#quick-start) compile with no configure step and no generated file.
Nothing silently drifts - every build, and `npm run version:print`, warns when
`assembly/version.ts` or `package.json` disagrees with `VERSION`:

```bash
npm run version:print   # print what a build would carry, and any drift
```

`asc` has no `-D`. It introduces an integer constant with `--use`, which is how
any build overrides the numbers:

```bash
npx asc src/module.ts --config ../../asconfig.json --target as_stool --use SNEEZE_SDK_VERSION_MAJOR=1 --use SNEEZE_SDK_VERSION_MINOR=2 --use SNEEZE_SDK_VERSION_PATCH=0
```

Every `npm run build:*` script does that for you. They run through
`scripts/build.mjs`, which reads `VERSION` and passes the three numbers to `asc`,
so an npm build carries what the file says even if the committed defaults have
drifted from it:

```bash
npm run build:as_stool  # build with VERSION's numbers injected
```

CI can inject a version without editing any file by setting
`SNEEZE_SDK_VERSION`, which wins over `VERSION`:

```bash
SNEEZE_SDK_VERSION=1.2.0 npm run build:as_stool          # bash
```

```powershell
$env:SNEEZE_SDK_VERSION = "1.2.0"; npm run build:as_stool
```

Prefer that over `npm run build:as_stool -- --use ...`: npm does not forward
flags intact on every shell (PowerShell drops the `--use` and leaves the value
behind as a stray file name). The `--use` form belongs on a direct `asc` call.

`--use` carries integers only, so there is no version string to inject: a label
the three numbers cannot spell (`1.2.0-rc1`) is the one thing this port cannot
carry, where the C and C# ports can override their string directly.

---

## Keeping the ABI in sync

This SDK mirrors `sneeze_abi.h` from the sibling **SneezeSDK** repository in
`assembly/abi.ts`. The two repositories move together, so keep them on the same
branch (normally `main`).

**The workflow after pulling either repo:**

```bash
cd ../SneezeSDK   && git pull origin main
cd ../SneezeSDK_AS && git pull origin main
```

Verify the sibling header is present:

```bash
test -f ../SneezeSDK/include/sneeze_abi.h && echo "sneeze_abi.h present"
```

When the ABI adds a new `wMethod` number or struct field, update `assembly/abi.ts`
(and any affected SDK source) to match. A drifted mirror produces wrong wire
packets at runtime rather than a compile error - treat ABI pulls as a required
review step, not an optional one.

---

## How the Build Works

If you just want to build a module, [Quick Start](#quick-start) is all you need.
This section is for when something breaks.

### One compile, one entry file

There is no CMake project and no static library. A single `asc` invocation
compiles:

1. **The SDK sources** under `assembly/` - pulled in by `import` from your module
   entry (`abi`, `ffi`, `json`, `snapshot`, `mapobject`, `objects`, `moment`,
   `version`, `index`).
2. **Your module entry** - the one file that subclasses `INSTANCE`, calls
   `Instance_Register`, and exports the seven ABI wrappers.

The module entry for the example is `examples/as_stool/src/module.ts`, which
imports `../../../assembly/index`.

### The moving parts

- **`assembly/abi.ts`** - the ABI mirror: `wType` / `wMethod` numbers, enums,
  OBJECTIX helpers. Keep in lockstep with `sneeze_abi.h`.
- **`assembly/ffi.ts`** - the single host import (`Sneeze.Call`) and the `PACKET`
  writer. Builds an 8-byte header plus little-endian scalar fields; strings and
  blobs travel as `(offset, length)` pairs into guest memory.
- **`assembly/objects.ts`** - the typed subsystem surface (`HOST`, `CONSOLE`,
  `STORAGE`, `DATA`, `SERVICES`, `FABRIC`, `NODE`, `CHRONO`, `PERFORMANCE`,
  `TIMER`, `NETWORK`, `REQUEST`, `SOCKET`).
- **`assembly/mapobject.ts`** - the 528-byte `SNEEZE_ABI_MAPOBJECT` wire struct
  and its fluent builder.
- **`assembly/mapservice.ts`** - the 592-byte `MAP_SERVICE` wire struct and its
  fluent builder.
- **`assembly/moment.ts`** - the `MOMENT` struct plus host-fill/setter paths.
- **`assembly/snapshot.ts`** - parses the Open snapshot JSON once, privately,
  into an owned store before `Open` runs.
- **`assembly/json.ts`** - a tiny dependency-free JSON reader used only by the
  snapshot parser.
- **`assembly/version.ts`** - `SDK_VERSION_*` and `getSDKVersion`, defaulting to
  what `VERSION` says and overridable per build. See [Versioning](#versioning).
- **`assembly/index.ts`** - `INSTANCE`, `Instance_Register`, the seven raw ABI
  export implementations, `Alloc`/`Free`, and the `Notify` event decoder.

### Runtime initialization

AssemblyScript emits a **reactor** module: it has no `main`. The engine drives
the module only through the seven lifecycle exports. `Instance_Register` runs
during module start (before any export), so the registered `INSTANCE` is in
place by `Init`.

At `-O3`, if `Init` and `Shutdown` on your `INSTANCE` are both empty no-ops, the
compiler may alias the `Shutdown` export to `Init`. Give `Shutdown` a distinct
body (the example calls `memory.size ()`) so both exports remain separate.

---

## Directory Layout

```
SneezeSDK_AS/
+-- README.md
+-- LICENSE                     Apache 2.0
+-- VERSION                     SDK release version - source of truth (see Versioning)
+-- package.json                npm scripts and the assemblyscript dev dependency
+-- asconfig.json               asc targets (debug, release, test, as_stool)
+-- scripts/
|   +-- build.mjs               asc wrapper behind npm run build:*; injects VERSION
|   +-- version.mjs             Reads VERSION; reports drift (npm run version:print)
+-- assembly/                   SDK implementation (all compiled into every module)
|   +-- abi.ts                  ABI mirror (keep in sync with sneeze_abi.h)
|   +-- ffi.ts                  Sneeze.Call import + packet writer
|   +-- json.ts                 Minimal JSON reader (private; snapshot parsing only)
|   +-- snapshot.ts             Open-snapshot parse + typed views
|   +-- mapobject.ts            528-byte MAPOBJECT wire struct + builder
|   +-- mapservice.ts           592-byte MAP_SERVICE wire struct + builder
|   +-- objects.ts              HOST / CONSOLE / STORAGE / DATA / FABRIC / NODE / NETWORK / ...
|   +-- moment.ts               MOMENT / CHRONO / PERFORMANCE / TIMER surfaces
|   +-- version.ts              SDK_VERSION_* + getSDKVersion, mirroring VERSION
|   +-- index.ts                INSTANCE, registration, Alloc/Free/Notify, lifecycle
+-- test/                       Wire-format regression (npm test)
+-- examples/
    +-- as_stool/               The "single stool" fabric - smallest complete example
        +-- aswasm.json         The fabric (the scene, as data)
        +-- src/module.ts       The guest module source
        +-- assets/Stool.glb    The 3D model
        |
        |   --- Generated at build time ---
        +-- wasm/
            +-- module_as.wasm  The compiled module
```

The sibling **SneezeSDK** repository (not shown above, and not a submodule of
this one) should sit in the same parent directory when verifying or updating the
ABI mirror. See [SneezeSDK (ABI header)](#sneezesdk-abi-header).

---

## Dependencies

| Dependency | Ref | Repository | Purpose |
|------------|-----|------------|---------|
| assemblyscript | `^0.27.0` in `package.json` | [AssemblyScript/assemblyscript](https://github.com/AssemblyScript/assemblyscript) | The `asc` compiler. Build-time only; installed by `npm install`. |
| SneezeSDK | `main` (branch) | [MetaversalCorp/SneezeSDK](https://github.com/MetaversalCorp/SneezeSDK) | The canonical ABI header `sneeze_abi.h` - mirrored in `assembly/abi.ts`. Not compiled directly; cloned as a **sibling directory** for sync and review. |

The one **runtime** dependency is the host itself: the module imports
`Sneeze.Call`, which the Sneeze engine supplies at instantiation.

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---------|-------------|-----|
| `npm error could not determine executable to run` when calling `npx asc` | `npm install` never ran at the repo root, so `node_modules/.bin/asc` is missing | `cd <path-to-SneezeSDK_AS>` then `npm install`. Retry from `examples/as_stool`. |
| `npx asc` fails on macOS with Windows paths (`src\module.ts`) | Backslashes are Windows-only | Use forward slashes: `src/module.ts`, `../../asconfig.json`. |
| `asc: command not found` outside `npx` | `asc` is not on PATH globally | Always use `npx asc` after `npm install`, or `npm run build:as_stool` from the repo root. |
| `Unknown target "as_stool"` | Typo in `--target` or stale `asconfig.json` | Use `--target as_stool` and confirm the target exists in `asconfig.json`. |
| `env.abort` import in the built module | `--use abort=` missing | Set `"use": ["abort="]` in `asconfig.json` (already there for `as_stool`). |
| `getSDKVersion` reports a stale version | A bare `asc` build injects nothing and falls back to the defaults in `assembly/version.ts` | Build with `npm run build:as_stool`, or pass `--use SNEEZE_SDK_VERSION_MAJOR=` / `_MINOR=` / `_PATCH=`. Run `npm run version:print` to see the drift. See [Versioning](#versioning). |
| Engine logs `Failed to load WASM` / missing `Sneeze.Call` | Wrong import surface or stale artifact | Rebuild with current SDK; verify with `wasm-objdump -x`. See [Verifying the Build](#verifying-the-build). |
| Black screen instead of the model | The fabric loaded a module that creates no geometry | Only modules calling `Fabric.Node_*` draw anything. Check `aswasm.json` points at `module_as.wasm`. |
| Module loads but the model is missing | `assets/Stool.glb` not deployed at the path the module references | `Reference` is relative to the fabric; keep `assets/` beside `aswasm.json` on the server. |
| `aswasm.json` seems to ignore a module URL | Two `sUrl` keys inside one `Modules` object - JSON keeps only the last | Use one object per module in the `Modules` array. See [The fabric](#the-fabric). |
| PowerShell: the command splits and errors on `--config` | `^` is the `cmd` continuation character, not PowerShell's | Use the single-line PowerShell form in [Quick Start](#quick-start), or `` ` `` at the end of each line. |

---

## License

Apache License 2.0 - see `LICENSE` and the header of each source file.
