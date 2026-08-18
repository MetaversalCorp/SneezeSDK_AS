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

// The SDK's release version, read from the VERSION file at the repository root -
// the same source of truth the C, C++, and C# ports read from their Makefiles.
// scripts/build.mjs hands the three numbers to asc, and assembly/version.ts
// turns them into SDK_VERSION_* and getSDKVersion.
//
// Run it directly to print what a build would carry:
//
//    npm run version:print

import { readFileSync }  from "node:fs";
import { pathToFileURL } from "node:url";

const VERSION_FILE = new URL ("../VERSION", import.meta.url);
const PACKAGE_FILE = new URL ("../package.json", import.meta.url);
const SOURCE_FILE  = new URL ("../assembly/version.ts", import.meta.url);

// The version a build should carry. SNEEZE_SDK_VERSION wins over the file so CI
// can inject one without editing anything in the tree.
export function Version_Read ()
{
   const sSource  = process.env.SNEEZE_SDK_VERSION ? "SNEEZE_SDK_VERSION" : "VERSION";
   const sVersion = (process.env.SNEEZE_SDK_VERSION ?? readFileSync (VERSION_FILE, "utf8")).trim ();
   const aPart    = sVersion.split (".");

   if (aPart.length != 3  ||  aPart.some ((sPart) => !/^\d+$/.test (sPart)))
   {
      throw new Error (`${sSource} must read "major.minor.patch" as three integers, not "${sVersion}"`);
   }

   return { nMajor: Number (aPart[0]), nMinor: Number (aPart[1]), nPatch: Number (aPart[2]), sVersion, sSource };
}

// The two copies that track VERSION by hand: package.json (what npm publishes)
// and the defaults in assembly/version.ts (what a build with nothing injected
// falls back to). Drift in either one still compiles, which is why it is worth
// saying out loud at build time. Always measured against the file, never against
// an SNEEZE_SDK_VERSION override - a one-off build is not drift.
export function Version_Drift ()
{
   const aWarning  = [];
   const sVersion  = readFileSync (VERSION_FILE, "utf8").trim ();
   const sPackage  = JSON.parse (readFileSync (PACKAGE_FILE, "utf8")).version;
   const sSource   = readFileSync (SOURCE_FILE, "utf8");
   const Default   = (sName) => (sSource.match (new RegExp (`const\\s+SDK_VERSION_${sName}\\b[^;]*?:\\s*(\\d+)\\s*;`)) ?? [, "?"])[1];
   const sFallback = `${Default ("MAJOR")}.${Default ("MINOR")}.${Default ("PATCH")}`;

   if (sPackage !== sVersion)
   {
      aWarning.push (`package.json version ${sPackage} does not match VERSION ${sVersion}`);
   }

   if (sFallback !== sVersion)
   {
      aWarning.push (`assembly/version.ts defaults say ${sFallback}, VERSION says ${sVersion} - a build with nothing injected would report ${sFallback}`);
   }

   return aWarning;
}

if (process.argv[1]  &&  import.meta.url === pathToFileURL (process.argv[1]).href)
{
   const pVersion = Version_Read ();

   console.log (pVersion.sVersion);

   for (const sWarning of Version_Drift ())
   {
      console.warn (`warning: ${sWarning}`);
   }
}
