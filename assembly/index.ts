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
// FABRIC handed to your INSTANCE at Open, from which you reach CONSOLE, STORAGE,
// DATA, and SCENE, build nodes with SNEEZE_ABI_MAPOBJECT, and mutate them
// through NODE.
//
//    import * as SNEEZE from "sneeze";
//
//    class MY_MODULE extends SNEEZE.INSTANCE
//    {
//       Open (pFabric: SNEEZE.FABRIC) : void
//       {
//          pFabric.Console ().Log ("hello from wasm");
//
//          let pRoot = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();
//
//          pRoot.Name ("Stool").Reference ("assets/Stool.glb");
//          pFabric.Scene ().Node_Root (pRoot);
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
export { FABRIC, CONSOLE, STORAGE, DATA, SCENE, NODE, CHRONO, PERFORMANCE, TIMER } from "./objects";
export { SNEEZE_ABI_MAPOBJECT } from "./mapobject";
export { MOMENT } from "./moment";
export { LOCATION, RESOURCE, CONTAINER, SIGNATURE, AGENT, SERVICE, MODULE } from "./snapshot";
export { SDK_VERSION_MAJOR, SDK_VERSION_MINOR, SDK_VERSION_PATCH, getSDKVersion } from "./version";

import { kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_FIRED } from "./abi";
import { FABRIC } from "./objects";
import { SNAPSHOT, Snapshot_Load } from "./snapshot";

// ---------------------------------------------------------------------------
// INSTANCE - the lifecycle a guest wasm instance implements. Register one with
// Instance_Register. (The engine calls the running module a WASM_INSTANCE; a
// declared module in the manifest is the separate MODULE record.) Open receives
// only the FABRIC handle; the Open snapshot is parsed privately and read through
// the fabric's typed views.
// ---------------------------------------------------------------------------

export abstract class INSTANCE
{
   Init     ()                 : void {}
   Open     (pFabric: FABRIC)  : void {}
   Close    (pFabric: FABRIC)  : void {}
   Shutdown ()                 : void {}

   // A timer armed via FABRIC::Timer fired. twTimerIx is the id returned by
   // Set/Interval; qwParam is the cookie passed when arming. Default: ignore.
   Timer (pFabric: FABRIC, twTimerIx: u64, qwParam: u64) : void {}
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
// EVENT - a decoded host -> guest Notify packet. Notify runs Event_Parse and
// dispatches to the matching INSTANCE hook, so a module only ever sees typed
// events (never the raw packet). Unknown events are inert (forward-compatible:
// a new host event an old module has no hook for is silently dropped).
// ---------------------------------------------------------------------------

export enum eEVENT
{
   kEVENT_UNKNOWN                                                 = 0,
   kEVENT_TIMER                                                   = 1,
}

export class EVENT
{
   private m_eEvent    : eEVENT;
   private m_pFabric   : FABRIC;
   private m_twTimerIx : u64;
   private m_qwParam   : u64;

   constructor (eEvent: eEVENT, pFabric: FABRIC, twTimerIx: u64, qwParam: u64)
   {
      this.m_eEvent    = eEvent;
      this.m_pFabric   = pFabric;
      this.m_twTimerIx = twTimerIx;
      this.m_qwParam   = qwParam;
   }

   static Unknown ()                                                : EVENT { return new EVENT (eEVENT.kEVENT_UNKNOWN, new FABRIC (0), 0, 0); }
   static Timer   (pFabric: FABRIC, twTimerIx: u64, qwParam: u64)   : EVENT { return new EVENT (eEVENT.kEVENT_TIMER, pFabric, twTimerIx, qwParam); }

   Event   () : eEVENT { return this.m_eEvent; }
   Fabric  () : FABRIC { return this.m_pFabric; }
   TimerIx () : u64    { return this.m_twTimerIx; }
   Param   () : u64    { return this.m_qwParam; }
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
         let twFabricIx = load<u64> (nBase +  8);
         let twTimerIx  = load<u64> (nBase + 16);
         let qwParam    = load<u64> (nBase + 24);

         pEvent = EVENT.Timer (new FABRIC (twFabricIx), twTimerIx, qwParam);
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

   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Open (new FABRIC (twFabricIx));
   }
}

export function Close (twFabricIx: u64) : void
{
   let pInstance = INSTANCE_STORE;

   if (pInstance != null)
   {
      pInstance.Close (new FABRIC (twFabricIx));
   }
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
      if (pEvent.Event () == eEVENT.kEVENT_TIMER)
      {
         pInstance.Timer (pEvent.Fabric (), pEvent.TimerIx (), pEvent.Param ());
      }
   }

   return 0;
}
