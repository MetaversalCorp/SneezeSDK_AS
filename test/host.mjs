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
const kTYPE_NETWORK     =  4;
const kTYPE_FABRIC      =  7;
const kTYPE_NODE        =  8;
const kTYPE_CHRONO      =  9;
const kTYPE_PERFORMANCE = 10;
const kTYPE_TIMER       = 11;
const kTYPE_SERVICES    = 12;

const MAPOBJECT_SIZE    = 528;
const MAP_SERVICE_SIZE  = 592;
const MOMENT_SIZE       =  44;

const FABRIC_IX         = 42n;
const NODE_COMPOSED     = (73n << 48n) | 5n;
const TIMER_IX          = 7n;
const REQUEST_IX        = 11n;
const SOCKET_IX         = 21n;

const DATA_VALUE        = '"' + "H".repeat (300) + '"';      // longer than the 256-byte probe, to force the exact re-read
const SERVICE_VALUE     = '{"sName":"Chat","sConnect":"wss://chat.rp1.com"}';
const REQUEST_BODY      = '{"seat":4}';
const REQUEST_HEADERS   = "Content-Type: application/json\r\nContent-Length: 10";
const SOCKET_TEXT       = "pong";
const SOCKET_BINARY     = new Uint8Array ([0xDE, 0xAD, 0xBE, 0xEF]);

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
   Modules:
   [
      { sUrl: "https://cdn.rp1.com/chat.wasm", sHash: "sha384-xyz" },
   ],
};

const aLog    = [];
const aPacket = [];

// The mock's own state: one handle per open (so the guest's two requests and two
// sockets are distinguishable), and the socket's receive queue, which RECV pops
// exactly as the engine's does - the head is only consumed by a read with room
// for it, so a size query leaves it in place.
const aReceive = [];

let pMemory     = null;
let nRequest    = 0;
let nSocket     = 0;
let nSocket_State = 0;                                          // CONNECTING until the OPENED notify, CLOSED after the CLOSED one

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
   return Bytes_Write (new TextEncoder ().encode (sText), nOffset, nLength);
}

// The block-return convention: write min(size, nOutLen) bytes and answer with the
// full size needed, so a zero-length buffer is a size query and writes nothing.
function Bytes_Write (aByte, nOffset, nLength)
{
   const nCount = Math.min (aByte.length, nLength);

   if (nCount > 0)
   {
      new Uint8Array (pMemory.buffer, nOffset, nCount).set (aByte.subarray (0, nCount));
   }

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
   else if (wType == kTYPE_SERVICES)
   {
      pPacket.twFabricIx = Qword ();
      pPacket.sName      = Text ();

      if (wMethod == 2)                                        // GET
      {
         const pOut = Block ();

         qwResult = BigInt (Text_Write (SERVICE_VALUE, pOut.nAt, pOut.nLength));
      }
   }
   else if (wType == kTYPE_FABRIC)
   {
      if (wMethod == 1)                                        // NODE_MAP_SERVICE
      {
         pPacket.twFabricIx = Qword ();
         pPacket.pService   = Block ();
         pPacket.aService   = new Uint8Array (pMemory.buffer, pPacket.pService.nAt, pPacket.pService.nLength).slice ();
      }
      else if (wMethod == 2)                                   // NODE_MAP_SERVICE_EX
      {
         pPacket.twFabricIx = Qword ();
         pPacket.sName      = Text ();
      }
      else if (wMethod == 3)                                   // NODE_MAP_DATA
      {
         pPacket.twFabricIx = Qword ();
         pPacket.sPath      = Text ();
         qwResult           = NODE_COMPOSED;
      }
      else if (wMethod == 4)                                   // NODE_ROOT
      {
         pPacket.twFabricIx = Qword ();
         pPacket.pObject    = Block ();
         pPacket.aObject    = new Uint8Array (pMemory.buffer, pPacket.pObject.nAt, pPacket.pObject.nLength).slice ();
         qwResult           = NODE_COMPOSED;
      }
      else if (wMethod == 5)                                   // NODE_OPEN
      {
         pPacket.pObject = Block ();
         pPacket.aObject = new Uint8Array (pMemory.buffer, pPacket.pObject.nAt, pPacket.pObject.nLength).slice ();
         qwResult        = NODE_COMPOSED;
      }
      else if (wMethod == 6)                                   // NODE_CLOSE
      {
         pPacket.qwComposed = Qword ();
      }
   }
   else if (wType == kTYPE_NETWORK)
   {
      qwResult = Network (pPacket, wMethod, Qword, Number, Block, Text);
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

// NETWORK is the one subsystem whose methods do not share a leading shape: the
// two OPEN calls carry the fabric and return a fresh handle, and everything after
// carries that handle instead. Sends are refused until the socket is open, and
// RECV pops the queue only for a read with room for the message, both of which
// the guest's logs then show.
function Network (pPacket, wMethod, Qword, Number, Block, Text)
{
   let qwResult = 1n;

   if (wMethod == 1)                                           // REQUEST_OPEN
   {
      pPacket.twFabricIx = Qword ();
      pPacket.eVerb      = Number ();
      pPacket.sUrl       = Text ();
      pPacket.sIntegrity = Text ();
      qwResult           = REQUEST_IX + BigInt (nRequest++);
   }
   else if (wMethod == 30)                                     // SOCKET_OPEN
   {
      pPacket.twFabricIx = Qword ();
      pPacket.sUrl       = Text ();
      pPacket.sProtocol  = Text ();
      qwResult           = SOCKET_IX + BigInt (nSocket++);
   }
   else
   {
      pPacket.twHandle = Qword ();

      switch (wMethod)
      {
         case 2:                                               // REQUEST_HEADER_SET
            pPacket.sName  = Text ();
            pPacket.sValue = Text ();
            break;

         case 3:                                               // REQUEST_TIMEOUT_SET
            pPacket.nMilli = Number ();
            break;

         case 4:                                               // REQUEST_SEND
         {
            const pBody = Block ();

            pPacket.sBody = pBody.nLength > 0 ? Text_Read (pBody.nAt, pBody.nLength) : "";
            break;
         }

         case 5:                                               // REQUEST_ABORT
         case 6:                                               // REQUEST_CLOSE
            break;

         case 7:  qwResult = 2n;   break;                      // REQUEST_STATE - COMPLETE
         case 8:  qwResult = 200n; break;                      // REQUEST_STATUS
         case 14: qwResult = BigInt (REQUEST_BODY.length); break;  // REQUEST_SIZE
         case 17: qwResult = 1n;   break;                      // REQUEST_IS_CACHED

         case 9:  qwResult = BigInt (Text_Write ("OK", ...Out (Block ()))); break;                              // REQUEST_STATUS_TEXT
         case 10: qwResult = BigInt (Text_Write ("https://cdn.rp1.com/api/state", ...Out (Block ()))); break;    // REQUEST_URL
         case 12: qwResult = BigInt (Text_Write (REQUEST_HEADERS, ...Out (Block ()))); break;                    // REQUEST_HEADER_ALL
         case 13: qwResult = BigInt (Text_Write (REQUEST_BODY, ...Out (Block ()))); break;                       // REQUEST_BODY
         case 15: qwResult = BigInt (Text_Write ("application/json", ...Out (Block ()))); break;                  // REQUEST_CONTENT_TYPE
         case 16: qwResult = BigInt (Text_Write ("", ...Out (Block ()))); break;                                 // REQUEST_ERROR - empty on success

         case 11:                                              // REQUEST_HEADER_GET
            pPacket.sName = Text ();
            qwResult      = BigInt (Text_Write (String (REQUEST_BODY.length), ...Out (Block ())));
            break;

         case 31:                                              // SOCKET_SEND_TEXT
         {
            const pFrame = Block ();

            pPacket.sFrame = Text_Read (pFrame.nAt, pFrame.nLength);
            qwResult       = nSocket_State == 1 ? 1n : 0n;
            break;
         }

         case 32:                                              // SOCKET_SEND_BINARY
         {
            const pFrame = Block ();

            pPacket.aFrame = new Uint8Array (pMemory.buffer, pFrame.nAt, pFrame.nLength).slice ();
            qwResult       = nSocket_State == 1 ? 1n : 0n;
            break;
         }

         case 33:                                              // SOCKET_CLOSE
            pPacket.wCode   = Number ();
            pPacket.sReason = Text ();
            break;

         case 34: qwResult = BigInt (nSocket_State); break;     // SOCKET_STATE
         case 35: qwResult = 0n; break;                         // SOCKET_BUFFERED
         case 44: break;                                        // SOCKET_FREE

         case 36: qwResult = BigInt (Text_Write ("testapi.v1", ...Out (Block ()))); break;                        // SOCKET_PROTOCOL
         case 37: qwResult = BigInt (Text_Write ("wss://echo.rp1.com/socket", ...Out (Block ()))); break;         // SOCKET_URL
         case 39: qwResult = BigInt (Text_Write ("handshake failed", ...Out (Block ()))); break;                  // SOCKET_ERROR

         case 38:                                               // SOCKET_RECV
         {
            const pOut = Block ();

            if (aReceive.length == 0)
            {
               qwResult = 0n;
            }
            else if (pOut.nLength < aReceive[0].length)
            {
               qwResult = BigInt (aReceive[0].length);          // a query, or a buffer too small: leave it queued
            }
            else
            {
               qwResult = BigInt (Bytes_Write (aReceive.shift (), pOut.nAt, pOut.nLength));
            }

            break;
         }
      }
   }

   return qwResult;
}

// Spreads a block into Text_Write's (nOffset, nLength) pair.
function Out (pBlock)
{
   return [pBlock.nAt, pBlock.nLength];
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

// Every NETWORK event is four qwords wide: the fabric, the handle, and two
// event-specific values. Sends one and hands it to the guest.
function Notify_Network (wMethod, twHandle, qwA, qwB)
{
   const nAt    = pExports.Alloc (40);
   const pEvent = View ();

   pEvent.setUint16    (nAt,      kTYPE_NETWORK, true);
   pEvent.setUint16    (nAt +  2, wMethod,       true);
   pEvent.setUint32    (nAt +  4, 32,            true);
   pEvent.setBigUint64 (nAt +  8, FABRIC_IX,     true);
   pEvent.setBigUint64 (nAt + 16, twHandle,      true);
   pEvent.setBigUint64 (nAt + 24, qwA,           true);
   pEvent.setBigUint64 (nAt + 32, qwB,           true);

   assert.strictEqual (pExports.Notify (nAt, 40), 0n, "Notify returns 0");
   pExports.Free (nAt, 40);
}

// The GET completes, then the socket runs its whole life: it opens (which is what
// lets a send through), echoes one text and one binary message, and closes. The
// second socket only ever fails.
Notify_Network (18, REQUEST_IX, 1n, 0n);                        // REQUEST_COMPLETED

nSocket_State = 1;                                              // OPEN
Notify_Network (40, SOCKET_IX, 0n, 0n);                         // SOCKET_OPENED

aReceive.push (new TextEncoder ().encode (SOCKET_TEXT));
Notify_Network (41, SOCKET_IX, 0n, BigInt (SOCKET_TEXT.length)); // SOCKET_RECEIVED - text

aReceive.push (SOCKET_BINARY);
Notify_Network (41, SOCKET_IX, 1n, BigInt (SOCKET_BINARY.length)); // SOCKET_RECEIVED - binary

Notify_Network (42, SOCKET_IX + 1n, 0n, 0n);                    // SOCKET_FAILED

nSocket_State = 3;                                              // CLOSED
Notify_Network (43, SOCKET_IX, 1000n, 1n);                      // SOCKET_CLOSED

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

// SERVICES: named lookups, served on demand rather than pushed in the snapshot.
assert.strictEqual (Packet_Find (kTYPE_SERVICES, 1)[0].sName, "Chat", "services has name");
assert.strictEqual (Packet_Find (kTYPE_SERVICES, 2)[0].sName, "Chat", "services get name");
assert.strictEqual (Log_Find ("services "), "services " + SERVICE_VALUE, "the service object arrives as text");

// MAPOBJECT: the 528-byte block, field by field.
const aObject = Packet_Find (kTYPE_FABRIC, 4)[0].aObject;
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

const aLight = Packet_Find (kTYPE_FABRIC, 5)[0].aObject;
const pLight = new DataView (aLight.buffer);

assert.strictEqual (pLight.getBigUint64 (0, true), (73n << 48n) | 5n, "composed parent");
assert.strictEqual (pLight.getBigUint64 (8, true), (75n << 48n) | 9n, "light class keeps its class when the index is set");
assert.strictEqual (pLight.getFloat32 (496, true), 30, "opening angle");
assert.strictEqual (pLight.getFloat32 (500, true), 45, "falloff angle");
assert.strictEqual (pLight.getUint32  (504, true), 0xFF8800, "color occupies fColor's bits");
assert.strictEqual (pLight.getFloat32 (508, true), 2, "brightness");

const aCelestial = Packet_Find (kTYPE_FABRIC, 5)[1].aObject;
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
assert.strictEqual (Packet_Find (kTYPE_FABRIC, 6)[0].qwComposed, NODE_COMPOSED, "node close");
assert.strictEqual (Packet_Find (kTYPE_FABRIC, 3)[0].sPath, "Data/Map", "node map data path");

// MAP_SERVICE: the 592-byte block, and the by-name variant beside it.
const aService = Packet_Find (kTYPE_FABRIC, 1)[0].aService;
const pService = new DataView (aService.buffer);
const Field    = (nAt, nWidth) => new TextDecoder ().decode (new Uint8Array (aService.buffer, nAt, nWidth)).replace (/\0.*$/, "");

assert.strictEqual (aService.length, MAP_SERVICE_SIZE, "map service size");
assert.strictEqual (Field (0, 32), "rp1", "namespace");
assert.strictEqual (Field (32, 32), "map", "service");
assert.strictEqual (Field (64, 256), "wss://map.rp1.com", "connect");
assert.strictEqual (Field (320, 256), "https://cdn.rp1.com", "root url");
assert.strictEqual (pService.getUint8 (576), 1, "auth");
assert.strictEqual (pService.getUint16 (582, true), 73, "class");
assert.strictEqual (pService.getBigUint64 (584, true), 5n, "object index");
assert.strictEqual (Packet_Find (kTYPE_FABRIC, 2)[0].sName, "Chat", "map service by name");
assert.strictEqual (Log_Find ("map service "), "map service 11", "both connection forms were accepted");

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

// NETWORK / REQUEST: the open carries verb + URL + integrity, the configuration
// calls carry the handle the open returned, and every getter is read back from
// the completion callback.
const aOpen = Packet_Find (kTYPE_NETWORK, 1);

assert.strictEqual (aOpen[0].twFabricIx, FABRIC_IX, "request open carries the fabric");
assert.strictEqual (aOpen[0].eVerb, 0, "GET is verb 0");
assert.strictEqual (aOpen[0].sUrl, "api/state", "a request URL may be relative to the fabric");
assert.strictEqual (aOpen[0].sIntegrity, "", "no integrity hash on the plain open");
assert.strictEqual (aOpen[1].eVerb, 1, "POST is verb 1");
assert.strictEqual (aOpen[1].sIntegrity, "sha256-abc", "the _Ex open carries the integrity hash");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 2)[0].sName, "accept", "request header name");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 2)[0].sValue, "application/json", "request header value");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 3)[0].nMilli, 5000, "request timeout");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 4)[0].twHandle, REQUEST_IX, "the send names the handle the open returned");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 4)[0].sBody, "", "a bodyless send passes a zero-length block");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 4)[1].sBody, REQUEST_BODY, "a text send passes its bytes");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 5).length, 1, "abort");
assert.strictEqual (Log_Find ("request open "), `request open ${REQUEST_IX} valid 1 send 1`, "the open returns a usable handle");
assert.strictEqual (Log_Find ("request post "), `request post ${REQUEST_IX + 1n} send 1 abort 1`, "a second open gets its own handle");
assert.strictEqual (Log_Find ("request 11 "), `request ${REQUEST_IX} success 1 state 2 status 200 OK`, "the COMPLETED notify reaches INSTANCE::Request");
assert.strictEqual (Log_Find ("request url "), `request url https://cdn.rp1.com/api/state size ${REQUEST_BODY.length} cached 1 type application/json`, "response metadata");
assert.strictEqual (Log_Find ("request header "), `request header ${REQUEST_BODY.length} all ${REQUEST_HEADERS} error []`, "headers, and no error on a completed exchange");
assert.strictEqual (Log_Find ("request text "), `request text ${REQUEST_BODY} bytes ${REQUEST_BODY.length}`, "the body reads the same as text and as bytes");
assert.strictEqual (Log_Find ("request close "), "request close 1", "the guest closes the handle it owns");

// NETWORK / SOCKET: the open, the send that is refused before the handshake
// finishes, the two frames, both received messages, and the close/free pair.
const aSocket = Packet_Find (kTYPE_NETWORK, 30);

assert.strictEqual (aSocket[0].sUrl, "wss://echo.rp1.com/socket", "socket url");
assert.strictEqual (aSocket[0].sProtocol, "testapi.v1", "offered subprotocol");
assert.strictEqual (aSocket[1].sProtocol, "", "no subprotocol on the plain open");
assert.strictEqual (Log_Find ("socket open "), `socket open ${SOCKET_IX} valid 1 early 0`, "a send before OPEN is refused");
assert.strictEqual (Log_Find ("socket bad "), `socket bad ${SOCKET_IX + 1n} close 1`, "a second socket gets its own handle");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 33)[0].wCode, 1001, "close code");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 33)[0].sReason, "going away", "close reason");
assert.strictEqual (Log_Find ("socket opened "), `socket opened ${SOCKET_IX} state 1 url wss://echo.rp1.com/socket protocol testapi.v1`, "the OPENED notify reaches INSTANCE::Socket_Opened");
assert.strictEqual (Log_Find ("socket send "), "socket send 11 buffered 0", "both frames go out once the socket is open");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 31)[1].sFrame, '{"join":"lobby"}', "text frame");
assert.deepStrictEqual (Array.from (Packet_Find (kTYPE_NETWORK, 32)[0].aFrame), [0xDE, 0xAD, 0xBE, 0xEF], "binary frame");
assert.strictEqual (Log_Find ("socket text "), `socket text ${SOCKET_TEXT.length} got ${SOCKET_TEXT}`, "a text message is taken off the queue");
assert.strictEqual (Log_Find ("socket binary "), `socket binary ${SOCKET_BINARY.length} got ${SOCKET_BINARY.length} deadbeef`, "a binary message keeps its bytes");
assert.strictEqual (Packet_Find (kTYPE_NETWORK, 38).length, 4, "each Recv costs one size query plus one read");
assert.strictEqual (Log_Find ("socket failed "), `socket failed ${SOCKET_IX + 1n} [handshake failed]`, "the FAILED notify carries its error text");
assert.strictEqual (Log_Find ("socket closed "), `socket closed ${SOCKET_IX} code 1000 clean 1`, "the CLOSED notify reaches INSTANCE::Socket_Closed");
assert.strictEqual (Log_Find ("socket free "), "socket free 1", "the handle stays readable until Free");

// Snapshot: every typed view, including the two composed display names.
assert.strictEqual (Log_Find ("resource "),  "resource 1234567890123456789 Stool", "u64 id survives the decimal string");
assert.strictEqual (Log_Find ("container "), "container RP1/Lobby org RP1 trust 4 persona David fingerprint SHA256:abcdef", "container views");
assert.strictEqual (Log_Find ("signature "), "signature ed25519 110", "signature views");
assert.strictEqual (Log_Find ("agent "),     "agent Sneeze 1.0 Artemis Windows en-US", "agent views");
assert.strictEqual (Log_Find ("location "),  "location https: cdn.rp1.com /assets/stool.glb https://cdn.rp1.com", "URL split");
assert.strictEqual (Log_Find ("module "),    "module https://cdn.rp1.com/chat.wasm sha384-xyz", "module list");

// Close.
assert.strictEqual (aLog[aLog.length - 1], "closed 42", "Close receives the fabric");

console.log (`PASS - ${aPacket.length} packets, ${aLog.length} console lines, ${WebAssembly.Module.imports (pModule).length} import`);
