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

// The build wrapper behind every "npm run build:*". It reads VERSION, hands asc
// the three numbers as --use integer constants, and forwards every other
// argument untouched:
//
//    node scripts/build.mjs assembly/index.ts --config asconfig.json --target release
//
// This is the twin of the -D injection in the C ports' Makefile, and the reason
// an npm build reports what VERSION says even if the defaults committed in
// assembly/version.ts have drifted from it. A bare "npx asc" build - the form
// README.md documents - skips this step and falls back to those defaults.
//
// asc runs in-process here rather than as a child, so the compiler resolves the
// same way on every platform (no npx, no shell quoting) and its diagnostics
// stream straight through.

import asc from "assemblyscript/asc";

import { Version_Read, Version_Drift } from "./version.mjs";

const pVersion = Version_Read ();

for (const sWarning of Version_Drift ())
{
   console.warn (`warning: ${sWarning}`);
}

// The injected numbers lead and the caller's arguments follow, because asc keeps
// the last value given for a --use name. That order lets a caller who passes
// --use SNEEZE_SDK_VERSION_MAJOR=2 of its own win, rather than be silently
// overruled here. (Through npm, prefer SNEEZE_SDK_VERSION: "npm run" mangles
// forwarded flags on some shells.)
const pResult = await asc.main
(
   [
      "--use", `SNEEZE_SDK_VERSION_MAJOR=${pVersion.nMajor}`,
      "--use", `SNEEZE_SDK_VERSION_MINOR=${pVersion.nMinor}`,
      "--use", `SNEEZE_SDK_VERSION_PATCH=${pVersion.nPatch}`,
      ...process.argv.slice (2),
   ],
   {
      stdout: process.stdout,
      stderr: process.stderr,
   }
);

if (pResult.error)
{
   // asc has already printed the diagnostics; this is the one-line summary.
   console.error (`asc: ${pResult.error.message}`);
   process.exit (1);
}
