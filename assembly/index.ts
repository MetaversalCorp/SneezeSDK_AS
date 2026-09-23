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

// sneeze - the guest-side SDK for Sneeze WASM modules, in AssemblyScript.
//
// A module talks to the engine through exactly one host import (Sneeze.Call)
// and a handful of exports. This library hides that ABI behind typed objects: a
// HOST handed to your INSTANCE at Open, from which you reach CONSOLE, STORAGE,
// DATA, SERVICES, NETWORK and the rest, build nodes with SNEEZE_ABI_MAPOBJECT,
// and mutate them through NODE.
//
//    import * as SNEEZE from "sneeze";
//
//    class MY_MODULE extends SNEEZE.INSTANCE
//    {
//       Open (pHost: SNEEZE.HOST) : void
//       {
//          pHost.Console ().Log ("hello from wasm");
//
//          let pRoot = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();
//
//          pRoot.Name ("Stool").Reference ("assets/Stool.glb");
//          pHost.Fabric ().Node_Root (pRoot);
//       }
//    }
//
//    SNEEZE.Instance_Register (new MY_MODULE ());
//
//    export function Init  ()                                          : void { SNEEZE.Init (); }
//    export function Open  (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
//    ... one wrapper per ABI export; see the README for the full block.
//
// Rust wires the exports with the instance! macro. AssemblyScript has no macro,
// and only the entry file's own exports become wasm exports, so the guest
// forwards each one by hand - the same seven symbols, written out once.
//
// The ABI contract is sdk/include/sneeze_abi.h; this library mirrors it.

export * from "./abi";
export { HOST, CONSOLE, STORAGE, DATA, SERVICES, SCENE, FABRIC, NODE, CHRONO, PERFORMANCE, TIMER, NETWORK, REQUEST, SOCKET, IO } from "./objects";
export { SNEEZE_ABI_MAPOBJECT } from "./mapobject";
export { MAP_SERVICE } from "./mapservice";
export { MOMENT } from "./moment";
export { LOCATION, RESOURCE, CONTAINER, SIGNATURE, AGENT, MODULE } from "./snapshot";
export { SDK_VERSION_MAJOR, SDK_VERSION_MINOR, SDK_VERSION_PATCH, getSDKVersion } from "./version";

import { kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_FIRED } from "./abi";
import { kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_COMPLETED, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPENED, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECEIVED, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FAILED, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSED, kSNEEZE_ABI_METHOD_NETWORK_IO_OPENED, kSNEEZE_ABI_METHOD_NETWORK_IO_RECEIVED, kSNEEZE_ABI_METHOD_NETWORK_IO_FAILED, kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSED, kSNEEZE_ABI_METHOD_NETWORK_IO_ACKED } from "./abi";
import { HOST, REQUEST, SOCKET, IO } from "./objects";
import { SNAPSHOT, Snapshot_Load } from "./snapshot";

// ---------------------------------------------------------------------------
// INSTANCE - the lifecycle a guest wasm instance implements. Register one with
// Instance_Register. (The engine calls the running module a WASM_INSTANCE; a
// declared module in the manifest is the separate MODULE record.) Open receives
// the HOST handle, which stays the same object until after Close; the Open
// snapshot is parsed privately and read through the host's typed views.
// ---------------------------------------------------------------------------

export abstract class INSTANCE
{
   Init     ()             : void {}
   Open     (pHost: HOST)  : void {}
   Close    (pHost: HOST)  : void {}
   Shutdown ()             : void {}

   // A timer armed via HOST::Timer fired. twTimerIx is the id returned by
   // Set/Interval; qwParam is the cookie passed when arming. Default: ignore.
   Timer (pHost: HOST, twTimerIx: u64, qwParam: u64) : void {}

   // A request sent via REQUEST::Send finished. bSuccess distinguishes a
   // completed exchange from a transport failure - it is NOT the HTTP status, so
   // a 404 arrives with bSuccess true and Status 404. Read the response through
   // pRequest, then Close it (the guest owns the handle). Default: ignore, which
   // leaks the handle, so override it if you send requests.
   Request (pHost: HOST, pRequest: REQUEST, bSuccess: bool) : void {}

   // A socket opened via NETWORK::Socket_Open changed state. These are the
   // browser's four WebSocket events: onopen, onmessage, onerror, onclose.
   // Socket_Received says a message is waiting and how big it is; take it with
   // SOCKET::Recv, or it stays queued. Socket_Failed is always followed by
   // Socket_Closed with code 1006, because a failure means no closing handshake
   // happened. Defaults: ignore.
   Socket_Opened   (pHost: HOST, pSocket: SOCKET)                            : void {}
   Socket_Received (pHost: HOST, pSocket: SOCKET, bBinary: bool, nSize: i64) : void {}
   Socket_Failed   (pHost: HOST, pSocket: SOCKET)                            : void {}
   Socket_Closed   (pHost: HOST, pSocket: SOCKET, wCode: i32, bClean: bool)  : void {}

   Io_Opened   (pHost: HOST, pIo: IO)                                           : void {}
   Io_Received (pHost: HOST, pIo: IO, bBinary: bool, nSize: i64)                 : void {}
   Io_Failed   (pHost: HOST, pIo: IO)                                           : void {}
   Io_Closed   (pHost: HOST, pIo: IO, wCode: i32, bClean: bool)                  : void {}
   Io_Acked    (pHost: HOST, pIo: IO, qwParam: u64, nSize: i64)                  : void {}
}

// The one registered instance, held for the life of the module. Set from the
// entry file's top level, which runs before the host can call any export.
let INSTANCE_STORE : INSTANCE | null = null;

export function Instance_Register (pInstance: INSTANCE) : void
{
   INSTANCE_STORE = pInstance;
}

// ---------------------------------------------------------------------------
// Memory + event exports the host calls. The guest's entry file re-exports these
// under the ABI names. Alloc/Free let the host place bytes into guest memory
// (the Open snapshot, and later event packets); Notify is the host -> guest
// event entry point (inert until node events land).
// ---------------------------------------------------------------------------

export function Alloc (nSize: i32) : i32
{
   let nOffset = 0;

   if (nSize > 0)
   {
      nOffset = <i32>heap.alloc (<usize>nSize);
   }

   return nOffset;
}

export function Free (nOffset: i32, nSize: i32) : void
{
   if (nOffset != 0  &&  nSize > 0)
   {
      heap.free (<usize>nOffset);         // the allocator holds the block size; nSize is the ABI's, not the heap's
   }
}

// ---------------------------------------------------------------------------
// HOST registry - one persistent HOST per fabric, keyed by fabric index. Open
// acquires it (creating on first use), callbacks find it, and Close releases it,
// so every callback for a fabric hands your INSTANCE the same object. One WASM
// instance can serve several fabrics, so several HOSTs may be live at once.
// ---------------------------------------------------------------------------

let HOST_STORE : Array<HOST> = new Array<HOST> ();

export function Host_Acquire (twFabricIx: u64) : HOST
{
   let pResult = Host_Find (twFabricIx);

   if (pResult == null)
   {
      let pHost = new HOST (twFabricIx);

      HOST_STORE.push (pHost);
      pResult = pHost;
   }

   return <HOST>pResult;
}

export function Host_Find (twFabricIx: u64) : HOST | null
{
   let pResult : HOST | null = null;

   for (let nIz = 0; nIz < HOST_STORE.length; nIz++)
   {
      if (HOST_STORE[nIz].Index () == twFabricIx)
      {
         pResult = HOST_STORE[nIz];
         break;
      }
   }

   return pResult;
}

export function Host_Release (twFabricIx: u64) : void
{
   let nIndex = -1;

   for (let nIz = 0; nIz < HOST_STORE.length; nIz++)
   {
      if (HOST_STORE[nIz].Index () == twFabricIx)
      {
         nIndex = nIz;
         break;
      }
   }

   if (nIndex >= 0)
   {
      HOST_STORE.splice (nIndex, 1);
   }
}

// ---------------------------------------------------------------------------
// EVENT - a decoded host -> guest Notify packet. Notify runs Event_Parse and
// dispatches to the matching INSTANCE hook, so a module only ever sees typed
// events (never the raw packet). Unknown events are inert (forward-compatible:
// a new host event an old module has no hook for is silently dropped).
//
// Every notify packet carries the same four qwords - the fabric, the handle the
// event is about, and two event-specific values - so one class holds them all
// and each hook reads the two it cares about.
// ---------------------------------------------------------------------------

export enum eEVENT
{
   kEVENT_UNKNOWN                                                 = 0,
   kEVENT_TIMER                                                   = 1,
   kEVENT_REQUEST                                                 = 2,
   kEVENT_SOCKET_OPENED                                           = 3,
   kEVENT_SOCKET_RECEIVED                                         = 4,
   kEVENT_SOCKET_FAILED                                           = 5,
   kEVENT_SOCKET_CLOSED                                           = 6,
   kEVENT_IO_OPENED                                               = 7,
   kEVENT_IO_RECEIVED                                             = 8,
   kEVENT_IO_FAILED                                               = 9,
   kEVENT_IO_CLOSED                                               = 10,
   kEVENT_IO_ACKED                                                = 11,
}

export class EVENT
{
   private m_eEvent   : eEVENT;
   private m_pHost    : HOST;
   private m_twHandle : u64;
   private m_qwA      : u64;
   private m_qwB      : u64;

   constructor (eEvent: eEVENT, pHost: HOST, twHandle: u64, qwA: u64, qwB: u64)
   {
      this.m_eEvent   = eEvent;
      this.m_pHost    = pHost;
      this.m_twHandle = twHandle;
      this.m_qwA      = qwA;
      this.m_qwB      = qwB;
   }

   static Unknown () : EVENT { return new EVENT (eEVENT.kEVENT_UNKNOWN, new HOST (0), 0, 0, 0); }

   Event  () : eEVENT { return this.m_eEvent; }
   Host   () : HOST   { return this.m_pHost; }
   Handle () : u64    { return this.m_twHandle; }
   A      () : u64    { return this.m_qwA; }
   B      () : u64    { return this.m_qwB; }
}

export function Event_Parse (nOffset: i32, nSize: i32) : EVENT
{
   let pEvent = EVENT.Unknown ();

   // Header is 8 bytes (wType u16, wMethod u16, dwSize u32); payload follows.
   if (nOffset != 0  &&  nSize >= 8)
   {
      let nBase   = <usize>nOffset;
      let wType   = load<u16> (nBase);
      let wMethod = load<u16> (nBase + 2);

      if (wType == kSNEEZE_ABI_TYPE_TIMER  &&  wMethod == kSNEEZE_ABI_METHOD_TIMER_FIRED  &&  nSize >= 32)
      {
         let pHost = Host_Find (load<u64> (nBase + 8));

         if (pHost != null)
         {
            pEvent = new EVENT (eEVENT.kEVENT_TIMER, <HOST>pHost, load<u64> (nBase + 16), load<u64> (nBase + 24), 0);
         }
      }
      else if (wType == kSNEEZE_ABI_TYPE_NETWORK  &&  nSize >= 40)
      {
         let pHost = Host_Find (load<u64> (nBase + 8));

         if (pHost != null)
         {
            let twHandle = load<u64> (nBase + 16);
            let qwA      = load<u64> (nBase + 24);
            let qwB      = load<u64> (nBase + 32);
            let eEvent   = eEVENT.kEVENT_UNKNOWN;

            if      (wMethod == kSNEEZE_ABI_METHOD_NETWORK_REQUEST_COMPLETED) { eEvent = eEVENT.kEVENT_REQUEST; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPENED)     { eEvent = eEVENT.kEVENT_SOCKET_OPENED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECEIVED)   { eEvent = eEVENT.kEVENT_SOCKET_RECEIVED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FAILED)     { eEvent = eEVENT.kEVENT_SOCKET_FAILED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSED)     { eEvent = eEVENT.kEVENT_SOCKET_CLOSED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_IO_OPENED)         { eEvent = eEVENT.kEVENT_IO_OPENED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_IO_RECEIVED)       { eEvent = eEVENT.kEVENT_IO_RECEIVED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_IO_FAILED)         { eEvent = eEVENT.kEVENT_IO_FAILED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSED)         { eEvent = eEVENT.kEVENT_IO_CLOSED; }
            else if (wMethod == kSNEEZE_ABI_METHOD_NETWORK_IO_ACKED)          { eEvent = eEVENT.kEVENT_IO_ACKED; }

            if (eEvent != eEVENT.kEVENT_UNKNOWN)
            {
               pEvent = new EVENT (eEvent, <HOST>pHost, twHandle, qwA, qwB);
            }
         }
      }
   }

   return pEvent;
}

// ---------------------------------------------------------------------------
// The lifecycle entry points. Each forwards to the registered INSTANCE; the
// guest's entry file exports one thin wrapper per name so the engine finds them.
// ---------------------------------------------------------------------------

export function Init () : void
{
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Init ();
   }
}

export function Open (twFabricIx: u64, nOffset: i32, nSize: i32) : void
{
   Snapshot_Load (SNAPSHOT.From_Raw (nOffset, nSize));

   let pHost     = Host_Acquire (twFabricIx);
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Open (pHost);
   }
}

export function Close (twFabricIx: u64) : void
{
   let pHost     = Host_Acquire (twFabricIx);
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Close (pHost);
   }

   Host_Release (twFabricIx);
}

export function Shutdown () : void
{
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Shutdown ();
   }
}

export function Notify (nOffset: i32, nSize: i32) : i64
{
   let pEvent    = Event_Parse (nOffset, nSize);
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      let eEvent = pEvent.Event ();
      let pHost  = pEvent.Host ();

      if      (eEvent == eEVENT.kEVENT_TIMER)           { pInstance.Timer           (pHost, pEvent.Handle (), pEvent.A ()); }
      else if (eEvent == eEVENT.kEVENT_REQUEST)         { pInstance.Request         (pHost, new REQUEST (pEvent.Handle ()), pEvent.A () != 0); }
      else if (eEvent == eEVENT.kEVENT_SOCKET_OPENED)   { pInstance.Socket_Opened   (pHost, new SOCKET (pEvent.Handle ())); }
      else if (eEvent == eEVENT.kEVENT_SOCKET_RECEIVED) { pInstance.Socket_Received (pHost, new SOCKET (pEvent.Handle ()), pEvent.A () != 0, <i64>pEvent.B ()); }
      else if (eEvent == eEVENT.kEVENT_SOCKET_FAILED)   { pInstance.Socket_Failed   (pHost, new SOCKET (pEvent.Handle ())); }
      else if (eEvent == eEVENT.kEVENT_SOCKET_CLOSED)   { pInstance.Socket_Closed   (pHost, new SOCKET (pEvent.Handle ()), <i32>pEvent.A (), pEvent.B () != 0); }
      else if (eEvent == eEVENT.kEVENT_IO_OPENED)       { pInstance.Io_Opened       (pHost, new IO (pEvent.Handle ())); }
      else if (eEvent == eEVENT.kEVENT_IO_RECEIVED)     { pInstance.Io_Received     (pHost, new IO (pEvent.Handle ()), pEvent.A () != 0, <i64>pEvent.B ()); }
      else if (eEvent == eEVENT.kEVENT_IO_FAILED)       { pInstance.Io_Failed       (pHost, new IO (pEvent.Handle ())); }
      else if (eEvent == eEVENT.kEVENT_IO_CLOSED)       { pInstance.Io_Closed       (pHost, new IO (pEvent.Handle ()), <i32>pEvent.A (), pEvent.B () != 0); }
      else if (eEvent == eEVENT.kEVENT_IO_ACKED)        { pInstance.Io_Acked        (pHost, new IO (pEvent.Handle ()), pEvent.A (), <i64>pEvent.B ()); }
   }

   return 0;
}
