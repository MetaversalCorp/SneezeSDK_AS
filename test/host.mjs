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

// A mock Sneeze host. It stands in for the engine: it serves the one Call import,
// decodes each packet by (wType, wMethod) exactly as sneeze_abi.h specifies,
// answers with values the guest can check, and asserts the bytes the guest sent.
// Run after building test/assembly/index.ts - see "npm test".

import { readFileSync } from "node:fs";
import assert from "node:assert";

const kTYPE_DATA        =  1;
const kTYPE_CONSOLE     =  2;
const kTYPE_STORAGE     =  3;
const kTYPE_SCENE       =  6;
const kTYPE_NODE        =  8;
const kTYPE_CHRONO      =  9;
const kTYPE_PERFORMANCE = 10;
const kTYPE_TIMER       = 11;

const MAPOBJECT_SIZE    = 528;
const MOMENT_SIZE       =  44;

const FABRIC_IX         = 42n;
const NODE_COMPOSED     = (73n << 48n) | 5n;
const TIMER_IX          = 7n;

const DATA_VALUE        = '"' + "H".repeat (300) + '"';      // longer than the 256-byte probe, to force the exact re-read

const SNAPSHOT =
{
   Resource:
   {
      qwResource: "1234567890123456789",
      sName:      "Stool",
      sReference: "https://cdn.rp1.com/assets/stool.glb",
   },
   Container:
   {
      sContainer:        "Lobby",
      sOrganization:     "RP1",
      sOrganizationHash: "a1b2c3",
      sPersona:          "David",
      sPersonaHash:      "d4e5f6",
      sFingerprint:      "SHA256:abcdef",
      eTrust:            4,
   },
   Signature:
   {
      sAlgorithm:      "ed25519",
      bSignatureValid: true,
      bChainTrusted:   true,
      bChainExpired:   false,
   },
   Agent:
   {
      sBrowser_Name:    "Sneeze",
      sBrowser_Version: "1.0",
      sEngine_Name:     "Artemis",
      sEngine_Version:  "2.0",
      sPlatform:        "Windows",
      sLanguage:        "en-US",
   },
   Services:
   [
      { sName: "Chat", sType: "ws", sEndpoint: "wss://chat.rp1.com", aModules: ["chat.wasm", "emoji.wasm"] },
   ],
   Modules:
   [
      { sUrl: "https://cdn.rp1.com/chat.wasm", sHash: "sha384-xyz" },
   ],
};

const aLog    = [];
const aPacket = [];

let pMemory = null;

function View ()
{
   return new DataView (pMemory.buffer);
}

function Text_Read (nOffset, nLength)
{
   return new TextDecoder ().decode (new Uint8Array (pMemory.buffer, nOffset, nLength));
}

function Text_Write (sText, nOffset, nLength)
{
   const aByte  = new TextEncoder ().encode (sText);
   const nCount = Math.min (aByte.length, nLength);

   new Uint8Array (pMemory.buffer, nOffset, nCount).set (aByte.subarray (0, nCount));

   return aByte.length;
}

// Fills a guest MOMENT the way the engine would: both scalars, both civil
// breakdowns, and the zone offset. 2026-08-04 23:36:51.5 UTC, local UTC-7.
function Moment_Write (nOffset)
{
   const pView = View ();

   const Civil = (nBase, nYear, nMonth, nDay, nWeekday, nHour, nMinute, nSecond, nFraction) =>
   {
      pView.setInt16  (nBase,     nYear, true);
      pView.setUint8  (nBase + 2, nMonth);
      pView.setUint8  (nBase + 3, nDay);
      pView.setUint8  (nBase + 4, nWeekday);
      pView.setUint8  (nBase + 5, nHour);
      pView.setUint8  (nBase + 6, nMinute);
      pView.setUint8  (nBase + 7, nSecond);
      pView.setUint32 (nBase + 8, nFraction, true);
   };

   pView.setBigInt64 (nOffset,     13674067011n,      true);   // tm, 1/64 s since 1601
   pView.setBigInt64 (nOffset + 8, 1785886611500n,    true);   // dt, Unix ms

   Civil (nOffset + 16, 2026, 8, 4, 2, 23, 36, 51, 5000000);   // Utc
   Civil (nOffset + 28, 2026, 8, 4, 2, 16, 36, 51, 5000000);   // Local

   pView.setInt32 (nOffset + 40, -420, true);
}

function Call (nOffset, nSize)
{
   const pView   = View ();
   const wType   = pView.getUint16 (nOffset,     true);
   const wMethod = pView.getUint16 (nOffset + 2, true);
   const dwSize  = pView.getUint32 (nOffset + 4, true);

   assert.strictEqual (dwSize, nSize - 8, `header dwSize ${dwSize} does not match ${nSize - 8}`);

   let nIz = nOffset + 8;

   const Qword  = () => { const qw = pView.getBigUint64 (nIz, true); nIz += 8; return qw; };
   const Number = () => { const n  = pView.getInt32     (nIz, true); nIz += 4; return n; };
   const Double = () => { const d  = pView.getFloat64   (nIz, true); nIz += 8; return d; };
   const Block  = () => { const nAt = Number (); const nLength = Number (); return { nAt, nLength }; };
   const Text   = () => { const pBlock = Block (); return Text_Read (pBlock.nAt, pBlock.nLength); };

   const pPacket = { wType, wMethod };
   let   qwResult = 1n;

   if (wType == kTYPE_CONSOLE)
   {
      pPacket.twFabricIx = Qword ();

      if (wMethod == 6)                                        // ASSERT
      {
         pPacket.bCondition = Number ();
         pPacket.sText      = Text ();
      }
      else if (wMethod != 9)                                   // everything but GROUP_END carries a message
      {
         pPacket.sText = Text ();
      }

      if (wMethod == 1)
      {
         aLog.push (pPacket.sText);
      }
   }
   else if (wType == kTYPE_STORAGE)
   {
      pPacket.twFabricIx = Qword ();
      pPacket.eScope     = Number ();
      pPacket.sPath      = Text ();

      if (wMethod == 2)                                        // GET
      {
         const pOut = Block ();

         qwResult = BigInt (Text_Write ("4", pOut.nAt, pOut.nLength));
      }
      else if (wMethod == 3)                                   // SET
      {
         pPacket.sValue = Text ();
      }
   }
   else if (wType == kTYPE_DATA)
   {
      pPacket.twFabricIx = Qword ();
      pPacket.sPath      = Text ();

      if (wMethod == 2)                                        // GET
      {
         const pOut = Block ();

         qwResult = BigInt (Text_Write (DATA_VALUE, pOut.nAt, pOut.nLength));
      }
   }
   else if (wType == kTYPE_SCENE)
   {
      if (wMethod == 1)                                        // NODE_ROOT
      {
         pPacket.twFabricIx = Qword ();
         pPacket.pObject    = Block ();
         pPacket.aObject    = new Uint8Array (pMemory.buffer, pPacket.pObject.nAt, pPacket.pObject.nLength).slice ();
         qwResult           = NODE_COMPOSED;
      }
      else if (wMethod == 2)                                   // NODE_MAP
      {
         pPacket.twFabricIx = Qword ();
         pPacket.sPath      = Text ();
         qwResult           = NODE_COMPOSED;
      }
      else if (wMethod == 3)                                   // NODE_OPEN
      {
         pPacket.pObject = Block ();
         pPacket.aObject = new Uint8Array (pMemory.buffer, pPacket.pObject.nAt, pPacket.pObject.nLength).slice ();
         qwResult        = NODE_COMPOSED;
      }
      else if (wMethod == 4)                                   // NODE_CLOSE
      {
         pPacket.qwComposed = Qword ();
      }
   }
   else if (wType == kTYPE_NODE)
   {
      pPacket.qwComposed = Qword ();

      if (wMethod == 1  ||  wMethod == 4  ||  wMethod == 5)    // POSITION / SCALE_AXES / BOUND
      {
         pPacket.aValue = [Double (), Double (), Double ()];
      }
      else if (wMethod == 2)                                   // ROTATION
      {
         pPacket.aValue = [Double (), Double (), Double (), Double ()];
      }
      else if (wMethod == 3)                                   // SCALE
      {
         pPacket.aValue = [Double ()];
      }
      else
      {
         pPacket.sText = Text ();
      }
   }
   else if (wType == kTYPE_CHRONO)
   {
      pPacket.twFabricIx = Qword ();

      if (wMethod == 1)                                        // TIME
      {
         qwResult = 13674067011n;
      }
      else if (wMethod == 2)                                   // DATE
      {
         qwResult = 1785886611500n;
      }
      else if (wMethod == 3)                                   // NOW
      {
         const pMoment = Block ();

         assert.strictEqual (pMoment.nLength, MOMENT_SIZE, "MOMENT length");
         Moment_Write (pMoment.nAt);
      }
      else if (wMethod == 4)                                   // MOMENT
      {
         pPacket.eSource = Number ();
         pPacket.qwValue = Qword ();

         const pMoment = Block ();

         Moment_Write (pMoment.nAt);
      }
      else if (wMethod == 5)                                   // SET
      {
         pPacket.eZone     = Number ();
         pPacket.aComponent = [Number (), Number (), Number (), Number (), Number (), Number (), Number ()];

         const pMoment = Block ();

         Moment_Write (pMoment.nAt);
      }
      else if (wMethod == 6)                                   // PARSE
      {
         pPacket.eZone = Number ();
         pPacket.sText = Text ();

         const pMoment = Block ();

         Moment_Write (pMoment.nAt);
      }
      else if (wMethod == 7)                                   // FORMAT
      {
         pPacket.eZone = Number ();
         pPacket.sSpec = Text ();

         const pMoment = Block ();
         const pOut    = Block ();

         assert.strictEqual (pMoment.nLength, MOMENT_SIZE, "MOMENT length");
         qwResult = BigInt (Text_Write ("2026", pOut.nAt, pOut.nLength));
      }
   }
   else if (wType == kTYPE_PERFORMANCE)
   {
      pPacket.twFabricIx = Qword ();

      if (wMethod == 1)                                        // NOW
      {
         qwResult = 999n;
      }
      else                                                     // ORIGIN
      {
         const pMoment = Block ();

         Moment_Write (pMoment.nAt);
      }
   }
   else if (wType == kTYPE_TIMER)
   {
      pPacket.twFabricIx = Qword ();

      if (wMethod == 1)                                        // SET
      {
         pPacket.eUnit   = Number ();
         pPacket.nValue  = Number ();
         pPacket.qwParam = Qword ();
         pPacket.bRepeat = Number ();
         qwResult        = TIMER_IX;
      }
      else                                                     // CLEAR
      {
         pPacket.twTimerIx = Qword ();
      }
   }

   aPacket.push (pPacket);

   return qwResult;
}

function Packet_Find (wType, wMethod)
{
   return aPacket.filter ((pPacket) => pPacket.wType == wType  &&  pPacket.wMethod == wMethod);
}

// ---------------------------------------------------------------------------
// Run the lifecycle the engine runs: Init, then Open with the snapshot placed in
// guest memory through the Alloc handshake, then a timer Notify, then Close.
// ---------------------------------------------------------------------------

const pModule   = await WebAssembly.compile (readFileSync (new URL ("../build/test.wasm", import.meta.url)));
const pInstance = await WebAssembly.instantiate (pModule, { Sneeze: { Call } });
const pExports  = pInstance.exports;

pMemory = pExports.memory;

for (const sName of ["Init", "Open", "Close", "Shutdown", "Alloc", "Free", "Notify", "memory"])
{
   assert.ok (pExports[sName] !== undefined, `missing export ${sName}`);
}

assert.deepStrictEqual (WebAssembly.Module.imports (pModule).map ((pImport) => `${pImport.module}.${pImport.name}`), ["Sneeze.Call"], "the guest must import exactly Sneeze.Call");

pExports.Init ();

const aSnapshot  = new TextEncoder ().encode (JSON.stringify (SNAPSHOT));
const nSnapshot  = pExports.Alloc (aSnapshot.length);

new Uint8Array (pMemory.buffer, nSnapshot, aSnapshot.length).set (aSnapshot);

pExports.Open (FABRIC_IX, nSnapshot, aSnapshot.length);
pExports.Free (nSnapshot, aSnapshot.length);

// A host -> guest TIMER_FIRED packet: header + (twFabricIx, twTimerIx, qwParam).
const nNotify = pExports.Alloc (32);
const pNotify = View ();

pNotify.setUint16    (nNotify,      kTYPE_TIMER, true);
pNotify.setUint16    (nNotify +  2, 3,           true);         // FIRED
pNotify.setUint32    (nNotify +  4, 24,          true);
pNotify.setBigUint64 (nNotify +  8, FABRIC_IX,   true);
pNotify.setBigUint64 (nNotify + 16, TIMER_IX,    true);
pNotify.setBigUint64 (nNotify + 24, 0xDEADBEEFn, true);

assert.strictEqual (pExports.Notify (nNotify, 32), 0n, "Notify returns 0");
pExports.Free (nNotify, 32);

pExports.Close (FABRIC_IX);
pExports.Shutdown ();

// ---------------------------------------------------------------------------
// Assertions.
// ---------------------------------------------------------------------------

const Log_Find = (sPrefix) => aLog.find ((sLine) => sLine.startsWith (sPrefix));

// CONSOLE: the fabric handle leads every packet, and each level is its own method.
assert.strictEqual (aLog[0], "hello from wasm", "first log line");

// VERSION: what scripts/build.mjs injected reached getSDKVersion. Reads the file
// directly, so a stale default in assembly/version.ts cannot pass by agreeing
// with itself.
assert.strictEqual (Log_Find ("sdk "), `sdk ${readFileSync (new URL ("../VERSION", import.meta.url), "utf8").trim ()}`, "getSDKVersion reports the version the build injected");
assert.strictEqual (Packet_Find (kTYPE_CONSOLE, 1)[0].twFabricIx, FABRIC_IX, "console carries the fabric index");
assert.strictEqual (Packet_Find (kTYPE_CONSOLE, 6)[0].bCondition, 0, "assert condition is 0/1");
assert.strictEqual (Packet_Find (kTYPE_CONSOLE, 6)[0].sText, "assert message", "assert message");
assert.strictEqual (Packet_Find (kTYPE_CONSOLE, 9).length, 1, "group end carries no message");

// STORAGE / DATA: scope, path, value, and the probe-then-exact-re-read sizing.
assert.strictEqual (Packet_Find (kTYPE_STORAGE, 3)[0].eScope, 1, "storage scope");
assert.strictEqual (Packet_Find (kTYPE_STORAGE, 3)[0].sPath,  "seat/count", "storage path");
assert.strictEqual (Packet_Find (kTYPE_STORAGE, 3)[0].sValue, "4", "storage value");
assert.strictEqual (Packet_Find (kTYPE_STORAGE, 4)[0].sPath,  "seat/spare", "storage remove path");
assert.strictEqual (Log_Find ("storage "), "storage 4", "storage round trip");
assert.strictEqual (Packet_Find (kTYPE_DATA, 2).length, 2, "an oversized value costs one probe plus one exact read");
assert.strictEqual (Log_Find ("data "), "data " + DATA_VALUE, "data round trip past the probe buffer");

// MAPOBJECT: the 528-byte block, field by field.
const aObject = Packet_Find (kTYPE_SCENE, 1)[0].aObject;
const pObject = new DataView (aObject.buffer);

assert.strictEqual (aObject.length, MAPOBJECT_SIZE, "map object size");
assert.strictEqual (pObject.getBigUint64 (8, true) >> 48n, 73n, "physical class in the composed self");
assert.strictEqual (pObject.getBigUint64 (8, true) & 0x0000FFFFFFFFFFFFn, 0x0000FFFFFFFFFFFFn, "identity index");
assert.strictEqual (String.fromCharCode (...new Uint16Array (aObject.buffer, 24, 5)), "Stool", "UTF-16 name");
assert.strictEqual (new TextDecoder ().decode (new Uint8Array (aObject.buffer, 208, 16)), "assets/Stool.glb", "UTF-8 reference");
assert.strictEqual (pObject.getUint8 (120), 12, "type");
assert.strictEqual (pObject.getUint8 (121), 3,  "subtype");
assert.deepStrictEqual ([pObject.getFloat64 (336, true), pObject.getFloat64 (344, true), pObject.getFloat64 (352, true)], [1, 2, 3], "position");
assert.deepStrictEqual ([pObject.getFloat64 (360, true), pObject.getFloat64 (368, true), pObject.getFloat64 (376, true), pObject.getFloat64 (384, true)], [0, 0, 0, 1], "identity rotation");
assert.deepStrictEqual ([pObject.getFloat64 (392, true), pObject.getFloat64 (400, true), pObject.getFloat64 (408, true)], [2.5, 2.5, 2.5], "uniform scale");

const aLight = Packet_Find (kTYPE_SCENE, 3)[0].aObject;
const pLight = new DataView (aLight.buffer);

assert.strictEqual (pLight.getBigUint64 (0, true), (73n << 48n) | 5n, "composed parent");
assert.strictEqual (pLight.getBigUint64 (8, true), (75n << 48n) | 9n, "light class keeps its class when the index is set");
assert.strictEqual (pLight.getFloat32 (496, true), 30, "opening angle");
assert.strictEqual (pLight.getFloat32 (500, true), 45, "falloff angle");
assert.strictEqual (pLight.getUint32  (504, true), 0xFF8800, "color occupies fColor's bits");
assert.strictEqual (pLight.getFloat32 (508, true), 2, "brightness");

const aCelestial = Packet_Find (kTYPE_SCENE, 3)[1].aObject;
const pCelestial = new DataView (aCelestial.buffer);

assert.strictEqual (pCelestial.getFloat64  (432, true), 1.5,   "orbit dA");
assert.strictEqual (pCelestial.getFloat64  (440, true), 2.5,   "orbit dB");
assert.strictEqual (pCelestial.getBigInt64 (416, true), 64000n, "orbit period");
assert.strictEqual (pCelestial.getBigInt64 (424, true), 128n,  "orbit origin");
assert.deepStrictEqual ([pCelestial.getFloat64 (472, true), pCelestial.getFloat64 (480, true), pCelestial.getFloat64 (488, true)], [7, 8, 9], "bound");
assert.deepStrictEqual ([pCelestial.getFloat64 (392, true), pCelestial.getFloat64 (400, true), pCelestial.getFloat64 (408, true)], [2, 3, 4], "per-axis scale");
assert.strictEqual (pCelestial.getFloat32 (496, true), 5,   "mass");
assert.strictEqual (pCelestial.getFloat32 (500, true), Math.fround (9.8), "gravity");
assert.strictEqual (pCelestial.getUint32  (504, true), 0x00FF00, "celestial color");

// NODE: composed identity plus the scalar payloads.
assert.strictEqual (Log_Find ("node "), `node ${NODE_COMPOSED} class 73 ix 5 valid 1`, "composed decoding");
assert.deepStrictEqual (Packet_Find (kTYPE_NODE, 1)[0].aValue, [4, 5, 6], "node position");
assert.deepStrictEqual (Packet_Find (kTYPE_NODE, 2)[0].aValue, [0, 0, 0, 1], "node rotation");
assert.deepStrictEqual (Packet_Find (kTYPE_NODE, 3)[0].aValue, [3], "node scale");
assert.deepStrictEqual (Packet_Find (kTYPE_NODE, 4)[0].aValue, [1, 2, 3], "node scale axes");
assert.deepStrictEqual (Packet_Find (kTYPE_NODE, 5)[0].aValue, [10, 11, 12], "node bound");
assert.strictEqual (Packet_Find (kTYPE_NODE, 6)[0].sText, "Stool_Renamed", "node name");
assert.strictEqual (Packet_Find (kTYPE_NODE, 7)[0].sText, "assets/Stool_2.glb", "node resource");
assert.strictEqual (Packet_Find (kTYPE_NODE, 8)[0].sText, "<rml/>", "node panel");
assert.strictEqual (Packet_Find (kTYPE_SCENE, 4)[0].qwComposed, NODE_COMPOSED, "node close");
assert.strictEqual (Packet_Find (kTYPE_SCENE, 2)[0].sPath, "Data/Map", "node map path");

// CHRONO / PERFORMANCE: the host-filled MOMENT is read back locally.
assert.strictEqual (Log_Find ("time "),  "time 13674067011 date 1785886611500", "bare scalars");
assert.strictEqual (Log_Find ("iso "),   "iso 2026-08-04T23:36:51.500Z", "guest-side ISO rendering");
assert.strictEqual (Log_Find ("utc "),   "utc 2026/8/4 23:36:51 ms 500 tick 32 weekday 2", "UTC breakdown");
assert.strictEqual (Log_Find ("local "), "local 2026/8/4 16:36:51 ms 500 zone -420", "local breakdown");
assert.strictEqual (Log_Find ("scalars "), "scalars 13674067011 1785886611500 valid 1", "cached scalars");
assert.strictEqual (Log_Find ("format "), "format 2026", "host formatter");
assert.strictEqual (Log_Find ("performance "), "performance 999", "monotonic clock");

const aSet = Packet_Find (kTYPE_CHRONO, 5);

assert.deepStrictEqual (aSet[0].aComponent, [2027, 8, 4, 16, 36, 51, 5000000], "Year_Set substitutes one local component");
assert.strictEqual (aSet[0].eZone, 1, "local zone");
assert.deepStrictEqual (aSet[1].aComponent, [2026, 8, 4, 23, 36, 51, 2500000], "Milli_Utc_Set converts ms to 100 ns units");
assert.strictEqual (aSet[1].eZone, 0, "utc zone");
assert.deepStrictEqual (aSet[2].aComponent, [2026, 7, 4, 12, 30, 15, 0], "From_Parts");
assert.strictEqual (Packet_Find (kTYPE_CHRONO, 4)[0].eSource, 1, "Date_Set uses the dt source");
assert.strictEqual (Packet_Find (kTYPE_CHRONO, 4)[0].qwValue, 1000n, "Date_Set value");
assert.strictEqual (Packet_Find (kTYPE_CHRONO, 4)[1].eSource, 0, "From_Time uses the tm source");
assert.strictEqual (Packet_Find (kTYPE_CHRONO, 6)[0].sText, "2026-08-04T23:36:51Z", "parse text");

// TIMER: arm, repeat, clear, and the host -> guest fire.
assert.deepStrictEqual (Packet_Find (kTYPE_TIMER, 1)[0], { wType: kTYPE_TIMER, wMethod: 1, twFabricIx: FABRIC_IX, eUnit: 1, nValue: 250, qwParam: 0xDEADBEEFn, bRepeat: 0 }, "one-shot timer");
assert.deepStrictEqual (Packet_Find (kTYPE_TIMER, 1)[1], { wType: kTYPE_TIMER, wMethod: 1, twFabricIx: FABRIC_IX, eUnit: 0, nValue: 16, qwParam: 7n, bRepeat: 1 }, "repeating timer");
assert.strictEqual (Packet_Find (kTYPE_TIMER, 2)[0].twTimerIx, 9n, "clear by id");
assert.strictEqual (Log_Find ("timer "), "timer 7 3735928559", "the FIRED notify reaches INSTANCE::Timer");

// Snapshot: every typed view, including the two composed display names.
assert.strictEqual (Log_Find ("resource "),  "resource 1234567890123456789 Stool", "u64 id survives the decimal string");
assert.strictEqual (Log_Find ("container "), "container RP1/Lobby org RP1 trust 4 persona David fingerprint SHA256:abcdef", "container views");
assert.strictEqual (Log_Find ("signature "), "signature ed25519 110", "signature views");
assert.strictEqual (Log_Find ("agent "),     "agent Sneeze 1.0 Artemis Windows en-US", "agent views");
assert.strictEqual (Log_Find ("location "),  "location https: cdn.rp1.com /assets/stool.glb https://cdn.rp1.com", "URL split");
assert.strictEqual (Log_Find ("service "),   "service Chat ws wss://chat.rp1.com modules chat.wasm,emoji.wasm", "service list");
assert.strictEqual (Log_Find ("module "),    "module https://cdn.rp1.com/chat.wasm sha384-xyz", "module list");

// Close.
assert.strictEqual (aLog[aLog.length - 1], "closed 42", "Close receives the fabric");

console.log (`PASS - ${aPacket.length} packets, ${aLog.length} console lines, ${WebAssembly.Module.imports (pModule).length} import`);
