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

// The typed API surface: FABRIC and its subsystems (CONSOLE, STORAGE, SCENE)
// plus NODE. Each object is a thin handle that packs and sends the matching
// packet. Everything hangs off a FABRIC.

import { kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_TYPE_PERFORMANCE, kSNEEZE_ABI_TYPE_TIMER } from "./abi";
import { kSNEEZE_ABI_METHOD_CONSOLE_LOG, kSNEEZE_ABI_METHOD_CONSOLE_DEBUG, kSNEEZE_ABI_METHOD_CONSOLE_INFO, kSNEEZE_ABI_METHOD_CONSOLE_WARN, kSNEEZE_ABI_METHOD_CONSOLE_ERROR, kSNEEZE_ABI_METHOD_CONSOLE_ASSERT, kSNEEZE_ABI_METHOD_CONSOLE_GROUP, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_COLLAPSED, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_END, kSNEEZE_ABI_METHOD_CONSOLE_COUNT, kSNEEZE_ABI_METHOD_CONSOLE_COUNT_RESET, kSNEEZE_ABI_METHOD_CONSOLE_TIME, kSNEEZE_ABI_METHOD_CONSOLE_TIME_END, kSNEEZE_ABI_METHOD_CONSOLE_TIME_LOG } from "./abi";
import { kSNEEZE_ABI_METHOD_STORAGE_HAS, kSNEEZE_ABI_METHOD_STORAGE_GET, kSNEEZE_ABI_METHOD_STORAGE_SET, kSNEEZE_ABI_METHOD_STORAGE_REMOVE } from "./abi";
import { kSNEEZE_ABI_METHOD_DATA_HAS, kSNEEZE_ABI_METHOD_DATA_GET } from "./abi";
import { kSNEEZE_ABI_METHOD_SCENE_NODE_ROOT, kSNEEZE_ABI_METHOD_SCENE_NODE_MAP, kSNEEZE_ABI_METHOD_SCENE_NODE_OPEN, kSNEEZE_ABI_METHOD_SCENE_NODE_CLOSE } from "./abi";
import { kSNEEZE_ABI_METHOD_NODE_POSITION, kSNEEZE_ABI_METHOD_NODE_ROTATION, kSNEEZE_ABI_METHOD_NODE_SCALE, kSNEEZE_ABI_METHOD_NODE_SCALE_AXES, kSNEEZE_ABI_METHOD_NODE_BOUND, kSNEEZE_ABI_METHOD_NODE_NAME, kSNEEZE_ABI_METHOD_NODE_RESOURCE, kSNEEZE_ABI_METHOD_NODE_PANEL } from "./abi";
import { kSNEEZE_ABI_METHOD_CHRONO_TIME, kSNEEZE_ABI_METHOD_CHRONO_DATE } from "./abi";
import { kSNEEZE_ABI_METHOD_PERFORMANCE_NOW } from "./abi";
import { kSNEEZE_ABI_METHOD_TIMER_SET, kSNEEZE_ABI_METHOD_TIMER_CLEAR } from "./abi";
import { eSNEEZE_ABI_SILO_SCOPE, eSNEEZE_ABI_TIMER_UNIT } from "./abi";
import { SNEEZE_OBJECTIX_CLASS, SNEEZE_OBJECTIX_INDEX, SNEEZE_OBJECTIX_ERROR } from "./abi";
import { PACKET } from "./ffi";
import { SNEEZE_ABI_MAPOBJECT } from "./mapobject";
import { MOMENT } from "./moment";
import { LOCATION, RESOURCE, CONTAINER, SIGNATURE, AGENT, SERVICE, MODULE, Snapshot } from "./snapshot";

// ---------------------------------------------------------------------------
// FABRIC - the root handle. All subsystems are reached through it.
// ---------------------------------------------------------------------------

export class FABRIC
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   static New (twFabricIx: u64) : FABRIC { return new FABRIC (twFabricIx); }

   Index () : u64 { return this.m_twFabricIx; }

   Console     () : CONSOLE     { return new CONSOLE     (this.m_twFabricIx); }
   Storage     () : STORAGE     { return new STORAGE     (this.m_twFabricIx); }
   Scene       () : SCENE       { return new SCENE       (this.m_twFabricIx); }
   Data        () : DATA        { return new DATA        (this.m_twFabricIx); }
   Chrono      () : CHRONO      { return new CHRONO      (this.m_twFabricIx); }
   Performance () : PERFORMANCE { return new PERFORMANCE (this.m_twFabricIx); }
   Timer       () : TIMER       { return new TIMER       (this.m_twFabricIx); }

   // Typed read-only views over the private Open snapshot. LOCATION is built from
   // the resource reference; the rest hand back their section directly.
   Location  () : LOCATION       { return LOCATION.New (Snapshot ().Resource.Reference ()); }
   Resource  () : RESOURCE       { return Snapshot ().Resource; }
   Signature () : SIGNATURE      { return Snapshot ().Signature; }
   Agent     () : AGENT          { return Snapshot ().Agent; }
   Container () : CONTAINER      { return Snapshot ().Container; }
   Services  () : Array<SERVICE> { return Snapshot ().Services; }
   Modules   () : Array<MODULE>  { return Snapshot ().Modules; }
}

// ---------------------------------------------------------------------------
// CONSOLE - developer console, forwarded to the container's stream.
// ---------------------------------------------------------------------------

export class CONSOLE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   private Message (wMethod: u16, sText: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, wMethod);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text (sText);

      pPacket.Send ();
   }

   Log             (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_LOG,             sText); }
   Debug           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_DEBUG,           sText); }
   Info            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_INFO,            sText); }
   Warn            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_WARN,            sText); }
   Error           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_ERROR,           sText); }
   Group           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_GROUP,           sText); }
   Group_Collapsed (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_GROUP_COLLAPSED, sText); }
   Count           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_COUNT,           sText); }
   Count_Reset     (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_COUNT_RESET,     sText); }
   Time            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME,            sText); }
   Time_End        (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME_END,        sText); }
   Time_Log        (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME_LOG,        sText); }

   Assert (bCondition: bool, sText: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_METHOD_CONSOLE_ASSERT);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (bCondition ? 1 : 0);
      pPacket.Write_Text   (sText);

      pPacket.Send ();
   }

   Group_End () : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_END);

      pPacket.Write_Qword (this.m_twFabricIx);

      pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// STORAGE - persistent JSON document store. Values are JSON text in both
// directions. An empty path ("") addresses the scope's whole root document.
// ---------------------------------------------------------------------------

export class STORAGE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   Has (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_HAS);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);

      return pPacket.Send () != 0;
   }

   Set (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string, sJson: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_SET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);
      pPacket.Write_Text   (sJson);

      return pPacket.Send () != 0;
   }

   Remove (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_REMOVE);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);

      return pPacket.Send () != 0;
   }

   // Reads the JSON value at sPath as text. Returns null for a missing or null
   // value. Sizes the buffer in one probe and, if needed, one exact re-read.
   Get (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : string | null
   {
      let sResult : string | null = null;
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Get_Into (eScope, sPath, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Get_Into (eScope, sPath, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   private Get_Into (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_GET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);
      pPacket.Write_Bytes  (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// DATA - the fabric's read-only config "Data" tree. Values are JSON text. An
// empty path ("") addresses the whole document. The immutable analog of STORAGE:
// Has and Get only, no scope (the data belongs to the one fabric).
// ---------------------------------------------------------------------------

export class DATA
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   Has (sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_METHOD_DATA_HAS);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);

      return pPacket.Send () != 0;
   }

   // Reads the JSON value at sPath as text. Returns null for a missing or null
   // value. Sizes the buffer in one probe and, if needed, one exact re-read.
   Get (sPath: string) : string | null
   {
      let sResult : string | null = null;
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Get_Into (sPath, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Get_Into (sPath, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   private Get_Into (sPath: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_METHOD_DATA_GET);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);
      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// SCENE - node-tree construction on the fabric's container.
// ---------------------------------------------------------------------------

export class SCENE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Creates the fabric's root node from a map object.
   Node_Root (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_METHOD_SCENE_NODE_ROOT);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Bytes (pObject.Pointer (), SNEEZE_ABI_MAPOBJECT.SIZE);

      return new NODE (<u64>pPacket.Send ());
   }

   // Builds the fabric's node tree from the MSF "Data" block at sPath (an empty
   // path is the "Data" object itself). Returns the created root node.
   Node_Map (sPath: string) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_METHOD_SCENE_NODE_MAP);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);

      return new NODE (<u64>pPacket.Send ());
   }

   // Creates a child node from a map object. The parent is taken from the map
   // object's own parent index (set via SNEEZE_ABI_MAPOBJECT::Parent), so any
   // parent index may be named directly - no parent NODE handle is required.
   Node_Open (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_METHOD_SCENE_NODE_OPEN);

      pPacket.Write_Bytes (pObject.Pointer (), SNEEZE_ABI_MAPOBJECT.SIZE);

      return new NODE (<u64>pPacket.Send ());
   }

   // Removes and deletes a node.
   Node_Close (pNode: NODE) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_METHOD_SCENE_NODE_CLOSE);

      pPacket.Write_Qword (pNode.Composed ());

      return pPacket.Send () != 0;
   }
}

// ---------------------------------------------------------------------------
// NODE - a live scene object, mutated by its object index.
// ---------------------------------------------------------------------------

export class NODE
{
   private m_qwComposed : u64;

   constructor (qwComposed: u64)
   {
      this.m_qwComposed = qwComposed;
   }

   Composed () : u64 { return this.m_qwComposed; }
   Class    () : u16 { return SNEEZE_OBJECTIX_CLASS (this.m_qwComposed); }
   ObjectIx () : u64 { return SNEEZE_OBJECTIX_INDEX (this.m_qwComposed); }

   // True unless the creating call failed (SNEEZE_OBJECTIX_ERROR / zero).
   IsValid () : bool
   {
      return this.m_qwComposed != SNEEZE_OBJECTIX_ERROR  &&  this.m_qwComposed != 0;
   }

   Position (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_POSITION);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Rotation (dX: f64, dY: f64, dZ: f64, dW: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_ROTATION);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);
      pPacket.Write_Double (dW);

      pPacket.Send ();
   }

   Scale (dScale: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_SCALE);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dScale);

      pPacket.Send ();
   }

   Scale_Axes (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_SCALE_AXES);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Bound (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_BOUND);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Name (sName: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_NAME);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sName);

      pPacket.Send ();
   }

   Resource (sUrl: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_RESOURCE);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sUrl);

      pPacket.Send ();
   }

   // Sets a PANEL node's RML+CSS source (no effect on non-panel nodes).
   Panel (sRml: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_PANEL);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sRml);

      pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// CHRONO - the wall clock and the calendar (civil) logic behind a MOMENT. Bare
// scalars (Time/Date) skip the struct; Now and the MOMENT constructors fill one.
// All breakdown / formatting / parsing lives host-side; a MOMENT caches the
// result and is read locally.
// ---------------------------------------------------------------------------

export class CHRONO
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Current wall time as a tm scalar (1/64 s since 1601-01-01, UTC).
   Time () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_TIME);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // Current wall time as a dt scalar (Unix ms since 1970-01-01, UTC).
   Date () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_DATE);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // Current wall time as a fully-populated MOMENT.
   Now () : MOMENT { return MOMENT.From_Now (this.m_twFabricIx); }
}

// ---------------------------------------------------------------------------
// PERFORMANCE - the monotonic high-resolution clock (JS performance). Now is a
// 100 ns count since a fixed origin; Origin is the wall MOMENT at that t0.
// ---------------------------------------------------------------------------

export class PERFORMANCE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Monotonic elapsed time since the origin, in 100 ns units.
   Now () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_PERFORMANCE, kSNEEZE_ABI_METHOD_PERFORMANCE_NOW);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // The wall-clock MOMENT the monotonic origin was anchored to (JS timeOrigin).
   Origin () : MOMENT { return MOMENT.From_Origin (this.m_twFabricIx); }
}

// ---------------------------------------------------------------------------
// TIMER - one-shot (Set) and repeating (Interval) callbacks. Both return a
// twTimerIx (0 = failure) and echo qwParam on the Notify. The unit is ticks
// (1/64 s), milliseconds, or Hertz. The fire is delivered to INSTANCE::Timer.
// ---------------------------------------------------------------------------

export class TIMER
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Arms a one-shot timer. nValue is interpreted per eUnit.
   Set (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
   {
      return this.Arm (nValue, eUnit, qwParam, false);
   }

   // Arms a repeating timer that re-fires every period until cleared.
   Interval (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
   {
      return this.Arm (nValue, eUnit, qwParam, true);
   }

   // Disarms a timer by its id. Returns true if it was found.
   Clear (twTimerIx: u64) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_CLEAR);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Qword (twTimerIx);

      return pPacket.Send () != 0;
   }

   private Arm (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64, bRepeat: bool) : u64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_SET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eUnit);
      pPacket.Write_Number (nValue);
      pPacket.Write_Qword  (qwParam);
      pPacket.Write_Number (bRepeat ? 1 : 0);

      return <u64>pPacket.Send ();
   }
}
