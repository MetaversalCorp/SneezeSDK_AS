// Copyright 2026 Metaversal Corporation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// version.ts - this SDK's own release version.
//
// Two versions travel with a module, on separate axes. SNEEZE_ABI_VERSION
// (abi.ts, mirroring sneeze_abi.h) versions the wire framing and moves only when
// the packet format breaks. The numbers here version this AssemblyScript binding
// and move whenever the SDK cuts a release.
//
// The VERSION file at the repository root is the human-facing source of truth,
// and the defaults below mirror it - bump both together. Two places rather than
// one is the same trade sneeze_version.h makes in the C and C++ ports: the
// numbers are committed in source, so the bare asc commands in README.md compile
// with no configure step and no generated file.
//
// asc has no -D. It introduces an integer constant with --use, which is how a
// build overrides any of the three:
//
//    npx asc ... --use SNEEZE_SDK_VERSION_MAJOR=1 --use SNEEZE_SDK_VERSION_MINOR=2
//
// Every "npm run build:*" script goes through scripts/build.mjs, which reads
// VERSION and passes the three numbers through - so an npm build carries what
// the file says even if the defaults below have drifted. isDefined resolves at
// compile time, so a build that injects nothing still compiles: each ternary
// folds to one constant and the branch not taken is never emitted.
//
// --use carries integers only, so there is no string to inject. getSDKVersion
// composes one from the three numbers, the way C derives
// SNEEZE_SDK_VERSION_STRING from its three macros. A label the numbers cannot
// spell ("1.2.0-rc1") is the one thing this port cannot carry.

export const SDK_VERSION_MAJOR                              : i32 = isDefined (SNEEZE_SDK_VERSION_MAJOR) ? SNEEZE_SDK_VERSION_MAJOR : 0;
export const SDK_VERSION_MINOR                              : i32 = isDefined (SNEEZE_SDK_VERSION_MINOR) ? SNEEZE_SDK_VERSION_MINOR : 2;
export const SDK_VERSION_PATCH                              : i32 = isDefined (SNEEZE_SDK_VERSION_PATCH) ? SNEEZE_SDK_VERSION_PATCH : 0;

// The release version this module was built against, as "major.minor.patch".
// Composed on call rather than held in a global, so a module that never asks
// pays nothing: asc drops the whole path, integer formatting included.
export function getSDKVersion () : string
{
   return SDK_VERSION_MAJOR.toString () + "." + SDK_VERSION_MINOR.toString () + "." + SDK_VERSION_PATCH.toString ();
}
